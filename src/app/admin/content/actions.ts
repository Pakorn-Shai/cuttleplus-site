"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOwner } from "@/lib/auth";
import { importMarkdown } from "@/core/content/import";
import { compareBySeriesOrder, generatePublishSlots, parseBangkokScheduleInput } from "@/core/content/schedule-slots";
import { publishDueScheduledContent } from "@/core/content/scheduler";

const actionSchema = z.object({ contentId: z.string().cuid(), action: z.enum(["publish", "draft", "archive", "restore"]), returnTo: z.enum(["content", "inbox"]).default("content") });

const scheduleSchema = z.object({
  contentId: z.string().cuid(),
  scheduleDate: z.string().optional(),
  scheduleSlot: z.string().optional(),
  scheduledAt: z.string().optional(),
  returnTo: z.enum(["content", "inbox"]).default("content"),
});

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
      metadataJson: { source: "markdown", blockCount: result.blockCount },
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
  const existing = await prisma.content.findUnique({ where: { id: parsed.data.contentId } });
  if (!existing) redirect("/admin/content?result=not_found");
  if (parsed.data.action === "publish" && (!existing.title.trim() || !existing.slug.trim() || !existing.plainText.trim())) redirect("/admin/content?result=incomplete");

  await prisma.$transaction(async (tx) => {
    const status = parsed.data.action === "publish" ? "PUBLISHED" : parsed.data.action === "archive" ? "ARCHIVED" : "DRAFT";
    const content = await tx.content.update({
      where: { id: existing.id },
      data: {
        status,
        visibility: status === "PUBLISHED" && existing.visibility === "PRIVATE" ? "PUBLIC" : existing.visibility,
        publishedAt: status === "PUBLISHED" ? existing.publishedAt ?? new Date() : existing.publishedAt,
        // Leaving the scheduled state clears any pending schedule.
        scheduledAt: status === "PUBLISHED" ? existing.scheduledAt : null,
      },
    });
    if (status === "PUBLISHED") {
      const latest = await tx.contentRevision.aggregate({ where: { contentId: content.id }, _max: { revisionNumber: true } });
      await tx.contentRevision.create({ data: { contentId: content.id, revisionNumber: (latest._max.revisionNumber ?? 0) + 1, title: content.title, excerpt: content.excerpt, contentJson: content.contentJson as Prisma.InputJsonValue, contentHtml: content.contentHtml, plainText: content.plainText, createdById: owner.id, reason: "Published" } });
    }
    await tx.auditLog.create({ data: { userId: owner.id, action: `CONTENT_${status}`, entityType: "Content", entityId: content.id } });
  });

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
  revalidatePath(`/knowledge/${existing.slug}`);
  redirect(`/admin/${parsed.data.returnTo}?result=${parsed.data.action}`);
}

export async function setContentScheduleAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = scheduleSchema.safeParse({
    contentId: formData.get("contentId"),
    scheduleDate: formData.get("scheduleDate")?.toString() || undefined,
    scheduleSlot: formData.get("scheduleSlot")?.toString() || undefined,
    scheduledAt: formData.get("scheduledAt")?.toString() || undefined,
    returnTo: formData.get("returnTo") ?? "content",
  });
  if (!parsed.success) redirect("/admin/content?result=invalid");
  const scheduledAt = parseBangkokScheduleInput({
    scheduleDate: parsed.data.scheduleDate,
    scheduleSlot: parsed.data.scheduleSlot,
    scheduledAt: parsed.data.scheduledAt,
  });
  if (!scheduledAt) redirect("/admin/content?result=invalid");
  const existing = await prisma.content.findUnique({ where: { id: parsed.data.contentId } });
  if (!existing) redirect("/admin/content?result=not_found");
  if (!existing.title.trim() || !existing.slug.trim() || !existing.plainText.trim()) redirect("/admin/content?result=incomplete");

  await prisma.$transaction(async (tx) => {
    await tx.content.update({
      where: { id: existing.id },
      data: { status: "SCHEDULED", scheduledAt },
    });
    await tx.auditLog.create({
      data: {
        userId: owner.id,
        action: "CONTENT_SCHEDULED",
        entityType: "Content",
        entityId: existing.id,
        metadataJson: { scheduledAt: scheduledAt.toISOString() },
      },
    });
  });

  revalidatePath("/admin/content");
  revalidatePath("/admin/inbox");
  revalidatePath("/admin/agent");
  revalidatePath("/admin/series");
  redirect(`/admin/${parsed.data.returnTo}?result=scheduled`);
}

