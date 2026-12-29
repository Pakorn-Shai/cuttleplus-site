import { NextRequest, NextResponse } from "next/server";
import { trackPageView } from "@/core/analytics/service";

const BOT_UA_PATTERN = /bot|crawler|spider|slurp|headless|lighthouse|preview|facebookexternalhit|whatsapp|line-poker|curl|wget|python-requests/i;

export async function POST(request: NextRequest) {
  try {
    // Ignore prefetch requests and known bots without storing any UA/IP data
    const purpose = request.headers.get("purpose") || request.headers.get("sec-purpose") || "";
    if (purpose.includes("prefetch") || request.headers.get("next-router-prefetch")) {
      return NextResponse.json({ ok: true, skipped: "prefetch" });
    }
    const userAgent = request.headers.get("user-agent") || "";
    if (userAgent && BOT_UA_PATTERN.test(userAgent)) {
      return NextResponse.json({ ok: true, skipped: "bot" });
    }

    const body = (await request.json().catch(() => ({}))) as { path?: string; referrer?: string };
    const path = typeof body.path === "string" && body.path.startsWith("/") ? body.path : "/";
    // Only use explicit external referrer from client — never fallback to HTTP Referer of this API call
    const referrer = typeof body.referrer === "string" && body.referrer.trim() ? body.referrer.trim() : undefined;
    const requestHost = request.headers.get("x-forwarded-host") || request.headers.get("host") || undefined;

    await trackPageView(path, referrer, requestHost);
    return NextResponse.json({ ok: true });
  } catch {
    // Silently fail — analytics should never break the user experience
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}