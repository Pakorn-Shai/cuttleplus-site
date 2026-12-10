"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";
import { importMarkdown } from "@/core/content/import";
import { canPublish, isInReview, PublishingError, transitionContent, transitionSingleContent } from "@/core/content/publishing";

const actionSchema = z.object({ contentId: z.string().cuid(), action: z.enum(["review", "publish", "draft", "archive", "restore"]), returnTo: z.enum(["content", "inbox"]).default("content") });

const scheduleSchema = z.object({ contentId: z.string().cuid(), scheduledAt: z.string().min(1), returnTo: z.enum(["content", "inbox"]).default("content") });

const importMarkdownSchema = z.object({
  markdown: z.string().min(1, "Markdown content is required"),
  categorySlug: z.string().optional(),
  status: z.enum(["DRAFT", "INBOX"]).default("DRAFT"),
  visibility: z.enum(["PRIVATE", "UNLISTED", "PUBLIC"]).default("PRIVATE"),
});

export async function importMarkdownAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = importMarkdownSchema.safeParse({
    markdown: formData.get("markdown"),
    categorySlug: formData.get("categorySlug") || undefined,
    status: formData.get("status") || "DRAFT",
    visibility: formData.get("visibility") || "PRIVATE",
  });
  if (!parsed.success) redirect("/admin/content/import?result=invalid" as Route);

  const category = parsed.data.categorySlug
    ? await prisma.category.findUnique({ where: { slug: parsed.data.categorySlug } })
    : null;

  const result = await importMarkdown(parsed.data.markdown, {
    categoryId: category?.id ?? undefined,
    status: parsed.data.status,
    visibility: parsed.data.visibility,
  });

  await prisma.auditLog.create({
    data: {
      userId: owner.id,
      action: "CONTENT_IMPORTED",
      entityType: "Content",
      entityId: result.contentId,
      metadataJson: { source: "markdown", blockCount: result.blockCount, warnings: result.warnings ?? [] },
    },
  });

  revalidatePath("/admin/content");
  revalidatePath("/knowledge");
  revalidatePath("/");
  redirect(`/admin/content/${result.contentId}/edit`);
}

export async function updateContentStatusAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = actionSchema.safeParse({ contentId: formData.get("contentId"), action: formData.get("action"), returnTo: formData.get("returnTo") ?? "content" });
  if (!parsed.success) redirect("/admin/content?result=invalid");
  const version = formData.get("version");
  let slug: string;
  try {
    slug = await transitionSingleContent(parsed.data.contentId, parsed.data.action, owner.id, typeof version === "string" && version ? version : undefined);
  } catch (error) {
    if (error instanceof PublishingError) redirect(`/admin/content?result=${error.code}`);
    throw error;
  }

  revalidatePath("/");
  revalidatePath("/knowledge");
  revalidatePath("/tags");
  revalidatePath("/tags/[slug]", "page");
  revalidatePath("/series");
  revalidatePath("/series/[slug]", "page");
  revalidatePath("/collections");
  revalidatePath("/collections/[slug]", "page");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin");
  revalidatePath("/admin/content");
  revalidatePath(`/knowledge/${slug}`);
  redirect(`/admin/${parsed.data.returnTo}?result=${parsed.data.action}`);
}

export async function setContentScheduleAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = scheduleSchema.safeParse({ contentId: formData.get("contentId"), scheduledAt: formData.get("scheduledAt"), returnTo: formData.get("returnTo") ?? "content" });
  if (!parsed.success) redirect("/admin/content?result=invalid");
  const scheduledAt = new Date(parsed.data.scheduledAt);
  if (Number.isNaN(scheduledAt.getTime())) redirect("/admin/content?result=invalid");
  const existing = await prisma.content.findUnique({ where: { id: parsed.data.contentId } });
  if (!existing) redirect("/admin/content?result=not_found");
  if (!canPublish(existing)) redirect("/admin/content?result=incomplete");
  if (!isInReview(existing.status) || existing.importTargetId) redirect("/admin/content?result=needs_review");

  await prisma.$transaction(async (tx) => {
    const updated = await tx.content.updateMany({
      where: { id: existing.id, status: existing.status, updatedAt: existing.updatedAt, deletedAt: null },
      data: { status: "SCHEDULED", scheduledAt },
    });
    if (!updated.count) redirect("/admin/content?result=conflict");
    await tx.auditLog.create({ data: { userId: owner.id, action: "CONTENT_SCHEDULED", entityType: "Content", entityId: existing.id, metadataJson: { scheduledAt: scheduledAt.toISOString() } } });
  });

  revalidatePath("/admin/content");
  revalidatePath("/admin/inbox");
  redirect(`/admin/${parsed.data.returnTo}?result=scheduled`);
}

