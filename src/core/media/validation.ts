export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
export type AllowedImageType = typeof ALLOWED_IMAGE_TYPES[number];

export const ALLOWED_MEDIA_TYPES = [...ALLOWED_IMAGE_TYPES, "image/svg+xml", "application/pdf"] as const;
export type AllowedMediaType = typeof ALLOWED_MEDIA_TYPES[number];

export function detectImageType(bytes: Uint8Array): AllowedImageType | null {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  const gif = bytes.length >= 6 ? String.fromCharCode(...bytes.slice(0, 6)) : "";
  return gif === "GIF87a" || gif === "GIF89a" ? "image/gif" : null;
}

export function detectMediaType(bytes: Uint8Array): AllowedMediaType | null {
  const image = detectImageType(bytes);
  if (image) return image;
  if (bytes.length >= 5 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-") return "application/pdf";
  // Check for SVG XML payload
  const head = new TextDecoder("utf-8", { fatal: false }).decode(bytes.slice(0, 512)).trimStart();
  if (/^(?:<\?xml[^>]*>\s*)?<svg[\s>]/i.test(head)) return "image/svg+xml";
  return null;
}

/**
 * Strip dangerous scriptable content from uploaded SVG files before storing.
 */
export function sanitizeSvgBytes(bytes: Uint8Array): Uint8Array {
  let svg = new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  svg = svg
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject\b[^>]*>[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<(?:iframe|object|embed|link)\b[^>]*\/?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(?:href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, "");
  return new TextEncoder().encode(svg);
}
