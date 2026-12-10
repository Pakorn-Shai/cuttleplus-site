import "server-only";

import { createHash } from "node:crypto";
import { unzipSync, zipSync } from "fflate";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { buildContentArtifacts, createStoredDocument, parseStoredDocument } from "@/core/content/document";
import { IntakeError } from "@/core/intake/http";
import { getProtectedStorage, getStorageAdapter } from "@/core/media/storage";
import { isProtectedStorage, protectedMediaPath } from "@/core/media/urls";
import { stageMediaObject, validateMediaBytes } from "@/core/media/protected";

export const mediaArchiveLimit = 25 * 1024 * 1024;
const allowedKey = /^\d{4}[/-]\d{2}\/[a-f0-9-]+\.(?:jpg|jpeg|png|webp|gif|pdf)$/i;
const entry = z.object({
  id: z.cuid(), objectKey: z.string().regex(allowedKey), mimeType: z.string(),
  fileSize: z.number().int().positive(), sha256: z.string().regex(/^[a-f0-9]{64}$/),
});
const manifestSchema = z.object({ version: z.literal(1), files: z.array(entry).max(4000) });
type Entry = z.infer<typeof entry>;
const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

export async function createMediaArchive() {
  const media = await prisma.media.findMany({ orderBy: { id: "asc" } });
  if (media.reduce((total, row) => total + row.fileSize, 0) > mediaArchiveLimit || media.length > 4000) {
    throw new IntakeError(413, "Use a bucket snapshot for media libraries larger than 25 MB");
  }
  const objects: Record<string, Uint8Array> = {};
  const files: Entry[] = [];
  let total = 0;
  for (const row of media) {
    if (!allowedKey.test(row.objectKey)) throw new IntakeError(422, `Backup cannot identify the storage key for media ${row.id}`);
    const storage = isProtectedStorage(row.storageProvider) ? getProtectedStorage(row.storageProvider) : getStorageAdapter(row.storageProvider);
    let bytes: Uint8Array;
    try { bytes = await storage.get(row.objectKey); } catch { throw new IntakeError(422, `Missing source object for media ${row.id}`); }
    total += bytes.length;
    if (total > mediaArchiveLimit) throw new IntakeError(413, "Use a bucket snapshot for media libraries larger than 25 MB");
    if (bytes.length !== row.fileSize) throw new IntakeError(422, `File size differs from the record for media ${row.id}`);
    objects[`objects/${row.id}`] = bytes;
    files.push({ id: row.id, objectKey: row.objectKey, mimeType: row.mimeType, fileSize: row.fileSize, sha256: sha(bytes) });
  }
  const manifest = manifestSchema.parse({ version: 1, files });
  objects["manifest.json"] = new TextEncoder().encode(JSON.stringify(manifest, null, 2));
  return zipSync(objects, { level: 0 });
}

function unpackArchive(archive: Uint8Array) {
  let size = 0;
  let count = 0;
  const seen = new Set<string>();
  try {
    const files = unzipSync(archive, { filter: (item) => {
      count += 1;
      size += item.originalSize;
      if (!/^(?:manifest\.json|objects\/c[a-z0-9]{20,30})$/.test(item.name) || seen.has(item.name) || count > 4001 || size > mediaArchiveLimit + 1_048_576) {
        throw new IntakeError(422, "Unexpected or oversized media archive");
      }
      seen.add(item.name);
      return true;
    } });
    const manifest = manifestSchema.parse(JSON.parse(new TextDecoder().decode(files["manifest.json"])));
    if (manifest.files.length !== seen.size - 1 || new Set(manifest.files.map((item) => item.id)).size !== manifest.files.length) throw new IntakeError(422, "Archive objects and manifest do not match");
    for (const item of manifest.files) {
      const bytes = files[`objects/${item.id}`];
      if (!bytes || bytes.length !== item.fileSize || sha(bytes) !== item.sha256) throw new IntakeError(422, `Checksum or size mismatch for ${item.id}`);
    }
    return { files, manifest };
  } catch (error) {
    if (error instanceof IntakeError) throw error;
    throw new IntakeError(422, "Invalid media archive");
  }
}

function rewriteReferences(value: unknown, replacements: Map<string, string>): unknown {
  if (typeof value === "string") return replacements.get(value) ?? value;
  if (Array.isArray(value)) return value.map((item) => rewriteReferences(item, replacements));
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    if (key === "data" && typeof item === "string" && item.startsWith("{")) {
      try { return [key, JSON.stringify(rewriteReferences(JSON.parse(item), replacements))]; } catch {}
    }
    return [key, rewriteReferences(item, replacements)];
  }));
}

