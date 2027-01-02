import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { sanitizeHref } from "@/lib/safe-url";

const MAX_RESPONSE_SIZE = 512 * 1024; // 512 KB
const TIMEOUT_MS = 5_000;
const MAX_REDIRECTS = 3;

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a === 169 && b === 254) return true; // Link-local / Cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 192 && b === 0 && (parts[2] === 0 || parts[2] === 2)) return true;
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmark
  if (a >= 224) return true; // Multicast / Reserved
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase().replace(/^\[|\]$/g, "");
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("fe80:") || normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("ff")) {
    return true;
  }
  const mappedV4 = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
  if (mappedV4) return isPrivateIpv4(mappedV4[1]);
  // Check hex-encoded IPv4-mapped IPv6 like ::ffff:7f00:1
  if (normalized.startsWith("::ffff:")) return true;
  return false;
}

function isBlockedIp(address: string): boolean {
  const cleaned = address.replace(/^\[|\]$/g, "");
  const version = isIP(cleaned);
  if (version === 4) return isPrivateIpv4(cleaned);
  if (version === 6) return isPrivateIpv6(cleaned);
  return true;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("PROTOCOL_NOT_ALLOWED");
  }
  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!hostname || hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".internal") || hostname.endsWith(".local")) {
    throw new Error("PRIVATE_HOST");
  }

  if (isIP(hostname) !== 0) {
    if (isBlockedIp(hostname)) throw new Error("PRIVATE_HOST");
    return parsed;
  }

  const records = await lookup(hostname, { all: true, verbatim: true });
  if (records.length === 0) throw new Error("DNS_FAILED");
  for (const record of records) {
    if (isBlockedIp(record.address)) throw new Error("PRIVATE_HOST");
  }
  return parsed;
}

async function fetchWithSafeRedirects(initialUrl: string, signal: AbortSignal): Promise<{ response: Response; finalUrl: URL }> {
  let currentUrl = await assertSafeExternalUrl(initialUrl);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const response = await fetch(currentUrl.toString(), {
      signal,
      redirect: "manual",
      headers: { "User-Agent": "KnowledgeHub/1.0 EmbedPreview" },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || hop === MAX_REDIRECTS) {
        throw new Error("TOO_MANY_REDIRECTS");
      }
      const nextUrl = new URL(location, currentUrl);
      currentUrl = await assertSafeExternalUrl(nextUrl.toString());
      continue;
    }

    return { response, finalUrl: currentUrl };
  }

  throw new Error("TOO_MANY_REDIRECTS");
}

function resolvePreviewAssetUrl(candidate: string | undefined, baseUrl: URL): string | null {
  if (!candidate) return null;
  try {
    const resolved = new URL(candidate.trim(), baseUrl).toString();
    return sanitizeHref(resolved, { allowRelative: false });
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const owner = await getOwnerSession();
  if (!owner) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimit = await consumeRateLimit("embed-preview", owner.id, 30, 60);
  if (!rateLimit.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } });
  }

  const { searchParams } = new URL(request.url);
  const url = searchParams.get("url");
  if (!url) return NextResponse.json({ error: "Missing url parameter" }, { status: 400 });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const { response, finalUrl } = await fetchWithSafeRedirects(url, controller.signal);
    clearTimeout(timeout);

    const contentType = response.headers.get("content-type") || "";
    const isHtml = contentType.toLowerCase().includes("text/html") || contentType.toLowerCase().includes("application/xhtml+xml");
    if (!isHtml) {
      return NextResponse.json({ error: "URL did not return an HTML document" }, { status: 415 });
    }

    const reader = response.body?.getReader();
    if (!reader) return NextResponse.json({ error: "No response body" }, { status: 502 });

    let body = "";
    let totalBytes = 0;
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.length;
      if (totalBytes > MAX_RESPONSE_SIZE) {
        await reader.cancel();
        break;
      }
      body += decoder.decode(value, { stream: true });
    }

    const titleMatch = body.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descMatch =
      body.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) ||
      body.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i);
    const imageMatch = body.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    const faviconMatch = body.match(/<link[^>]+rel=["'](?:shortcut )?icon["'][^>]+href=["']([^"']+)["']/i);

    return NextResponse.json({
      url: finalUrl.toString(),
      title: titleMatch?.[1]?.trim() || null,
      description: descMatch?.[1]?.trim() || null,
      image: resolvePreviewAssetUrl(imageMatch?.[1], finalUrl),
      favicon: resolvePreviewAssetUrl(faviconMatch?.[1], finalUrl),
      truncated: totalBytes > MAX_RESPONSE_SIZE,
    });
  } catch (error) {
    clearTimeout(timeout);
    if (error instanceof TypeError) {
      return NextResponse.json({ error: "Invalid URL" }, { status: 400 });
    }
    if (error instanceof Error) {
      if (error.name === "AbortError") return NextResponse.json({ error: "Request timed out" }, { status: 504 });
      if (error.message === "PROTOCOL_NOT_ALLOWED") return NextResponse.json({ error: "Only HTTP(S) URLs are allowed" }, { status: 400 });
      if (error.message === "PRIVATE_HOST") return NextResponse.json({ error: "Private/internal hosts are not allowed" }, { status: 403 });
      if (error.message === "TOO_MANY_REDIRECTS") return NextResponse.json({ error: "Too many redirects" }, { status: 400 });
    }
    return NextResponse.json({ error: "Failed to fetch URL" }, { status: 502 });
  }
}