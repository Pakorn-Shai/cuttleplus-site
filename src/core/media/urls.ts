export function protectedMediaPath(id: string) {
  return `/api/media/${id}`;
}

export function isProtectedStorage(provider: string) {
  return provider === "protected-local" || provider === "protected-s3";
}

export function mediaUrl(media: { id: string; storageProvider: string; publicUrl: string | null }) {
  return isProtectedStorage(media.storageProvider) ? protectedMediaPath(media.id) : media.publicUrl;
}
