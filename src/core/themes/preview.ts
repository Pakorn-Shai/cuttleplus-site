import "server-only";

import { cookies } from "next/headers";
import { hasAnyTheme } from "./service";

export const PREVIEW_THEME_COOKIE = "kh_theme_preview";

/**
 * Returns the theme id currently being previewed by the owner, or null when
 * preview mode is inactive. Accepts both built-in and saved custom themes.
 */
export async function getPreviewThemeId(): Promise<string | null> {
  const candidate = (await cookies()).get(PREVIEW_THEME_COOKIE)?.value;
  if (!candidate) return null;
  if (!(await hasAnyTheme(candidate))) return null;
  return candidate;
}