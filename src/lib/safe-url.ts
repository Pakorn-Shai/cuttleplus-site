import { z } from "zod";

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

/**
 * Validates that a URL is safe for rendering in href/src attributes.
 * Allows http:, https:, and optionally safe same-origin relative paths (/...).
 * Explicitly blocks javascript:, data:, vbscript:, protocol-relative //, and backslash bypasses.
 */
export function isSafeUrl(value: string, options: { allowRelative?: boolean; allowMailto?: boolean } = {}): boolean {
  const trimmed = value.trim();
  if (!trimmed || CONTROL_CHARS.test(trimmed)) return false;

  if (options.allowRelative && trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("\\")) return false;
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") return true;
    if (options.allowMailto && parsed.protocol === "mailto:") return true;
    return false;
  } catch {
    return false;
  }
}

export function sanitizeHref(
  value: string | null | undefined,
  options: { allowRelative?: boolean; allowMailto?: boolean } = { allowRelative: true },
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return isSafeUrl(trimmed, options) ? trimmed : null;
}

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((val) => isSafeUrl(val, { allowRelative: false }), {
    message: "URL ต้องขึ้นต้นด้วย http:// หรือ https:// เท่านั้น",
  });

export const safeWebOrRelativeUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .refine((val) => isSafeUrl(val, { allowRelative: true }), {
    message: "URL ไม่ปลอดภัย (รองรับเฉพาะ http(s):// หรือเส้นทางภายใน /...)",
  });

export const optionalSafeUrlSchema = z
  .string()
  .trim()
  .max(2000)
  .optional()
  .default("")
  .refine((val) => val === "" || isSafeUrl(val, { allowRelative: true }), {
    message: "URL ไม่ปลอดภัย (รองรับเฉพาะ http(s):// หรือเส้นทางภายใน /...)",
  });

export function getCanonicalSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw && isSafeUrl(raw, { allowRelative: false })) {
    return raw.replace(/\/+$/, "");
  }
  return "https://cuttleplus.com";
}