export async function deleteContentAction(formData: FormData) {
  const owner = await requireOwner();
  const contentId = formData.get("contentId");
  if (!contentId || typeof contentId !== "string") redirect("/admin/content?result=invalid");
  const content = await prisma.content.findUnique({ where: { id: contentId } });
  if (!content) redirect("/admin/content?result=not_found");
  const title = content.title;
  await prisma.$transaction(async (tx) => {
    // Soft-delete: set deletedAt so it can be recovered if needed
    await tx.content.update({ where: { id: contentId }, data: { deletedAt: new Date(), status: "DELETED" as const } });
    await tx.auditLog.create({ data: { userId: owner.id, action: "CONTENT_DELETED", entityType: "Content", entityId: contentId, metadataJson: { title } } });
  });
  revalidatePath("/admin/content");
  revalidatePath("/admin/inbox");
  revalidatePath("/");
  revalidatePath("/knowledge");
  revalidatePath("/sitemap.xml");
  redirect("/admin/content?result=deleted");
}

export async function duplicateContentAction(formData: FormData) {
  const owner = await requireOwner();
  const contentId = formData.get("contentId");
  if (!contentId || typeof contentId !== "string") redirect("/admin/content?result=invalid");
  const source = await prisma.content.findUnique({ where: { id: contentId }, include: { tags: { include: { tag: true } } } });
  if (!source) redirect("/admin/content?result=not_found");

  const baseSlug = `${source.slug}-duplicate`;
  const usedSlugs = new Set((await prisma.content.findMany({ where: { slug: { startsWith: baseSlug } }, select: { slug: true } })).map((c) => c.slug));
  let slug = baseSlug;
  let suffix = 2;
  while (usedSlugs.has(slug)) slug = `${baseSlug}-${suffix++}`;

  const dup = await prisma.$transaction(async (tx) => {
    const content = await tx.content.create({
      data: {
        title: `${source.title} (สำเนา)`,
        slug,
        excerpt: source.excerpt ? `[สำเนา] ${source.excerpt}` : null,
        contentType: source.contentType,
        status: "DRAFT" as const,
        visibility: "PRIVATE" as const,
        contentJson: source.contentJson as Prisma.InputJsonValue,
        contentHtml: source.contentHtml,
        plainText: source.plainText,
        readingTime: source.readingTime,
        categoryId: source.categoryId,
        tags: { create: source.tags.map(({ tag }) => ({ tagId: tag.id })) },
      },
    });
    await tx.auditLog.create({ data: { userId: owner.id, action: "CONTENT_DUPLICATED", entityType: "Content", entityId: content.id, metadataJson: { sourceId: contentId, sourceTitle: source.title } } });
    return content;
  });

  revalidatePath("/admin/content");
  redirect(`/admin/content/${dup.id}/edit`);
}

export async function mergeTagsAction(formData: FormData) {
  const owner = await requireOwner();
  const sourceId = formData.get("sourceTagId");
  const targetId = formData.get("targetTagId");
  if (!sourceId || !targetId || typeof sourceId !== "string" || typeof targetId !== "string" || sourceId === targetId) redirect("/admin/tags?result=invalid_merge");
  const [source, target] = await Promise.all([
    prisma.tag.findUnique({ where: { id: sourceId } }),
    prisma.tag.findUnique({ where: { id: targetId } }),
  ]);
  if (!source || !target) redirect("/admin/tags?result=not_found");

  await prisma.$transaction(async (tx) => {
    // Move all content-tag relations from source to target
    const existingPairs = new Set((await tx.contentTag.findMany({ where: { tagId: targetId }, select: { contentId: true } })).map((ct) => ct.contentId));
    const sourcePairs = await tx.contentTag.findMany({ where: { tagId: sourceId } });
    for (const pair of sourcePairs) {
      if (existingPairs.has(pair.contentId)) {
        await tx.contentTag.delete({ where: { contentId_tagId: { contentId: pair.contentId, tagId: sourceId } } });
      } else {
        await tx.contentTag.update({ where: { contentId_tagId: { contentId: pair.contentId, tagId: sourceId } }, data: { tagId: targetId } });
      }
    }
    // Create alias from source → target
    await tx.tagAlias.create({ data: { tagId: targetId, alias: source.slug, normalizedAlias: source.slug.toLowerCase() } });
    await tx.tag.delete({ where: { id: sourceId } });
    await tx.auditLog.create({ data: { userId: owner.id, action: "TAG_MERGED", entityType: "Tag", entityId: targetId, metadataJson: { sourceName: source.name, sourceId, targetName: target.name } } });
  });

  revalidatePath("/admin/tags");
  revalidatePath("/tags");
  revalidatePath("/tags/[slug]", "page");
  redirect("/admin/tags?result=merged");
}

