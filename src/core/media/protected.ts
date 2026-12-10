import "server-only";

import { randomUUID } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { getPublicSections } from "@/core/site/sections";
import { prisma } from "@/lib/prisma";
import { getProtectedStorage } from "./storage";
import { protectedMediaPath } from "./urls";
import { detectImageType } from "./validation";

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
};

export class MediaInputError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export function mediaUploadLimit() {
  const configured = Number(process.env.MAX_UPLOAD_BYTES ?? 5_242_880);
  return Number.isSafeInteger(configured) && configured > 0 ? Math.min(configured, 10_485_760) : 5_242_880;
}

export async function readMediaFile(file: File, altText: string) {
  if (file.size < 1 || file.size > mediaUploadLimit()) throw new MediaInputError("File is empty or too large", 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const pdf = new TextDecoder().decode(bytes.subarray(0, 5)) === "%PDF-";
  return validateMediaBytes(file.name, bytes, altText, file.type || (pdf ? "application/pdf" : ""));
}

export function validateMediaBytes(fileName: string, bytes: Uint8Array, altText: string, declaredType = "") {
  if (!bytes.length || bytes.length > mediaUploadLimit()) throw new MediaInputError("File is empty or too large", 413);
  const pdf = new TextDecoder().decode(bytes.subarray(0, 5)) === "%PDF-";
  const mimeType = detectImageType(bytes) ?? (pdf ? "application/pdf" : null);
  const aliases = mimeType === "image/jpeg" ? ["jpg", "jpeg"] : mimeType ? [extensions[mimeType]] : [];
  if (!mimeType || !aliases.includes(fileName.split(".").pop()?.toLowerCase() ?? "") ||
      (declaredType && declaredType !== "application/octet-stream" && declaredType !== mimeType)) {
    throw new MediaInputError("Expected a JPEG, PNG, WebP, GIF, or PDF with a matching extension and file type", 415);
  }
  if (mimeType.startsWith("image/") && !altText.trim()) throw new MediaInputError("Image alt text is required", 400);
  return {
    bytes, mimeType, altText: altText.trim().slice(0, 240),
    fileName: fileName.replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 180),
  };
}

export async function stageMediaObject(file: ReturnType<typeof validateMediaBytes>) {
  const storage = getProtectedStorage();
  const objectKey = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${extensions[file.mimeType]}`;
  await storage.put(objectKey, file.bytes, file.mimeType);
  const metadata = {
    storageProvider: storage.provider, bucket: storage.bucket, objectKey,
    mimeType: file.mimeType, fileName: file.fileName, fileSize: file.bytes.byteLength, altText: file.altText,
  };
  return { metadata, cleanup: () => storage.delete(objectKey) };
}

export function mediaReferenceWhere(url: string) {
  const references = ["src", "url"].flatMap((key) => {
    const value = [{ [key]: url }];
    return [
      { contentJson: { path: ["readerBlocks"], array_contains: value } },
      { contentJson: { array_contains: value } },
    ] satisfies Prisma.ContentWhereInput[];
  });
  return references;
}

export function findMediaReference(mediaId: string, publicOnly: boolean) {
  const path = protectedMediaPath(mediaId);
  return prisma.content.findFirst({
    where: {
      ...(publicOnly ? { status: "PUBLISHED", visibility: { in: ["PUBLIC", "UNLISTED"] }, deletedAt: null } : {}),
      OR: [{ coverMediaId: mediaId }, ...mediaReferenceWhere(path)],
    },
    select: { id: true },
  });
}

export async function isReferencedByPublishedSection(path: string) {
  const { learning, portfolio } = await getPublicSections();
  if (portfolio.published && [
    portfolio.resumeUrl, portfolio.image?.url, ...portfolio.certificates.map((item) => item.url),
    ...portfolio.projects.flatMap((project) => [
      ...project.images.map((image) => image.url), ...project.links.map((item) => item.url),
    ]),
  ].includes(path)) return true;
  if (!learning.published) return false;
  return learning.subjects.some((subject) => subject.courses.some((course) => course.chapters.some((chapter) =>
    chapter.lessons.some((lesson) => lesson.resources.some((resource) => resource.url === path) ||
      lesson.blocks.some((block) => ("src" in block && block.src === path) || ("url" in block && block.url === path))))));
}
