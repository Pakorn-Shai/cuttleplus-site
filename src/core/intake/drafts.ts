import "server-only";

import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { contentBlockSchema } from "@/core/content/blocks/schema";
import { buildContentArtifacts, createStoredDocument, parseStoredDocument, readerBlocksToEditorBlocks } from "@/core/content/document";
import { createSlug } from "@/core/content/slug";
import { safeContentUrl } from "@/core/content/safe-url";
import type { ContentBlock } from "@/core/content/types";
import { parseYouTubeUrl } from "@/core/media/youtube";
import { isProtectedStorage, protectedMediaPath } from "@/core/media/urls";
import { prisma } from "@/lib/prisma";
import { IntakeError } from "./http";

const slug = z.string().trim().min(1).max(160);
const text = z.string().trim();
const mediaId = z.cuid();
const assetBlock = z.discriminatedUnion("type", [
  z.strictObject({ id: text.min(1).max(160), type: z.literal("image"), mediaId, alt: text.min(1).max(240), caption: text.max(500).optional() }),
  z.strictObject({ id: text.min(1).max(160), type: z.literal("attachment"), mediaId, fileName: text.min(1).max(180).optional() }),
]);
const sources = z.array(z.strictObject({
  url: z.url({ protocol: /^https?$/ }).max(2000).refine((url) => !!safeContentUrl(url)),
  title: text.max(300).optional(),
  author: text.max(200).optional(),
  publisher: text.max(200).optional(),
  accessedAt: z.iso.datetime().optional(),
})).max(30);
const articlePackage = z.strictObject({
  schemaVersion: z.literal(1),
  title: text.min(1).max(240),
  subtitle: text.max(300).optional(),
  slug: slug.optional(),
  excerpt: text.max(1000).default(""),
  categorySlug: slug,
  series: z.strictObject({ slug, position: z.number().int().min(1).max(100000) }).optional(),
  coverMediaId: mediaId.optional(),
  seo: z.strictObject({ title: text.max(120).optional(), description: text.max(250).optional() }).optional(),
  sources: sources.default([]),
  blocks: z.array(z.unknown()).min(1).max(250),
});

export function parseArticlePackage(input: unknown) {
  const result = articlePackage.safeParse(input);
  if (!result.success) throw new IntakeError(400, `Invalid article package at ${result.error.issues[0]?.path.join(".") || "root"}`);
  const ids = new Set<string>();
  const blocks = result.data.blocks.map((raw, index) => {
    const kind = raw && typeof raw === "object" && "type" in raw ? raw.type : undefined;
    const invalid = () => new IntakeError(400, `Invalid or unsupported block at blocks.${index}`);
    if (kind === "executable-code" || kind === "automation-script" || kind === "formula-example") throw invalid();
    const parsed = kind === "image" || kind === "attachment" ? assetBlock.safeParse(raw) : contentBlockSchema.safeParse(raw);
    if (!parsed.success || !parsed.data.id.trim() || parsed.data.id.length > 160 || ids.has(parsed.data.id)) throw invalid();
    const block = parsed.data;
    ids.add(block.id);
    if (block.type === "embed" && (block.embedType !== "youtube" || !safeContentUrl(block.url) || !parseYouTubeUrl(block.url))) throw invalid();
    if (block.type === "bookmark" && (!safeContentUrl(block.url) || (block.favicon && !safeContentUrl(block.favicon)))) throw invalid();
    if (block.type === "rich-paragraph" && block.spans.some((span) => span.url && !safeContentUrl(span.url))) throw invalid();
    return block;
  });
  const normalizedSlug = createSlug(result.data.slug ?? result.data.title);
  if (!normalizedSlug || normalizedSlug.length > 160) throw new IntakeError(400, "Invalid article slug");
  return { ...result.data, slug: normalizedSlug, blocks };
}

type ArticlePackage = ReturnType<typeof parseArticlePackage>;

export function draftSummary(row: { id: string; slug: string; status: string; updatedAt: Date }) {
  return { id: row.id, slug: row.slug, status: row.status, version: row.updatedAt.toISOString() };
}

export async function getAgentDraft(agentId: string, id: string) {
  const row = await prisma.content.findFirst({
    where: { id, agentId, deletedAt: null },
    include: { category: { select: { slug: true } }, seriesItems: { include: { series: { select: { slug: true } } }, orderBy: { seriesId: "asc" } }, sources: true },
  });
  if (!row) throw new IntakeError(404, "Draft not found");
  return {
    ...draftSummary(row),
    schemaVersion: 1,
    title: row.title, subtitle: row.subtitle, excerpt: row.excerpt, categorySlug: row.category?.slug ?? null,
    series: row.seriesItems.map((item) => ({ slug: item.series.slug, position: item.position })),
    coverMediaId: row.coverMediaId, seo: { title: row.seoTitle, description: row.seoDescription },
    sources: row.sources.map(({ url, title, author, publisher, accessedAt }) => ({ url, title, author, publisher, accessedAt })),
    blocks: parseStoredDocument(row.contentJson).readerBlocks,
  };
}

