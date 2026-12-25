import { NextResponse } from "next/server";
import { z } from "zod";
import { authenticateAgentRequest } from "@/core/agent/auth";
import { createMediaObjectKey, getStorageAdapter } from "@/core/media/storage";
import { detectMediaType, sanitizeSvgBytes } from "@/core/media/validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const metadataSchema = z.object({
  altText: z.string().trim().min(1).max(240),
  caption: z.string().trim().max(500).optional(),
  credit: z.string().trim().max(240).optional(),
  sourceUrl: z.string().url().max(2000).optional(),
  promptProvenance: z.string().trim().max(1000).optional(),
  visibility: z.enum(["PRIVATE", "UNLISTED", "PUBLIC"]).default("PUBLIC"),
});

function maxUploadBytes() {
  const configured = Number(process.env.MAX_UPLOAD_BYTES ?? 5_242_880);
  return Number.isSafeInteger(configured) && configured > 0 ? Math.min(configured, 10_485_760) : 5_242_880;
}

export async function POST(request: Request) {
  const auth = await authenticateAgentRequest(request, "media:upload");
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart form" }, { status: 400 });
  }

  const file = formData.get("file");
  const metadata = metadataSchema.safeParse({
    altText: formData.get("altText"),
    caption: formData.get("caption") || undefined,
    credit: formData.get("credit") || undefined,
    sourceUrl: formData.get("sourceUrl") || undefined,
    promptProvenance: formData.get("promptProvenance") || undefined,
    visibility: formData.get("visibility") || "PUBLIC",
  });

  if (!(file instanceof File) || !metadata.success) {
    return NextResponse.json({ error: "File and valid metadata (altText) are required" }, { status: 400 });
  }

  if (file.size < 1 || file.size > maxUploadBytes()) {
    return NextResponse.json({ error: "File is empty or exceeds size limit" }, { status: 413 });
  }

  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = detectMediaType(rawBytes);
  if (!mimeType) {
    return NextResponse.json({ error: "Only JPEG, PNG, WebP, GIF, SVG, and PDF files are allowed" }, { status: 415 });
  }

  const safeBytes = mimeType === "image/svg+xml" ? sanitizeSvgBytes(rawBytes) : rawBytes;
  const objectKey = createMediaObjectKey(mimeType);
  const storage = getStorageAdapter();
  const stored = await storage.put(objectKey, safeBytes, mimeType);

  try {
    const media = await prisma.media.create({
      data: {
        storageProvider: stored.provider,
        bucket: stored.bucket,
        objectKey: stored.objectKey,
        publicUrl: stored.publicUrl,
        mimeType,
        fileName: file.name.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 180) || objectKey.split("/").pop()!,
        fileSize: safeBytes.byteLength,
        altText: metadata.data.altText,
        caption: metadata.data.caption ?? null,
        credit: metadata.data.credit ?? `Uploaded by Agent (${auth.agentKey.name})`,
        sourceUrl: metadata.data.sourceUrl ?? null,
        visibility: metadata.data.visibility,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "AGENT_MEDIA_UPLOADED",
        entityType: "Media",
        entityId: media.id,
        metadataJson: {
          agentKeyId: auth.agentKey.id,
          agentName: auth.agentKey.name,
          mimeType,
          fileSize: safeBytes.byteLength,
          promptProvenance: metadata.data.promptProvenance ?? null,
        },
      },
    });

    return NextResponse.json(
      { media: { id: media.id, publicUrl: media.publicUrl, mimeType: media.mimeType, altText: media.altText, caption: media.caption } },
      { status: 201 },
    );
  } catch (error) {
    await storage.delete(stored.objectKey);
    console.error("Agent media upload error", error);
    return NextResponse.json({ error: "Unable to save media" }, { status: 500 });
  }
}
