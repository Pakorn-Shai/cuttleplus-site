export interface YouTubeInfo {
  videoId: string;
  url: string;
  embedUrl: string;
  thumbnailUrl: string;
}

/**
 * Parse a YouTube URL and extract video metadata.
 * Returns null if the URL is not a valid YouTube URL.
 */
export function parseYouTubeUrl(input: string): YouTubeInfo | null {
  try {
    const url = new URL(input.startsWith("http") ? input : `https://${input}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const segments = url.pathname.split("/").filter(Boolean);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    const videoId = host === "youtu.be" ? segments[0] :
      host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com"
        ? (["embed", "shorts"].includes(segments[0]) ? segments[1] : url.searchParams.get("v")) : null;
    if (!videoId || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;
    return {
      videoId,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      embedUrl: privacyEmbedUrl(videoId),
      thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch {
    return null;
  }
}

/**
 * Generate a privacy-enhanced YouTube embed URL.
 * Uses youtube-nocookie.com to avoid tracking cookies.
 */
export function privacyEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}