export async function writeAgentDraft(tx: Prisma.TransactionClient, agentId: string, pkg: ArticlePackage, change?: { id: string; version: Date }) {
  const current = change && await tx.content.findFirst({ where: { id: change.id, agentId, deletedAt: null } });
  if (change && !current) throw new IntakeError(404, "Draft not found");
  if (current && (current.status !== "DRAFT" || current.updatedAt.getTime() !== change?.version.getTime())) {
    throw new IntakeError(409, "Draft is in review or its version has changed");
  }
  const category = await tx.category.findUnique({ where: { slug: pkg.categorySlug }, select: { id: true } });
  if (!category) throw new IntakeError(422, "Category was not found");
  const series = pkg.series && await tx.series.findUnique({ where: { slug: pkg.series.slug }, select: { id: true } });
  if (pkg.series && !series) throw new IntakeError(422, "Series was not found");
  const ids = [...new Set([pkg.coverMediaId, ...pkg.blocks.map((block) => "mediaId" in block ? block.mediaId : undefined)].filter((id): id is string => !!id))];
  const media = new Map((await tx.media.findMany({ where: { id: { in: ids }, agentId } })).filter((item) => isProtectedStorage(item.storageProvider)).map((item) => [item.id, item]));
  if (ids.some((id) => !media.has(id))) throw new IntakeError(422, "Referenced media does not belong to this agent");
  if (pkg.coverMediaId && !media.get(pkg.coverMediaId)?.mimeType.startsWith("image/")) throw new IntakeError(422, "Cover media must be an image");

  const blocks = pkg.blocks.map((block): ContentBlock => {
    if (!("mediaId" in block)) {
      if (block.type === "image" || block.type === "attachment" || block.type === "executable-code" || block.type === "automation-script" || block.type === "formula-example") {
        throw new IntakeError(400, "Invalid block");
      }
      return block;
    }
    const file = media.get(block.mediaId)!;
    const url = protectedMediaPath(file.id);
    if (block.type === "attachment") return {
      id: block.id, type: "attachment", url, fileName: block.fileName ?? file.fileName,
      fileSize: file.fileSize, mimeType: file.mimeType,
    };
    if (!file.mimeType.startsWith("image/")) throw new IntakeError(422, "Image blocks require image media");
    return { id: block.id, type: "image", src: url, alt: block.alt, caption: block.caption };
  });
  const artifacts = buildContentArtifacts(blocks);
  const document = createStoredDocument(artifacts.blocks, readerBlocksToEditorBlocks(artifacts.blocks)) as unknown as Prisma.InputJsonValue;
  const data = {
    title: pkg.title, subtitle: pkg.subtitle ?? null, slug: pkg.slug, excerpt: pkg.excerpt,
    seoTitle: pkg.seo?.title ?? null, seoDescription: pkg.seo?.description ?? null,
    categoryId: category.id, coverMediaId: pkg.coverMediaId ?? null,
    contentJson: document, contentHtml: artifacts.html, plainText: artifacts.plainText,
    readingTime: Math.max(1, Math.ceil(artifacts.plainText.split(/\s+/u).filter(Boolean).length / 200)),
    updatedAt: new Date(Math.max(Date.now(), (current?.updatedAt.getTime() ?? 0) + 1)),
  };

  let content;
  if (change) {
    const changed = await tx.content.updateMany({
      where: { id: change.id, agentId, status: "DRAFT", deletedAt: null, updatedAt: change.version },
      data,
    });
    if (!changed.count) throw new IntakeError(409, "Draft version has changed");
    content = await tx.content.findUniqueOrThrow({ where: { id: change.id } });
    await tx.seriesItem.deleteMany({ where: { contentId: change.id } });
    await tx.source.deleteMany({ where: { contentId: change.id } });
  } else {
    content = await tx.content.create({ data: { ...data, agentId, status: "DRAFT", visibility: "PRIVATE", contentType: "ARTICLE" } });
  }
  if (series && pkg.series) await tx.seriesItem.create({
    data: { seriesId: series.id, position: pkg.series.position, contentId: content.id },
  });
  if (pkg.sources.length) await tx.source.createMany({
    data: pkg.sources.map((source) => ({ ...source, accessedAt: source.accessedAt ? new Date(source.accessedAt) : null, contentId: content.id })),
  });
  const last = await tx.contentRevision.aggregate({ where: { contentId: content.id }, _max: { revisionNumber: true } });
  await tx.contentRevision.create({ data: {
    contentId: content.id, revisionNumber: (last._max.revisionNumber ?? 0) + 1, source: "AI",
    title: content.title, excerpt: content.excerpt, contentJson: document, contentHtml: artifacts.html,
    plainText: artifacts.plainText, reason: "External Agent draft",
  } });
  await tx.auditLog.create({ data: {
    action: change ? "AGENT_DRAFT_UPDATED" : "AGENT_DRAFT_CREATED", entityType: "Content", entityId: content.id,
    metadataJson: { agentId, schemaVersion: 1, result: "accepted" },
  } });
  return draftSummary(content);
}
