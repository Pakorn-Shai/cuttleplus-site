const YOUTUBE_PATTERNS = [
  /(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/watch\?(?:[^#]*&)?v=([a-zA-Z0-9_-]{11})/,
  /(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
  /(?:https?:\/\/)?youtu\.be\/([a-zA-Z0-9_-]{11})/,
  /(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
  /(?:https?:\/\/)?(?:www\.|m\.)?youtube\.com\/live\/([a-zA-Z0-9_-]{11})/,
  /(?:https?:\/\/)?(?:www\.)?youtube-nocookie\.com\/embed\/([a-zA-Z0-9_-]{11})/,
];

export interface YouTubeInfo {
  videoId: string;
  url: string;
  embedUrl: string;
  thumbnailUrl: string;
}

/**
 * Extract the 11-character YouTube video ID from any supported YouTube URL, or null.
 */
export function extractYouTubeId(input: string): string | null {
  if (!input) return null;
  for (const pattern of YOUTUBE_PATTERNS) {
    const match = input.match(pattern);
    if (match?.[1]) {
      return match[1];
    }
  }
  return null;
}

/**
 * Parse a YouTube URL and extract video metadata.
 * Returns null if the URL is not a valid YouTube URL.
 */
export function parseYouTubeUrl(input: string): YouTubeInfo | null {
  const videoId = extractYouTubeId(input);
  if (!videoId) return null;
  return {
    videoId,
    url: `https://www.youtube.com/watch?v=${videoId}`,
    embedUrl: `https://www.youtube-nocookie.com/embed/${videoId}`,
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
  };
}

/**
 * Generate a privacy-enhanced YouTube embed URL.
 * Uses youtube-nocookie.com to avoid tracking cookies.
 */
export function privacyEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}`;
}