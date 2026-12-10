import "server-only";

import path from "node:path";
import { unzipSync } from "fflate";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { contentBlockSchema } from "@/core/content/blocks/schema";
import { buildContentArtifacts, createStoredDocument, readerBlocksToEditorBlocks } from "@/core/content/document";
import { safeContentUrl } from "@/core/content/safe-url";
import { createSlug } from "@/core/content/slug";
import { stageMediaObject, validateMediaBytes, MediaInputError } from "@/core/media/protected";
import { protectedMediaPath } from "@/core/media/urls";
import { prisma } from "@/lib/prisma";
import { IntakeError } from "./http";
import { convertNotionMarkdown, notionMarkdownTitle } from "./notion-markdown";

export const notionArchiveLimit = 20 * 1024 * 1024;
const maxExpanded = 60 * 1024 * 1024;
const pageIdPattern = /(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|[0-9a-f]{32})$/i;
const normalId = (id: string) => id.toLowerCase().replace(/-/g, "");

const mapSchema = z.array(z.strictObject({
  pageId: z.string().regex(/^(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i).transform(normalId),
  filePath: z.string().trim().min(1).max(500).optional(),
  existingSlug: z.string().trim().min(1).max(160).optional(),
  categorySlug: z.string().trim().min(1).max(160).optional(),
  title: z.string().trim().min(1).max(240).optional(),
})).min(1).max(10);

function cleanPath(value: string) {
  if (value.includes("\\") || value.startsWith("/") || value.split("/").includes("..") || value.includes("\0")) return;
  const name = path.posix.normalize(value.normalize("NFC")).replace(/^\.\//, "");
  if (name !== "." && !["__proto__", "constructor", "prototype"].includes(name)) return name;
}

function openArchive(data: Uint8Array) {
  let expanded = 0;
  let entries = 0;
  const names = new Set<string>();
  try {
    return new Map(Object.entries(unzipSync(data, { filter: (file) => {
      const name = cleanPath(file.name);
      if (!name || names.has(name)) throw new IntakeError(400, "ZIP contains an unsafe or duplicate path");
      names.add(name);
      entries += 1;
      expanded += file.originalSize;
      if (entries > 2000 || expanded > maxExpanded || file.originalSize > 12 * 1024 * 1024) throw new IntakeError(413, "ZIP expands past the import limit");
      return !name.endsWith("/");
    } })).map(([name, bytes]) => [cleanPath(name)!, bytes]));
  } catch (error) {
    if (error instanceof IntakeError) throw error;
    throw new IntakeError(400, "Unable to read the ZIP export");
  }
}

export type NotionImportResult = {
  pageId: string;
  title: string;
  finalSlug: string;
  id?: string;
  status: "planned" | "created" | "existing";
  matched: boolean;
  warnings: string[];
};

export async function importNotionArchive(input: { archive: Uint8Array; mapping: unknown; dryRun: boolean; ownerId: string }) {
  const mapping = mapSchema.safeParse(input.mapping);
  if (!mapping.success) throw new IntakeError(400, `Invalid import mapping at ${mapping.error.issues[0]?.path.join(".") || "root"}`);
  if (!input.archive.length || input.archive.length > notionArchiveLimit) throw new IntakeError(413, "ZIP must be 20 MB or smaller");
  const entries = mapping.data;
  if (new Set(entries.map((item) => item.pageId)).size !== entries.length) throw new IntakeError(400, "Page IDs must be distinct");
  const matches = entries.map((item) => item.existingSlug).filter(Boolean);
  if (new Set(matches).size !== matches.length) throw new IntakeError(400, "Each existing slug can be matched only once in a batch");
  const files = openArchive(input.archive);

  const cleanup: (() => Promise<void>)[] = [];
  async function process(tx: Prisma.TransactionClient) {
    const existing = await tx.content.findMany({
      select: {
        id: true, slug: true, title: true, categoryId: true, notionPageId: true, importTargetId: true,
        updatedAt: true, publishedAt: true, deletedAt: true,
      },
    });
    const bySlug = new Map(existing.map((item) => [item.slug, item]));
    const byId = new Map(existing.map((item) => [item.id, item]));
    const byPageId = new Map(existing.map((item) => [item.notionPageId, item]));
    const occupied = new Set(bySlug.keys());
    const knownLinks = new Map(existing.flatMap((item) => {
      if (!item.notionPageId || item.deletedAt) return [];
      const slug = item.importTargetId ? byId.get(item.importTargetId)?.slug : item.slug;
      return slug ? [[item.notionPageId, `/knowledge/${slug}`] as const] : [];
    }));
    const plans = [];
    for (const entry of entries) {
      const prior = byPageId.get(entry.pageId);
      const candidates = [...files.keys()].filter((file) => file.toLowerCase().endsWith(".md") &&
        normalId(pageIdPattern.exec(file.slice(0, -3))?.[0] ?? "") === entry.pageId);
      const name = entry.filePath ? cleanPath(entry.filePath) : candidates.length === 1 ? candidates[0] : undefined;
      const data = name ? files.get(name) : undefined;
      if (!prior && (!name?.toLowerCase().endsWith(".md") || !data || data.length > 500_000)) {
        throw new IntakeError(422, `Missing or oversized Markdown for page ${entry.pageId}. Set filePath when an ID cannot be matched uniquely.`);
      }
      const markdown = data ? new TextDecoder().decode(data) : "";
      const fallback = path.posix.basename(name ?? "Notion").replace(/\.md$/i, "").replace(pageIdPattern, "").trim();
      const title = (entry.title || notionMarkdownTitle(markdown, fallback) || "Notion").slice(0, 240);
      const base = (createSlug(title) || "notion").slice(0, 130);
      const target = entry.existingSlug ? bySlug.get(entry.existingSlug) : undefined;
      const category = entry.categorySlug ? await tx.category.findUnique({ where: { slug: entry.categorySlug } }) : undefined;
      if (entry.categorySlug && !category) throw new IntakeError(422, `Category ${entry.categorySlug} was not found`);
      if (entry.existingSlug && (!target || target.deletedAt || (target.notionPageId && target.notionPageId !== entry.pageId) || target.importTargetId ||
        existing.some((item) => item.importTargetId === target.id && item.notionPageId !== entry.pageId))) {
        throw new IntakeError(422, `Existing slug ${entry.existingSlug} cannot be matched`);
      }
      const storedSlug = prior?.slug ?? (target || occupied.has(base) ? `${base}-notion-${entry.pageId.slice(0, 8)}` : base);
      if (!prior && occupied.has(storedSlug)) throw new IntakeError(409, `Generated slug for ${entry.pageId} is already in use`);
      const finalSlug = (prior?.importTargetId && byId.get(prior.importTargetId)?.slug) || (prior && !prior.importTargetId ? prior.slug : target?.slug) || storedSlug;
      occupied.add(storedSlug);
      knownLinks.set(entry.pageId, `/knowledge/${finalSlug}`);
      plans.push({ entry, prior, name, markdown, title, target, storedSlug, finalSlug, categoryId: category?.id ?? target?.categoryId ?? null });
    }

    const uploaded = new Map<string, { url: string; media: { mimeType: string; name: string; size: number } }>();
    const results: NotionImportResult[] = [];
    for (const plan of plans) {
      const warnings = new Set<string>();
      const warn = (message: string) => { if (warnings.size < 50) warnings.add(message); };
      const { prior, entry, name, target } = plan;
      const result: NotionImportResult = {
        pageId: entry.pageId, title: prior?.title ?? plan.title, finalSlug: plan.finalSlug,
        status: prior ? "existing" : input.dryRun ? "planned" : "created",
        matched: !!(prior?.importTargetId || target), warnings: [],
      };
      if (prior) {
        result.id = prior.id;
        if (prior.deletedAt) warn("รายการเดิมถูกลบจากหน้าจัดการและยังสงวน Notion ID อยู่");
        result.warnings = Array.from(warnings);
        results.push(result);
        continue;
      }
      if (!plan.categoryId) warn("ต้องเลือกหมวดหมู่ก่อนส่งตรวจทาน");

      const blocks = await convertNotionMarkdown(plan.markdown, async (value, label, image) => {
        if (value.startsWith("#")) return { url: value };
        let decoded: string;
        try { decoded = decodeURIComponent(value); } catch {
          warn("พบ URL ที่ถอดรหัสไม่ได้");
          return;
        }
        const filePart = decoded.split(/[?#]/u)[0];
        const referenceId = pageIdPattern.exec(filePart.replace(/\.md$/i, "").replace(/\/$/, ""))?.[0];
        const notionUrl = /^https:\/\/(?:[a-z0-9-]+\.)*(?:notion\.site|notion\.so)(?:\/|$)/i.test(filePart)
          || /^https:\/\/app\.notion\.com(?:\/|$)/i.test(filePart);
        if (referenceId && (notionUrl || /\.md$/i.test(filePart))) {
          const linked = knownLinks.get(normalId(referenceId));
          if (linked) {
            if (decoded.includes("#")) warn("ลิงก์เข้าหาหัวข้อในหน้า Notion ถูกปรับให้เปิดที่หน้าบทความ");
            return { url: linked };
          }
          warn(`ยังไม่พบหน้าปลายทางของ “${label.slice(0, 80)}” ในชุดย้าย`);
          return notionUrl && safeContentUrl(value) ? { url: value } : undefined;
        }
        const external = safeContentUrl(value);
        if (external && /^https?:/i.test(external)) {
          if (image) warn(`ตรวจว่ารูปภายนอก “${label.slice(0, 80)}” เปิดได้จากเว็บสาธารณะ`);
          return { url: external };
        }
        const asset = cleanPath(path.posix.join(path.posix.dirname(name!), filePart));
        const bytes = asset ? files.get(asset) : undefined;
        if (!asset || !bytes) {
          warn(`ไม่พบลิงก์หรือไฟล์ “${(label || filePart).slice(0, 100)}” ใน Export`);
          return;
        }
        const cacheKey = `${asset}\0${image ? label : ""}`;
        const cached = uploaded.get(cacheKey);
        if (cached) return cached;
        const fileName = path.posix.basename(asset);
        try {
          if (image && !label) warn(`ใช้ชื่อไฟล์เป็น alt text สำหรับ “${fileName}” กรุณาตรวจแก้`);
          const file = validateMediaBytes(fileName, bytes, label || fileName);
          if (image && !file.mimeType.startsWith("image/")) throw new MediaInputError("Expected image file", 415);
          let url = "/api/media/preview";
          if (!input.dryRun) {
            const staged = await stageMediaObject(file);
            cleanup.push(staged.cleanup);
            const media = await tx.media.create({ data: { ...staged.metadata, visibility: "PRIVATE" } });
            url = protectedMediaPath(media.id);
          }
          const resolved = { url, media: { mimeType: file.mimeType, name: fileName, size: bytes.length } };
          uploaded.set(cacheKey, resolved);
          return resolved;
        } catch (error) {
          if (!(error instanceof MediaInputError)) throw error;
          warn(`ไม่รองรับไฟล์ “${fileName}” หรือไฟล์เกินขนาดที่กำหนด`);
        }
      }, warn);
      const verified = z.array(contentBlockSchema).max(2000).safeParse(blocks);
      if (!verified.success) throw new IntakeError(422, `Page ${entry.pageId} contains an oversized block or table`);
      const artifacts = buildContentArtifacts(verified.data);
      if (!artifacts.plainText.trim()) warn("ไม่พบเนื้อหาที่รองรับ กรุณาตรวจต้นฉบับ");
      if (!input.dryRun) {
        const doc = createStoredDocument(artifacts.blocks, readerBlocksToEditorBlocks(artifacts.blocks)) as unknown as Prisma.InputJsonValue;
        const cover = artifacts.blocks.find((block) => block.type === "image" && /^\/api\/media\/c[a-z0-9]+$/.test(block.src));
        const excerpt = artifacts.blocks.find((block) => block.type === "paragraph" || block.type === "rich-paragraph");
        const created = await tx.content.create({ data: {
          title: plan.title, slug: plan.storedSlug, categoryId: plan.categoryId,
          excerpt: excerpt?.type === "paragraph" ? excerpt.text.slice(0, 300) : excerpt?.spans.map((span) => span.text).join("").slice(0, 300),
          status: "DRAFT", visibility: "PRIVATE", contentType: "ARTICLE",
          notionPageId: entry.pageId, importTargetId: target?.id, importTargetUpdatedAt: target?.updatedAt,
          coverMediaId: cover?.type === "image" ? cover.src.split("/").at(-1) : undefined,
          contentJson: doc, contentHtml: artifacts.html, plainText: artifacts.plainText,
          readingTime: Math.max(1, Math.ceil(artifacts.plainText.split(/\s+/u).filter(Boolean).length / 200)),
        } });
        await tx.contentRevision.create({ data: {
          contentId: created.id, revisionNumber: 1, source: "SYSTEM", title: created.title, excerpt: created.excerpt,
          contentJson: doc, contentHtml: artifacts.html, plainText: artifacts.plainText, createdById: input.ownerId, reason: "Notion import",
        } });
        await tx.auditLog.create({ data: {
          userId: input.ownerId, action: "NOTION_DRAFT_IMPORTED", entityType: "Content", entityId: created.id,
          metadataJson: { notionPageId: entry.pageId, matchedSlug: target?.slug ?? null, warnings: Array.from(warnings) },
        } });
        result.id = created.id;
      }
      result.warnings = Array.from(warnings);
      results.push(result);
    }
    return results;
  }

  try {
    return input.dryRun ? await process(prisma) : await prisma.$transaction(process, { timeout: 60_000 });
  } catch (error) {
    await Promise.allSettled(cleanup.map((remove) => remove()));
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new IntakeError(409, "Import changed concurrently. Run the preview again.");
    throw error;
  }
}