export async function bulkScheduleBySeriesAction(formData: FormData) {
  const owner = await requireOwner();
  const returnToRaw = formData.get("returnTo")?.toString();
  const returnTo = returnToRaw === "series" ? "series" : "content";
  const seriesId = formData.get("seriesId")?.toString().trim() || undefined;
  const startDate = formData.get("startDate")?.toString().trim() || undefined;
  const startSlot = formData.get("startSlot")?.toString().trim() || undefined;
  const selectedIds = formData.getAll("ids").filter((id): id is string => typeof id === "string" && id.length > 0);

  if (!seriesId && selectedIds.length === 0) {
    redirect(`/admin/${returnTo}?result=invalid` as Route);
  }

  const schedulableStatuses = ["DRAFT" as const, "INBOX" as const, "IN_REVIEW" as const, "READY" as const];
  const candidates = await prisma.content.findMany({
    where: {
      deletedAt: null,
      status: { in: schedulableStatuses },
      ...(seriesId ? { seriesItems: { some: { seriesId } } } : { id: { in: selectedIds } }),
    },
    select: {
      id: true,
      title: true,
      slug: true,
      plainText: true,
      createdAt: true,
      seriesItems: {
        where: seriesId ? { seriesId } : undefined,
        select: { position: true, series: { select: { name: true } } },
        orderBy: { position: "asc" },
        take: 1,
      },
    },
  });

  const eligible = candidates.filter((item) => item.title.trim() && item.slug.trim() && item.plainText.trim());
  if (eligible.length === 0) {
    redirect(`/admin/${returnTo}?result=no_schedulable` as Route);
  }

  const ordered = [...eligible].sort((a, b) =>
    compareBySeriesOrder(
      {
        title: a.title,
        createdAt: a.createdAt,
        seriesName: a.seriesItems[0]?.series.name ?? null,
        seriesPosition: a.seriesItems[0]?.position ?? null,
      },
      {
        title: b.title,
        createdAt: b.createdAt,
        seriesName: b.seriesItems[0]?.series.name ?? null,
        seriesPosition: b.seriesItems[0]?.position ?? null,
      },
    ),
  );

  const existingScheduled = await prisma.content.findMany({
    where: { status: "SCHEDULED", scheduledAt: { not: null }, deletedAt: null },
    select: { scheduledAt: true },
  });
  const occupiedTimestamps = new Set(existingScheduled.map((item) => item.scheduledAt!.getTime()));
  const slots = generatePublishSlots(ordered.length, { startDate, startSlot, occupiedTimestamps });

  await prisma.$transaction(async (tx) => {
    for (let i = 0; i < ordered.length; i += 1) {
      await tx.content.update({
        where: { id: ordered[i].id },
        data: { status: "SCHEDULED", scheduledAt: slots[i] },
      });
    }
    await tx.auditLog.create({
      data: {
        userId: owner.id,
        action: "CONTENT_BULK_SCHEDULED",
        entityType: seriesId ? "Series" : "Content",
        entityId: seriesId ?? null,
        metadataJson: {
          count: ordered.length,
          items: ordered.map((item, idx) => ({
            id: item.id,
            title: item.title,
            series: item.seriesItems[0]?.series.name ?? null,
            position: item.seriesItems[0]?.position ?? null,
            scheduledAt: slots[idx].toISOString(),
          })),
        },
      },
    });
  });

  revalidatePath("/admin");
  revalidatePath("/admin/content");
  revalidatePath("/admin/inbox");
  revalidatePath("/admin/agent");
  revalidatePath("/admin/series");
  redirect(`/admin/${returnTo}?result=bulk_scheduled&count=${ordered.length}` as Route);
}