export async function bulkUpdateContentAction(formData: FormData) {
  const owner = await requireOwner();
  const ids = formData.getAll("ids").filter((id): id is string => typeof id === "string" && id.length > 0);
  const action = formData.get("bulkAction");
  if (!ids.length || !action || typeof action !== "string") redirect("/admin/content?result=invalid");

  if (action === "delete") {
    await prisma.$transaction(async (tx) => {
      await tx.content.updateMany({ where: { id: { in: ids } }, data: { deletedAt: new Date(), status: "DELETED" as const } });
      await tx.auditLog.create({ data: { userId: owner.id, action: "CONTENT_BULK_DELETED", entityType: "Content", metadataJson: { count: ids.length, ids } } });
    });
  } else if (action === "archive") {
    await prisma.$transaction(async (tx) => {
      await tx.content.updateMany({ where: { id: { in: ids } }, data: { status: "ARCHIVED" as const } });
      await tx.auditLog.create({ data: { userId: owner.id, action: "CONTENT_BULK_ARCHIVED", entityType: "Content", metadataJson: { count: ids.length, ids } } });
    });
  } else if (action === "publish") {
    try {
      await prisma.$transaction(async (tx) => {
        for (const id of Array.from(new Set(ids)).sort()) await transitionContent(tx, id, "publish", owner.id);
      });
    } catch (error) {
      if (error instanceof PublishingError) redirect(`/admin/content?result=${error.code}`);
      throw error;
    }
  } else {
    redirect("/admin/content?result=invalid");
  }

  revalidatePath("/");
  revalidatePath("/admin/content");
  revalidatePath("/knowledge");
  revalidatePath("/sitemap.xml");
  redirect(`/admin/content?result=bulk_${action}`);
}

export async function clearContentScheduleAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = actionSchema.safeParse({ contentId: formData.get("contentId"), action: "draft", returnTo: formData.get("returnTo") ?? "content" });
  if (!parsed.success) redirect("/admin/content?result=invalid");
  const existing = await prisma.content.findUnique({ where: { id: parsed.data.contentId } });
  if (!existing) redirect("/admin/content?result=not_found");

  await prisma.$transaction(async (tx) => {
    await tx.content.update({ where: { id: existing.id }, data: { status: "DRAFT", scheduledAt: null } });
    await tx.auditLog.create({ data: { userId: owner.id, action: "CONTENT_SCHEDULE_CLEARED", entityType: "Content", entityId: existing.id } });
  });

  revalidatePath("/admin/content");
  revalidatePath("/admin/inbox");
  redirect(`/admin/${parsed.data.returnTo}?result=unscheduled`);
}

const bulkInboxSchema = z.object({ ids: z.string().min(1), action: z.enum(["draft", "archive"]) });

export async function bulkInboxAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = bulkInboxSchema.safeParse({ ids: formData.get("ids"), action: formData.get("action") });
  if (!parsed.success) redirect("/admin/inbox?result=invalid");
  const ids = parsed.data.ids.split(",").filter(Boolean);
  if (!ids.length) redirect("/admin/inbox?result=invalid");
  const status = parsed.data.action === "draft" ? "DRAFT" : "ARCHIVED";
  await prisma.$transaction(async (tx) => {
    await tx.content.updateMany({ where: { id: { in: ids }, status: "INBOX" }, data: { status } });
    await tx.auditLog.create({ data: { userId: owner.id, action: `INBOX_BULK_${status}`, entityType: "Content", entityId: ids.join(","), detail: `${ids.length} items moved to ${status}` } });
  });
  revalidatePath("/admin/inbox");
  revalidatePath("/admin");
  redirect(`/admin/inbox?result=bulk_${parsed.data.action}`);
}

export async function confirmNotionMatchAction(formData: FormData) {
  const owner = await requireOwner();
  const fields = z.object({ id: z.cuid(), targetVersion: z.iso.datetime() }).safeParse({
    id: formData.get("id"), targetVersion: formData.get("targetVersion"),
  });
  if (!fields.success) redirect("/admin/content?result=invalid");
  const { id, targetVersion } = fields.data;
  await prisma.$transaction(async (tx) => {
    const draft = await tx.content.findFirst({ where: { id, deletedAt: null, status: { in: ["DRAFT", "IN_REVIEW"] } } });
    if (!draft?.importTargetId) redirect("/admin/content?result=conflict");
    const target = await tx.content.findFirst({ where: { id: draft.importTargetId, deletedAt: null, notionPageId: null } });
    if (!target || target.updatedAt.toISOString() !== targetVersion) redirect("/admin/content?result=conflict");
    const result = await tx.content.updateMany({
      where: { id, updatedAt: draft.updatedAt },
      data: { status: "DRAFT", importTargetUpdatedAt: target.updatedAt },
    });
    if (!result.count) redirect("/admin/content?result=conflict");
    await tx.auditLog.create({ data: { userId: owner.id, action: "NOTION_MATCH_CONFIRMED", entityType: "Content", entityId: id } });
  });
  redirect(`/admin/content/${id}/preview`);
}
