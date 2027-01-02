import { NextRequest, NextResponse } from "next/server";
import { trackPageView } from "@/core/analytics/service";
import { consumeRateLimit, requestClientAddress } from "@/lib/rate-limit";
import { hasTrustedOrigin } from "@/lib/request-security";

const BOT_UA_PATTERN = /bot|crawler|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|line-poker|curl|wget|python-requests/i;
const MAX_PATH_LENGTH = 300;

export async function POST(request: NextRequest) {
  try {
    if (!hasTrustedOrigin(request)) {
      return NextResponse.json({ ok: false, error: "Invalid origin" }, { status: 403 });
    }

    // Ignore prefetch requests and known bots without storing any UA/IP data
    const purpose = request.headers.get("purpose") || request.headers.get("sec-purpose") || "";
    if (purpose.includes("prefetch") || request.headers.get("next-router-prefetch")) {
      return NextResponse.json({ ok: true, skipped: "prefetch" });
    }
    const userAgent = request.headers.get("user-agent") || "";
    if (userAgent && BOT_UA_PATTERN.test(userAgent)) {
      return NextResponse.json({ ok: true, skipped: "bot" });
    }

    const clientIp = requestClientAddress(request.headers);
    const rateLimit = await consumeRateLimit("analytics-track", clientIp, 120, 60);
    if (!rateLimit.allowed) {
      return NextResponse.json({ ok: true, skipped: "rate_limited" }, { status: 429 });
    }

    const body = (await request.json().catch(() => ({}))) as { path?: string; referrer?: string };
    const rawPath = typeof body.path === "string" && body.path.startsWith("/") ? body.path.slice(0, MAX_PATH_LENGTH) : "/";
    const path = rawPath.replace(/[\u0000-\u001f\u007f]/g, "") || "/";
    // Only use explicit external referrer from client — never fallback to HTTP Referer of this API call
    const referrer = typeof body.referrer === "string" && body.referrer.trim() ? body.referrer.trim().slice(0, 500) : undefined;
    const requestHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || undefined;

    await trackPageView(path, referrer, requestHost);
    return NextResponse.json({ ok: true });
  } catch {
    // Silently fail — analytics should never break the user experience
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}