export async function runScheduledPublishNowAction(formData: FormData) {
  await requireOwner();
  const returnToRaw = formData.get("returnTo")?.toString();
  const returnTo = returnToRaw === "agent" ? "agent" : "content";
  const summary = await publishDueScheduledContent();

  if (summary.published > 0) {
    revalidatePath("/");
    revalidatePath("/knowledge");
    revalidatePath("/categories");
    revalidatePath("/categories/[slug]", "page");
    revalidatePath("/tags");
    revalidatePath("/tags/[slug]", "page");
    revalidatePath("/series");
    revalidatePath("/series/[slug]", "page");
    revalidatePath("/collections");
    revalidatePath("/collections/[slug]", "page");
    revalidatePath("/sitemap.xml");
    revalidatePath("/llms.txt");
    for (const item of summary.items) {
      if (item.result === "published") revalidatePath(`/knowledge/${item.slug}`);
    }
  }
  revalidatePath("/admin");
  revalidatePath("/admin/content");
  revalidatePath("/admin/agent");
  revalidatePath("/admin/series");
  redirect(`/admin/${returnTo}?result=scheduler_ran&published=${summary.published}` as Route);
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
    await tx.content.update({ where: { id: contentId }, data: { deletedAt: new Date(), status: "DELETED" as const, scheduledAt: null } });
    await tx.auditLog.create({ data: { userId: owner.id, action: "CONTENT_DELETED", entityType: "Content", entityId: contentId, metadataJson: { title } } });
  });
  revalidatePath("/admin");
  revalidatePath("/admin/content");
  revalidatePath("/admin/inbox");
  revalidatePath("/");
  revalidatePath("/knowledge");
  revalidatePath(`/knowledge/${content.slug}`);
  revalidatePath("/categories");
  revalidatePath("/tags");
  revalidatePath("/series");
  revalidatePath("/collections");
  revalidatePath("/sitemap.xml");
  revalidatePath("/rss.xml");
  revalidatePath("/llms.txt");
  redirect("/admin/content?result=deleted");
}

export async function restoreDeletedContentAction(formData: FormData) {
  const owner = await requireOwner();
  const contentId = formData.get("contentId");
  if (!contentId || typeof contentId !== "string") redirect("/admin/content?result=invalid");
  const content = await prisma.content.findUnique({ where: { id: contentId } });
  if (!content || !content.deletedAt) redirect("/admin/content?result=not_found");

  await prisma.$transaction(async (tx) => {
    await tx.content.update({
      where: { id: contentId },
      data: { deletedAt: null, status: "DRAFT", visibility: "PRIVATE", scheduledAt: null },
    });
    await tx.auditLog.create({
      data: { userId: owner.id, action: "CONTENT_RESTORED_FROM_TRASH", entityType: "Content", entityId: contentId, metadataJson: { title: content.title } },
    });
  });

  revalidatePath("/admin");
  revalidatePath("/admin/content");
  redirect("/admin/content?result=restored_trash");
}

export async function permanentlyDeleteContentAction(formData: FormData) {
  const owner = await requireOwner();
  const contentId = formData.get("contentId");
  if (!contentId || typeof contentId !== "string") redirect("/admin/content?result=invalid");
  const content = await prisma.content.findUnique({ where: { id: contentId } });
  if (!content || !content.deletedAt) redirect("/admin/content?result=not_found");

  await prisma.$transaction(async (tx) => {
    await tx.content.delete({ where: { id: contentId } });
    await tx.auditLog.create({
      data: { userId: owner.id, action: "CONTENT_PERMANENTLY_DELETED", entityType: "Content", entityId: contentId, metadataJson: { title: content.title, slug: content.slug } },
    });
  });

  revalidatePath("/admin");
  revalidatePath("/admin/content");
  redirect("/admin/content?result=purged");
}

const relationSchema = z.object({
  sourceContentId: z.string().cuid(),
  targetContentId: z.string().cuid(),
  relationType: z.enum(["RELATED", "PREREQUISITE", "FOLLOW_UP", "ALTERNATIVE", "SUPERSEDES", "PART_OF"]),
});

export async function addContentRelationAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = relationSchema.safeParse({
    sourceContentId: formData.get("sourceContentId"),
    targetContentId: formData.get("targetContentId"),
    relationType: formData.get("relationType"),
  });
  if (!parsed.success || parsed.data.sourceContentId === parsed.data.targetContentId) {
    return;
  }
  const [source, target] = await Promise.all([
    prisma.content.findUnique({ where: { id: parsed.data.sourceContentId }, select: { id: true, slug: true } }),
    prisma.content.findUnique({ where: { id: parsed.data.targetContentId }, select: { id: true, slug: true } }),
  ]);
  if (!source || !target) return;

  await prisma.contentRelation.upsert({
    where: {
      sourceContentId_targetContentId_relationType: {
        sourceContentId: parsed.data.sourceContentId,
        targetContentId: parsed.data.targetContentId,
        relationType: parsed.data.relationType,
      },
    },
    update: {},
    create: parsed.data,
  });
  await prisma.auditLog.create({
    data: {
      userId: owner.id,
      action: "CONTENT_RELATION_ADDED",
      entityType: "Content",
      entityId: source.id,
      metadataJson: parsed.data,
    },
  });
  revalidatePath(`/admin/content/${source.id}/edit`);
  revalidatePath(`/knowledge/${source.slug}`);
  revalidatePath(`/knowledge/${target.slug}`);
}