export async function restoreMediaArchive(archive: Uint8Array, dryRun: boolean, ownerId: string) {
  const { files, manifest } = unpackArchive(archive);
  const current = await prisma.media.findMany({ orderBy: { id: "asc" } });
  const fromArchive = new Map(manifest.files.map((item) => [item.id, item]));
  if (current.length !== manifest.files.length || current.some((row) => {
    const file = fromArchive.get(row.id);
    return !file || file.mimeType !== row.mimeType || file.fileSize !== row.fileSize;
  })) throw new IntakeError(409, "Restore the matching database snapshot before restoring the media ZIP");

  const report = { files: current.length, legacy: current.filter((item) => !isProtectedStorage(item.storageProvider)).length };
  const privateStorage = getProtectedStorage();
  const cleanup: (() => Promise<void>)[] = [];
  const replacements = new Map<string, string>();
  try {
    const changes: { row: typeof current[number]; metadata: Awaited<ReturnType<typeof stageMediaObject>>["metadata"] }[] = [];
    for (const row of current) {
      const bytes = files[`objects/${row.id}`];
      const extension = fromArchive.get(row.id)!.objectKey.split(".").at(-1)!;
      const upload = validateMediaBytes(`restore.${extension}`, bytes, row.altText || row.fileName, row.mimeType);
      if (dryRun) continue;
      if (row.storageProvider === privateStorage.provider && row.bucket === privateStorage.bucket) {
        const stored = await privateStorage.get(row.objectKey).catch((error: { code?: string; name?: string }) => {
          if (error.code === "ENOENT" || error.name === "NoSuchKey" || error.name === "NotFound") return null;
          throw error;
        });
        if (stored) {
          if (sha(stored) !== sha(bytes)) throw new IntakeError(409, `An existing object differs for ${row.id}`);
          continue;
        }
      }
      const staged = await stageMediaObject(upload);
      cleanup.push(staged.cleanup);
      if (row.publicUrl) replacements.set(row.publicUrl, protectedMediaPath(row.id));
      if (row.storageProvider === "local") replacements.set(`/uploads/${row.objectKey}`, protectedMediaPath(row.id));
      changes.push({ row, metadata: staged.metadata });
    }
    if (dryRun) return report;
    await prisma.$transaction(async (tx) => {
      for (const { row, metadata } of changes) {
        const updated = await tx.media.updateMany({
          where: { id: row.id, objectKey: row.objectKey, storageProvider: row.storageProvider },
          data: { publicUrl: null, objectKey: metadata.objectKey, bucket: metadata.bucket, storageProvider: metadata.storageProvider },
        });
        if (!updated.count) throw new IntakeError(409, "Media changed while restoring the snapshot");
      }
      if (replacements.size) {
        for (const content of await tx.content.findMany({ select: { id: true, updatedAt: true, contentJson: true } })) {
          const value = rewriteReferences(content.contentJson, replacements);
          if (JSON.stringify(value) === JSON.stringify(content.contentJson)) continue;
          const doc = parseStoredDocument(value);
          const artifacts = buildContentArtifacts(doc.readerBlocks);
          const changed = await tx.content.updateMany({
            where: { id: content.id, updatedAt: content.updatedAt },
            data: { updatedAt: content.updatedAt, contentJson: createStoredDocument(artifacts.blocks, doc.editorBlocks) as unknown as Prisma.InputJsonValue, contentHtml: artifacts.html, plainText: artifacts.plainText },
          });
          if (!changed.count) throw new IntakeError(409, "Content changed while restoring media");
        }
        for (const revision of await tx.contentRevision.findMany({ select: { id: true, contentJson: true } })) {
          const value = rewriteReferences(revision.contentJson, replacements);
          if (JSON.stringify(value) === JSON.stringify(revision.contentJson)) continue;
          const doc = parseStoredDocument(value);
          const artifacts = buildContentArtifacts(doc.readerBlocks);
          await tx.contentRevision.update({ where: { id: revision.id }, data: {
            contentJson: createStoredDocument(artifacts.blocks, doc.editorBlocks) as unknown as Prisma.InputJsonValue,
            contentHtml: artifacts.html, plainText: artifacts.plainText,
          } });
        }
        for (const setting of await tx.siteSetting.findMany()) {
          const value = rewriteReferences(setting.valueJson, replacements);
          if (JSON.stringify(value) !== JSON.stringify(setting.valueJson)) {
            await tx.siteSetting.update({ where: { key: setting.key }, data: { valueJson: value as Prisma.InputJsonValue } });
          }
        }
      }
      await tx.auditLog.create({ data: { userId: ownerId, entityType: "Media", action: "MEDIA_ARCHIVE_RESTORED", metadataJson: report } });
    }, { timeout: 60000 });
    return report;
  } catch (error) {
    await Promise.allSettled(cleanup.map((remove) => remove()));
    throw error;
  }
}
