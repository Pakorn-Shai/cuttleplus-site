import "server-only";

import type { Content, Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export const reviewStatuses = ["IN_REVIEW", "READY"] as const;
export type PublishingAction = "review" | "publish" | "draft" | "archive" | "restore";
export type PublishingErrorCode = "not_found" | "incomplete" | "needs_review" | "conflict" | "invalid";

export class PublishingError extends Error {
  constructor(readonly code: PublishingErrorCode) { super(code); }
}

export function isInReview(status: string) {
  return reviewStatuses.some((value) => value === status);
}

export function canPublish(content: Pick<Content, "categoryId" | "title" | "slug" | "plainText">) {
  return !!(content.categoryId && content.title.trim() && content.slug.trim() && content.plainText.trim());
}

async function recordPublication(tx: Prisma.TransactionClient, content: Content, ownerId: string, reason: string) {
  const revision = await tx.contentRevision.aggregate({ where: { contentId: content.id }, _max: { revisionNumber: true } });
  await tx.contentRevision.create({ data: {
    contentId: content.id, revisionNumber: (revision._max.revisionNumber ?? 0) + 1,
    title: content.title, excerpt: content.excerpt, contentJson: content.contentJson as Prisma.InputJsonValue,
    contentHtml: content.contentHtml, plainText: content.plainText, createdById: ownerId, reason,
  } });
}

async function applyMatchedImport(tx: Prisma.TransactionClient, preview: Content, ownerId: string) {
  const target = preview.importTargetId ? await tx.content.findFirst({
    where: { id: preview.importTargetId, deletedAt: null },
  }) : null;
  if (!target || target.updatedAt.getTime() !== preview.importTargetUpdatedAt?.getTime() || target.notionPageId) {
    throw new PublishingError("conflict");
  }
  await tx.content.update({
    where: { id: preview.id },
    data: { status: "ARCHIVED", visibility: "PRIVATE", notionPageId: null, importTargetId: null, importTargetUpdatedAt: null },
  });
  const result = await tx.content.updateMany({
    where: { id: target.id, deletedAt: null, notionPageId: null, updatedAt: target.updatedAt },
    data: {
      title: preview.title, subtitle: preview.subtitle, excerpt: preview.excerpt,
      categoryId: preview.categoryId, coverMediaId: preview.coverMediaId ?? target.coverMediaId,
      seoTitle: preview.seoTitle ?? target.seoTitle, seoDescription: preview.seoDescription ?? target.seoDescription,
      contentJson: preview.contentJson as Prisma.InputJsonValue, contentHtml: preview.contentHtml,
      plainText: preview.plainText, readingTime: preview.readingTime,
      status: "PUBLISHED", visibility: target.visibility === "UNLISTED" ? "UNLISTED" : "PUBLIC",
      publishedAt: target.publishedAt ?? new Date(), scheduledAt: null, notionPageId: preview.notionPageId,
    },
  });
  if (!result.count) throw new PublishingError("conflict");
  await recordPublication(tx, target, ownerId, "Before applying Notion import");
  const updated = await tx.content.findUniqueOrThrow({ where: { id: target.id } });
  await recordPublication(tx, updated, ownerId, "Notion import published");
  await tx.auditLog.create({ data: {
    userId: ownerId, action: "NOTION_IMPORT_PUBLISHED", entityType: "Content", entityId: updated.id,
    metadataJson: { importedDraftId: preview.id, notionPageId: preview.notionPageId },
  } });
  return updated.slug;
}

export async function transitionContent(tx: Prisma.TransactionClient, id: string, action: PublishingAction, ownerId: string, version?: string) {
  const current = await tx.content.findFirst({ where: { id, deletedAt: null } });
  if (!current) throw new PublishingError("not_found");
  if (version && current.updatedAt.toISOString() !== version) throw new PublishingError("conflict");
  if (action === "review" && !["DRAFT", "INBOX"].includes(current.status)) throw new PublishingError("invalid");
  if (action === "review" || action === "publish") {
    if (!canPublish(current)) throw new PublishingError("incomplete");
    if (action === "publish" && !isInReview(current.status)) throw new PublishingError("needs_review");
  }
  const status = action === "review" ? "IN_REVIEW" : action === "publish" ? "PUBLISHED" : action === "archive" ? "ARCHIVED" : "DRAFT";
  const changed = await tx.content.updateMany({
    where: { id, deletedAt: null, updatedAt: current.updatedAt, status: current.status },
    data: {
      status: current.importTargetId && action === "publish" ? "IN_REVIEW" : status,
      ...(action === "publish" && !current.importTargetId ? {
        publishedAt: current.publishedAt ?? new Date(),
        visibility: current.visibility === "PRIVATE" ? "PUBLIC" : current.visibility,
      } : {}),
      scheduledAt: null,
      updatedAt: new Date(Math.max(Date.now(), current.updatedAt.getTime() + 1)),
    },
  });
  if (!changed.count) throw new PublishingError("conflict");
  if (action === "publish" && current.importTargetId) return applyMatchedImport(tx, current, ownerId);
  if (action === "publish") await recordPublication(tx, current, ownerId, "Published");
  await tx.auditLog.create({ data: {
    userId: ownerId, action: `CONTENT_${status}`, entityType: "Content", entityId: id,
  } });
  return current.slug;
}

export async function transitionSingleContent(id: string, action: PublishingAction, ownerId: string, version?: string) {
  return prisma.$transaction((tx) => transitionContent(tx, id, action, ownerId, version));
}