export async function removeContentRelationAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = relationSchema.safeParse({
    sourceContentId: formData.get("sourceContentId"),
    targetContentId: formData.get("targetContentId"),
    relationType: formData.get("relationType"),
  });
  if (!parsed.success) return;

  await prisma.contentRelation.deleteMany({
    where: {
      sourceContentId: parsed.data.sourceContentId,
      targetContentId: parsed.data.targetContentId,
      relationType: parsed.data.relationType,
    },
  });
  await prisma.auditLog.create({
    data: {
      userId: owner.id,
      action: "CONTENT_RELATION_REMOVED",
      entityType: "Content",
      entityId: parsed.data.sourceContentId,
      metadataJson: parsed.data,
    },
  });
  revalidatePath(`/admin/content/${parsed.data.sourceContentId}/edit`);
  revalidatePath("/knowledge");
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
    // Preserve any existing aliases pointing to the source tag by reassigning them to the target tag
    await tx.tagAlias.updateMany({ where: { tagId: sourceId }, data: { tagId: targetId } });
    // Upsert alias from source → target without crashing if normalizedAlias already exists
    const normalized = source.slug.toLowerCase();
    await tx.tagAlias.upsert({
      where: { normalizedAlias: normalized },
      update: { tagId: targetId, alias: source.slug },
      create: { tagId: targetId, alias: source.slug, normalizedAlias: normalized },
    });
    await tx.tag.delete({ where: { id: sourceId } });
    await tx.auditLog.create({ data: { userId: owner.id, action: "TAG_MERGED", entityType: "Tag", entityId: targetId, metadataJson: { sourceName: source.name, sourceId, targetName: target.name } } });
  });

  revalidatePath("/admin/tags");
  revalidatePath("/tags");
  revalidatePath("/tags/[slug]", "page");
  revalidatePath("/sitemap.xml");
  redirect("/admin/tags?result=merged");
}

export async function bulkUpdateContentAction(formData: FormData) {
  const owner = await requireOwner();
  const ids = formData.getAll("ids").filter((id): id is string => typeof id === "string" && id.length > 0);
  const action = formData.get("bulkAction");
  if (!ids.length || !action || typeof action !== "string") redirect("/admin/content?result=invalid");

  if (action === "delete") {
    await prisma.$transaction(async (tx) => {
      await tx.content.updateMany({ where: { id: { in: ids } }, data: { deletedAt: new Date(), status: "DELETED" as const, scheduledAt: null } });
      await tx.auditLog.create({ data: { userId: owner.id, action: "CONTENT_BULK_DELETED", entityType: "Content", metadataJson: { count: ids.length, ids } } });
    });
  } else if (action === "archive") {
    await prisma.$transaction(async (tx) => {
      await tx.content.updateMany({ where: { id: { in: ids } }, data: { status: "ARCHIVED" as const, scheduledAt: null } });
      await tx.auditLog.create({ data: { userId: owner.id, action: "CONTENT_BULK_ARCHIVED", entityType: "Content", metadataJson: { count: ids.length, ids } } });
    });
  } else if (action === "publish") {
    await prisma.$transaction(async (tx) => {
      await tx.content.updateMany({ where: { id: { in: ids }, status: { in: ["DRAFT" as const, "READY" as const] } }, data: { status: "PUBLISHED" as const, publishedAt: new Date(), visibility: "PUBLIC" as const } });
      await tx.auditLog.create({ data: { userId: owner.id, action: "CONTENT_BULK_PUBLISHED", entityType: "Content", metadataJson: { count: ids.length, ids } } });
    });
  } else {
    redirect("/admin/content?result=invalid");
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/content");
  revalidatePath("/knowledge");
  revalidatePath("/sitemap.xml");
  revalidatePath("/rss.xml");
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
    await tx.auditLog.create({ data: { userId: owner.id, action: `INBOX_BULK_${status}`, entityType: "Content", entityId: ids.join(","), metadataJson: { detail: `${ids.length} items moved to ${status}`, count: ids.length } } });
  });
  revalidatePath("/admin/inbox");
  revalidatePath("/admin");
  redirect(`/admin/inbox?result=bulk_${parsed.data.action}`);
}
