import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Edge-compatible middleware that:
 *
 * 1. Assigns a unique `X-Request-Id` to every incoming request.
 *    Downstream API routes can read it from the response headers.
 * 2. Adds a `X-Response-Time` header so clients and load-balancers
 *    can observe latency without extra instrumentation.
 * 3. Prevents the browser from storing sensitive admin/API responses
 *    by setting `Cache-Control: no-store` on those routes.
 */
export function middleware(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const startTime = Date.now();

  const response = NextResponse.next();

  // Attach correlation id so downstream Server Components / Route Handlers can use it.
  response.headers.set("X-Request-Id", requestId);
  // Also make it available to the client for debugging / support requests.
  response.headers.set("Access-Control-Expose-Headers", "X-Request-Id, X-Response-Time");

  // Ensure admin and API routes are never cached by proxies or browsers, except public OG images.
  const pathname = request.nextUrl.pathname;
  if (pathname === "/api/og") {
    response.headers.set("Cache-Control", "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800");
  } else if (pathname.startsWith("/admin") || pathname.startsWith("/api")) {
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
  }

  // Content Security Policy — single source of truth (aligned with Theme Studio same-origin iframe)
  const isSvgRequest = pathname.toLowerCase().endsWith(".svg");
  const csp = isSvgRequest
    ? "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; script-src 'none'; sandbox; frame-ancestors 'self'"
    : [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
        "style-src 'self' 'unsafe-inline' https:",
        "img-src 'self' data: blob: https:",
        "font-src 'self' data: https:",
        "frame-src 'self' https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com",
        "connect-src 'self' https://api.opentyphoon.ai https://*.r2.cloudflarestorage.com https://api.cloudinary.com",
        "media-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'self'",
      ].join("; ");
  response.headers.set("Content-Security-Policy", csp);

  // Prevent MIME sniffing
  response.headers.set("X-Content-Type-Options", "nosniff");
  // Same-origin framing only (enables Theme Studio live iframe preview while blocking clickjacking)
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  // Referrer policy for privacy
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  const elapsed = Date.now() - startTime;
  response.headers.set("X-Response-Time", `${elapsed}ms`);

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static raster assets and Next.js internals.
     * Note: .svg files ARE intentionally matched so they receive sandboxed CSP headers.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};