import { NextResponse } from "next/server";
import { z } from "zod";
import { MediaInputError, mediaUploadLimit, readMediaFile, stageMediaObject } from "@/core/media/protected";
import { protectedMediaPath } from "@/core/media/urls";
import { IntakeError, readMultipartBody } from "@/core/intake/http";
import { getOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasTrustedOrigin } from "@/lib/request-security";
import { consumeRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

const metadataSchema = z.object({
  altText: z.string().trim().max(240),
  visibility: z.enum(["PRIVATE", "UNLISTED", "PUBLIC"]),
});

export async function POST(request: Request) {
  const owner = await getOwnerSession();
  if (!owner) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!hasTrustedOrigin(request)) return NextResponse.json({ error: "Untrusted origin" }, { status: 403 });
  const rateLimit = await consumeRateLimit("media-upload", owner.id, 20, 3600);
  if (!rateLimit.allowed) return NextResponse.json({ error: "Too many uploads" }, { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } });
  let formData: FormData;
  try {
    formData = await readMultipartBody(request, mediaUploadLimit() + 65536);
  } catch (error) {
    return NextResponse.json({ error: "Unable to read upload" }, { status: error instanceof IntakeError ? error.status : 400 });
  }
  const file = formData.get("file");
  const metadata = metadataSchema.safeParse({ altText: formData.get("altText"), visibility: formData.get("visibility") });
  if (!(file instanceof File) || !metadata.success) return NextResponse.json({ error: "File and metadata are required" }, { status: 400 });

  try {
    const staged = await stageMediaObject(await readMediaFile(file, metadata.data.altText));
    try {
      const media = await prisma.$transaction(async (tx) => {
        const saved = await tx.media.create({ data: { ...staged.metadata, visibility: metadata.data.visibility } });
        await tx.auditLog.create({ data: { userId: owner.id, action: "MEDIA_UPLOADED", entityType: "Media", entityId: saved.id } });
        return saved;
      });
      return NextResponse.json({ media: { ...media, publicUrl: protectedMediaPath(media.id) } }, { status: 201 });
    } catch (error) {
      await staged.cleanup().catch(console.error);
      throw error;
    }
  } catch (error) {
    if (error instanceof MediaInputError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error("Unable to save media", error);
    return NextResponse.json({ error: "Unable to save media" }, { status: 500 });
  }
}
