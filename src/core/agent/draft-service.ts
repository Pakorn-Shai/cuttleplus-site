import "server-only";

import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { buildContentArtifacts, createStoredDocument, readerBlocksToEditorBlocks } from "@/core/content/document";
import { contentBlockSchema } from "@/core/content/blocks/schema";
import { createSlug } from "@/core/content/slug";
import { assertLearningBlocksArePublicSafe } from "@/core/content/learning-privacy";
import type { ContentBlock } from "@/core/content/types";
import type { LearningBlock } from "@/core/content/learning-blocks";
import { safeHttpUrlSchema } from "@/lib/safe-url";

const sourceInputSchema = z.object({
  url: safeHttpUrlSchema,
  title: z.string().max(240).optional(),
  author: z.string().max(160).optional(),
  publisher: z.string().max(160).optional(),
  sourceType: z.string().max(80).optional(),
  note: z.string().max(1000).optional(),
  accessedAt: z.string().datetime().optional(),
});

export const agentDraftPackageSchema = z.object({
  schemaVersion: z.literal(1),
  requestId: z.string().min(4).max(160).optional(),
  title: z.string().trim().min(1).max(240),
  subtitle: z.string().trim().max(300).optional(),
  slug: z.string().trim().max(240).optional(),
  excerpt: z.string().trim().max(500).default(""),
  contentType: z.enum([
    "QUICK_NOTE",
    "KNOWLEDGE_NOTE",
    "TUTORIAL",
    "ARTICLE",
    "CODE_SNIPPET",
    "TROUBLESHOOTING",
    "CHEAT_SHEET",
    "REFERENCE",
    "LEARNING_LOG",
    "PROJECT_NOTE",
    "CASE_STUDY",
    "CHECKLIST",
  ]).default("ARTICLE"),
  /** Agents can ONLY create DRAFT or IN_REVIEW content — never PUBLISHED or DELETED. */
  status: z.enum(["DRAFT", "IN_REVIEW"]).default("IN_REVIEW"),
  visibility: z.enum(["PRIVATE", "UNLISTED", "PUBLIC"]).default("PUBLIC"),
  categorySlug: z.string().trim().max(160).optional(),
  seriesSlug: z.string().trim().max(160).optional(),
  seriesPosition: z.number().int().min(1).max(9999).optional(),
  tags: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  coverMediaId: z.string().cuid().optional(),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(320).optional(),
  ogImageUrl: safeHttpUrlSchema.optional(),
  blocks: z.array(contentBlockSchema).min(1).max(500),
  sources: z.array(sourceInputSchema).max(30).default([]),
  agentNotes: z.string().max(1000).optional(),
});

export type AgentDraftPackage = z.infer<typeof agentDraftPackageSchema>;

function isLearningBlock(block: ContentBlock): block is LearningBlock {
  return block.type === "executable-code" || block.type === "formula-example" || block.type === "automation-script";
}

