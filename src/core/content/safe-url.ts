export function safeContentUrl(value: string): string | undefined {
  const url = value.trim();
  if (!url || /[\u0000-\u001f\u007f\\]/.test(url)) return;
  if (url.startsWith("#") || (url.startsWith("/") && !url.startsWith("//"))) return url;
  try {
    const parsed = new URL(url);
    if ((parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password) return url;
  } catch {}
}
