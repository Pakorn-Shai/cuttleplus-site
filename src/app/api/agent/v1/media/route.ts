import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { agentMutation, authorizeAgent, fingerprintRequest, idempotencyKey } from "@/core/intake/agent";
import { IntakeError, intakeErrorResponse, readMultipartBody } from "@/core/intake/http";
import { MediaInputError, mediaUploadLimit, readMediaFile, stageMediaObject } from "@/core/media/protected";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let staged: Awaited<ReturnType<typeof stageMediaObject>> | undefined;
  try {
    const agentId = await authorizeAgent(request, "media:write");
    const key = idempotencyKey(request);
    const form = await readMultipartBody(request, mediaUploadLimit() + 65536);
    const file = form.get("file");
    const altText = form.get("altText") ?? "";
    if (!(file instanceof File) || typeof altText !== "string" || altText.length > 240) throw new IntakeError(400, "A file and valid altText are required");
    const upload = await readMediaFile(file, altText);
    const hash = createHash("sha256").update(upload.bytes).digest("hex");
    const result = await agentMutation(agentId, key, fingerprintRequest("upload-media", [upload.fileName, upload.altText, hash]), async (tx) => {
      staged = await stageMediaObject(upload);
      const media = await tx.media.create({ data: { ...staged.metadata, agentId, visibility: "PRIVATE" } });
      await tx.auditLog.create({ data: { action: "AGENT_MEDIA_UPLOADED", entityType: "Media", entityId: media.id, metadataJson: { agentId, result: "accepted" } } });
      return { mediaId: media.id, fileName: media.fileName, mimeType: media.mimeType, size: media.fileSize };
    });
    return NextResponse.json(result.value, { status: result.replayed ? 200 : 201 });
  } catch (error) {
    await staged?.cleanup().catch(() => console.error("Staged media cleanup failed"));
    return intakeErrorResponse(error instanceof MediaInputError ? new IntakeError(error.status, error.message) : error);
  }
}