async function resolveUniqueSlug(tx: Prisma.TransactionClient, requested: string, excludeId?: string) {
  const matches = await tx.content.findMany({
    where: {
      OR: [{ slug: requested }, { slug: { startsWith: `${requested}-` } }],
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { slug: true },
  });
  const used = new Set(matches.map((item) => item.slug));
  let candidate = requested;
  let suffix = 2;
  while (used.has(candidate)) candidate = `${requested}-${suffix++}`;
  return candidate;
}

export async function submitAgentDraft(
  pkg: AgentDraftPackage,
  agentKey: { id: string; name: string },
  existingContentId?: string,
) {
  assertLearningBlocksArePublicSafe(pkg.blocks.filter(isLearningBlock));

  // Idempotency check by requestId on create (scoped to the calling agentKey)
  if (!existingContentId && pkg.requestId) {
    const existingByRequest = await prisma.content.findFirst({
      where: { agentRequestId: pkg.requestId, agentKeyId: agentKey.id },
      select: { id: true, slug: true, status: true, visibility: true, updatedAt: true },
    });
    if (existingByRequest) {
      return {
        idempotentReplay: true,
        draft: existingByRequest,
      };
    }
  }

  const baseSlug = createSlug(pkg.slug || pkg.title);
  if (!baseSlug) throw new Error("INVALID_SLUG");

  const artifacts = buildContentArtifacts(pkg.blocks);
  const editorBlocks = readerBlocksToEditorBlocks(artifacts.blocks);
  const document = createStoredDocument(artifacts.blocks, editorBlocks) as unknown as Prisma.InputJsonValue;
  const readingTime = Math.max(1, Math.ceil(artifacts.plainText.split(/\s+/u).filter(Boolean).length / 200));

  const [category, series, coverMedia] = await Promise.all([
    pkg.categorySlug ? prisma.category.findUnique({ where: { slug: pkg.categorySlug } }) : Promise.resolve(null),
    pkg.seriesSlug ? prisma.series.findUnique({ where: { slug: pkg.seriesSlug }, include: { items: { select: { position: true } } } }) : Promise.resolve(null),
    pkg.coverMediaId ? prisma.media.findUnique({ where: { id: pkg.coverMediaId }, select: { id: true } }) : Promise.resolve(null),
  ]);

  const draft = await prisma.$transaction(async (tx) => {
    if (existingContentId) {
      const current = await tx.content.findUnique({
        where: { id: existingContentId },
        select: { id: true, status: true, deletedAt: true, agentKeyId: true },
      });
      if (!current || current.deletedAt || current.agentKeyId !== agentKey.id) {
        throw new Error("DRAFT_NOT_FOUND");
      }
      if (
        current.status === "PUBLISHED" ||
        current.status === "SCHEDULED" ||
        current.status === "ARCHIVED" ||
        current.status === "DELETED"
      ) {
        throw new Error("CANNOT_MODIFY_LIVE_CONTENT");
      }
    }

    const slug = await resolveUniqueSlug(tx, baseSlug, existingContentId);
    const uniqueTagsBySlug = new Map<string, string>();
    for (const rawTag of pkg.tags) {
      const name = rawTag.trim();
      const tagSlug = createSlug(name);
      if (name && tagSlug && !uniqueTagsBySlug.has(tagSlug)) {
        uniqueTagsBySlug.set(tagSlug, name);
      }
    }
    const tagRecords = await Promise.all(
      [...uniqueTagsBySlug.entries()].map(([tagSlug, name]) =>
        tx.tag.upsert({
          where: { slug: tagSlug },
          update: { name },
          create: { name, slug: tagSlug },
        }),
      ),
    );

    const commonData = {
      title: pkg.title,
      subtitle: pkg.subtitle || null,
      slug,
      excerpt: pkg.excerpt || artifacts.plainText.slice(0, 220),
      contentType: pkg.contentType,
      status: pkg.status,
      visibility: pkg.visibility,
      contentJson: document,
      contentHtml: artifacts.html,
      plainText: artifacts.plainText,
      readingTime,
      categoryId: category?.id ?? null,
      coverMediaId: coverMedia?.id ?? null,
      seoTitle: pkg.seoTitle || null,
      seoDescription: pkg.seoDescription || null,
      ogImageUrl: pkg.ogImageUrl || null,
      agentKeyId: agentKey.id,
      ...(pkg.requestId ? { agentRequestId: pkg.requestId } : {}),
    };

    const content = existingContentId
      ? await tx.content.update({
          where: { id: existingContentId },
          data: {
            ...commonData,
            tags: { deleteMany: {}, create: tagRecords.map((tag) => ({ tagId: tag.id })) },
            sources: {
              deleteMany: {},
              create: pkg.sources.map((s) => ({
                url: s.url,
                title: s.title ?? null,
                author: s.author ?? null,
                publisher: s.publisher ?? null,
                sourceType: s.sourceType ?? "reference",
                note: s.note ?? null,
                accessedAt: s.accessedAt ? new Date(s.accessedAt) : new Date(),
              })),
            },
          },
        })
      : await tx.content.create({
          data: {
            ...commonData,
            tags: { create: tagRecords.map((tag) => ({ tagId: tag.id })) },
            sources: {
              create: pkg.sources.map((s) => ({
                url: s.url,
                title: s.title ?? null,
                author: s.author ?? null,
                publisher: s.publisher ?? null,
                sourceType: s.sourceType ?? "reference",
                note: s.note ?? null,
                accessedAt: s.accessedAt ? new Date(s.accessedAt) : new Date(),
              })),
            },
          },
        });

    if (series) {
      const existingSeriesItem = await tx.seriesItem.findUnique({
        where: { seriesId_contentId: { seriesId: series.id, contentId: content.id } },
      });
      if (!existingSeriesItem) {
        const maxPos = series.items.reduce((max, item) => Math.max(max, item.position), -1);
        const requestedPos = pkg.seriesPosition ? pkg.seriesPosition - 1 : maxPos + 1;
        const usedPositions = new Set(series.items.map((item) => item.position));
        let position = Math.max(0, requestedPos);
        while (usedPositions.has(position)) position++;
        await tx.seriesItem.create({
          data: { seriesId: series.id, contentId: content.id, position },
        });
      }
    }

    const latestRev = await tx.contentRevision.aggregate({
      where: { contentId: content.id },
      _max: { revisionNumber: true },
    });
    await tx.contentRevision.create({
      data: {
        contentId: content.id,
        revisionNumber: (latestRev._max.revisionNumber ?? 0) + 1,
        title: content.title,
        excerpt: content.excerpt,
        contentJson: document,
        contentHtml: content.contentHtml,
        plainText: content.plainText,
        source: "AI",
        reason: pkg.agentNotes
          ? `Agent (${agentKey.name}): ${pkg.agentNotes.slice(0, 200)}`
          : `External AI Agent submission (${agentKey.name})`,
      },
    });

    await tx.auditLog.create({
      data: {
        action: existingContentId ? "AGENT_DRAFT_UPDATED" : "AGENT_DRAFT_CREATED",
        entityType: "Content",
        entityId: content.id,
        metadataJson: {
          agentKeyId: agentKey.id,
          agentName: agentKey.name,
          requestId: pkg.requestId ?? null,
          status: content.status,
          blockCount: artifacts.blocks.length,
        },
      },
    });

    return {
      id: content.id,
      slug: content.slug,
      status: content.status,
      visibility: content.visibility,
      updatedAt: content.updatedAt,
    };
  });

  return { idempotentReplay: false, draft };
}
