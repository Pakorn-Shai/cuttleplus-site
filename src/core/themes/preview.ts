import "server-only";

import { cookies } from "next/headers";
import { getOwnerSession } from "@/lib/auth";
import { hasAnyTheme } from "./service";

export const PREVIEW_THEME_COOKIE = "kh_theme_preview";

/**
 * Returns the theme id currently being previewed by the owner, or null when
 * preview mode is inactive or the visitor is not authenticated as the owner.
 */
export async function getPreviewThemeId(): Promise<string | null> {
  const candidate = (await cookies()).get(PREVIEW_THEME_COOKIE)?.value;
  if (!candidate) return null;
  const owner = await getOwnerSession();
  if (!owner) return null;
  if (!(await hasAnyTheme(candidate))) return null;
  return candidate;
}