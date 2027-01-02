import "server-only";

import { prisma } from "@/lib/prisma";
import { isSafeUrl } from "@/lib/safe-url";

export interface BrokenLink {
  contentId: string;
  contentTitle: string;
  contentSlug: string;
  url: string;
  reason: string;
}

const INTERNAL_KB_LINK_REGEX = /\/knowledge\/([^\s)"'<>#?]+)/g;

/**
 * Scans all published content for potentially broken or unsafe links:
 * - Sources with empty or invalid/unsafe URLs
 * - Image, embed, bookmark, and attachment blocks with empty/invalid URLs
 * - Internal `/knowledge/<slug>` links pointing to non-existent content slugs
 */
export async function findBrokenLinks(): Promise<BrokenLink[]> {
  const broken: BrokenLink[] = [];
  const [contents, redirects] = await Promise.all([
    prisma.content.findMany({
      where: { status: "PUBLISHED", deletedAt: null },
      select: { id: true, title: true, slug: true, contentJson: true, plainText: true },
    }),
    prisma.slugRedirect.findMany({ select: { sourcePath: true } }),
  ]);

  const validSlugs = new Set(contents.map((c) => c.slug));
  const redirectPaths = new Set(redirects.map((r) => r.sourcePath));

  for (const content of contents) {
    const json = content.contentJson as { readerBlocks?: Array<Record<string, unknown>> } | null;
    const blocks = json?.readerBlocks ?? [];

    for (const block of blocks) {
      if (block.type === "image") {
        const src = block.src as string | undefined;
        if (!src || src.trim() === "") {
          broken.push({ contentId: content.id, contentTitle: content.title, contentSlug: content.slug, url: "(empty image src)", reason: "Image block has empty src" });
        } else if (!isSafeUrl(src, { allowRelative: true })) {
          broken.push({ contentId: content.id, contentTitle: content.title, contentSlug: content.slug, url: src, reason: "Image src is not a valid URL" });
        }
      }

      if (block.type === "embed" || block.type === "bookmark") {
        const url = block.url as string | undefined;
        if (!url || url.trim() === "") {
          broken.push({ contentId: content.id, contentTitle: content.title, contentSlug: content.slug, url: `(empty ${block.type} URL)`, reason: `${block.type} block has empty URL` });
        } else if (!isSafeUrl(url, { allowRelative: false })) {
          broken.push({ contentId: content.id, contentTitle: content.title, contentSlug: content.slug, url, reason: `${block.type} URL is not a valid HTTP(S) URL` });
        }
      }

      if (block.type === "attachment") {
        const url = block.url as string | undefined;
        if (!url || url.trim() === "") {
          broken.push({ contentId: content.id, contentTitle: content.title, contentSlug: content.slug, url: "(empty attachment URL)", reason: "Attachment block has empty URL" });
        } else if (!isSafeUrl(url, { allowRelative: true })) {
          broken.push({ contentId: content.id, contentTitle: content.title, contentSlug: content.slug, url, reason: "Attachment URL is not a valid URL" });
        }
      }
    }

    // Check internal /knowledge/<slug> references inside plainText
    for (const match of content.plainText.matchAll(INTERNAL_KB_LINK_REGEX)) {
      const rawSlug = match[1];
      let decodedSlug = rawSlug;
      try {
        decodedSlug = decodeURIComponent(rawSlug);
      } catch {
        // Keep rawSlug
      }
      const path = `/knowledge/${decodedSlug}`;
      if (!validSlugs.has(decodedSlug) && !validSlugs.has(rawSlug) && !redirectPaths.has(path)) {
        broken.push({
          contentId: content.id,
          contentTitle: content.title,
          contentSlug: content.slug,
          url: path,
          reason: "Internal knowledge link target not found",
        });
      }
    }
  }

  const sources = await prisma.source.findMany({
    where: { content: { status: "PUBLISHED", deletedAt: null } },
    include: { content: { select: { id: true, title: true, slug: true } } },
  });

  for (const source of sources) {
    if (!source.url || source.url.trim() === "") {
      broken.push({ contentId: source.content.id, contentTitle: source.content.title, contentSlug: source.content.slug, url: "(empty source URL)", reason: "Source has empty URL" });
    } else if (!isSafeUrl(source.url, { allowRelative: false })) {
      broken.push({ contentId: source.content.id, contentTitle: source.content.title, contentSlug: source.content.slug, url: source.url, reason: "Source URL is not a valid HTTP(S) URL" });
    }
  }

  return broken;
}