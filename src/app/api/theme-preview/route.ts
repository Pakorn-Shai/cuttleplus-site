import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PREVIEW_THEME_COOKIE } from "@/core/themes/preview";
import { hasAnyTheme } from "@/core/themes/service";
import { getOwnerSession } from "@/lib/auth";

const PREVIEW_MAX_AGE_SECONDS = 60 * 60; // 1 hour

function resolveTargetUrl(request: NextRequest) {
  const base = new URL(request.url);
  const nextPath = request.nextUrl.searchParams.get("path");
  if (nextPath && nextPath.startsWith("/") && !nextPath.startsWith("//") && !nextPath.includes("\\") && !/[\u0000-\u001f\u007f]/.test(nextPath)) {
    try {
      const resolved = new URL(nextPath, base.origin);
      if (resolved.origin === base.origin) return resolved;
    } catch {
      // Fall through to root
    }
  }
  return new URL("/", base.origin);
}

/**
 * GET /api/theme-preview?theme=<id>&path=/knowledge  → enables preview mode for any built-in/custom theme.
 * GET /api/theme-preview?exit=1                      → clears preview mode and returns to Theme Studio.
 */
export async function GET(request: NextRequest) {
  const owner = await getOwnerSession();
  if (!owner) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { searchParams } = request.nextUrl;
  const store = await cookies();

  if (searchParams.get("exit")) {
    store.delete(PREVIEW_THEME_COOKIE);
    return NextResponse.redirect(new URL("/admin/themes", request.url));
  }

  const themeId = searchParams.get("theme") ?? "";
  if (!(await hasAnyTheme(themeId))) {
    return NextResponse.redirect(new URL("/admin/themes?result=invalid", request.url));
  }

  store.set(PREVIEW_THEME_COOKIE, themeId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: PREVIEW_MAX_AGE_SECONDS,
  });

  return NextResponse.redirect(resolveTargetUrl(request));
}