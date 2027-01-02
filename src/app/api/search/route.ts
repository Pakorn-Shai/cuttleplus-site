import { NextResponse } from "next/server";
import { z } from "zod";
import { contentRepository } from "@/core/content/repository";
import { semanticSearch } from "@/core/search/embeddings";
import { getOwnerSession } from "@/lib/auth";
import { consumeRateLimit, requestClientAddress } from "@/lib/rate-limit";

const searchSchema = z.object({
  q: z.string().trim().max(200).default(""),
  sort: z.enum(["published", "relevance", "updated", "title_asc", "title_desc"]).default("relevance"),
  type: z.string().trim().max(50).optional(),
  category: z.string().trim().max(100).optional(),
  tag: z.string().trim().max(100).optional(),
  semantic: z.enum(["true", "false"]).optional(),
});

export async function GET(request: Request) {
  const clientIp = requestClientAddress(request.headers);
  const rateLimit = await consumeRateLimit("public-search", clientIp, 60, 60);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many search requests" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  const url = new URL(request.url);
  const parsed = searchSchema.safeParse({
    q: url.searchParams.get("q") ?? "",
    sort: url.searchParams.get("sort") ?? "relevance",
    type: url.searchParams.get("type") ?? undefined,
    category: url.searchParams.get("category") ?? undefined,
    tag: url.searchParams.get("tag") ?? undefined,
    semantic: url.searchParams.get("semantic") ?? undefined,
  });
  if (!parsed.success) return NextResponse.json({ error: "Invalid search parameters" }, { status: 400 });
  const { q, semantic: useSemantic, ...options } = parsed.data;

  // Only permit semantic search (which may invoke paid embedding APIs) for authenticated owners
  // or with strict local fallback, preserving semantic rank order and filters.
  if (useSemantic === "true" && q) {
    try {
      const owner = await getOwnerSession();
      const semanticResults = await semanticSearch(q, 20, { allowExternalApi: Boolean(owner) });
      if (semanticResults.length > 0) {
        const rankMap = new Map(semanticResults.map((r, index) => [r.contentId, index]));
        const filtered = await contentRepository.searchPublic("", {
          type: options.type,
          category: options.category,
          tag: options.tag,
        });
        const matched = filtered
          .filter((c) => rankMap.has(c.id))
          .sort((a, b) => (rankMap.get(a.id) ?? 999) - (rankMap.get(b.id) ?? 999));

        if (matched.length > 0) {
          return NextResponse.json({
            query: q,
            count: matched.length,
            semantic: true,
            results: matched.map((content) => ({
              id: content.id,
              title: content.title,
              slug: content.slug,
              excerpt: content.excerpt,
              type: content.type,
              category: content.category,
              tags: content.tags,
              readingTime: content.readingTime,
              updatedAt: content.updatedAt,
            })),
          });
        }
      }
    } catch {
      // Fall back to regular search
    }
  }

  const results = await contentRepository.searchPublic(q, options);
  return NextResponse.json({
    query: q,
    count: results.length,
    results: results.map((content) => ({
      id: content.id,
      title: content.title,
      slug: content.slug,
      excerpt: content.excerpt,
      type: content.type,
      category: content.category,
      tags: content.tags,
      readingTime: content.readingTime,
      updatedAt: content.updatedAt,
      matchSnippet: content.matchSnippet,
    })),
  });
}
