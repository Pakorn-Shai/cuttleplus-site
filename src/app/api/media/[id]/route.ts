import { NextResponse } from "next/server";
import { getProtectedStorage } from "@/core/media/storage";
import { findMediaReference, isReferencedByPublishedSection } from "@/core/media/protected";
import { isProtectedStorage, protectedMediaPath } from "@/core/media/urls";
import { getOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" };

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const notFound = () => new NextResponse(null, { status: 404, headers: noStore });
  if (!/^c[a-z0-9]{20,30}$/.test(id)) return notFound();
  const media = await prisma.media.findUnique({ where: { id } });
  if (!media || !isProtectedStorage(media.storageProvider)) return notFound();
  if (!await getOwnerSession() && !await findMediaReference(id, true) && !await isReferencedByPublishedSection(protectedMediaPath(id))) return notFound();

  try {
    const storage = getProtectedStorage(media.storageProvider);
    if (storage.bucket !== media.bucket) return notFound();
    const bytes = await storage.get(media.objectKey);
    const name = encodeURIComponent(media.fileName.replace(/['()]/g, "_"));
    const inline = ["image/jpeg", "image/png", "image/gif", "image/webp"].includes(media.mimeType);
    return new NextResponse(new Uint8Array(bytes), { headers: {
      ...noStore,
      "Content-Type": inline ? media.mimeType : "application/octet-stream",
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${name}`,
      "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return notFound();
  }
}
