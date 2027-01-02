import "server-only";

import { prisma } from "@/lib/prisma";
import { getTemplateVersion } from "./prompt-templates";
import { checkBudget, trackUsage } from "./budget";
import { estimateCost } from "./cost";
import { getProvider } from "./provider";
import { getTyphoonModel } from "./typhoon";
import { metadataResponseSchema } from "./openrouter";

export interface LearningPathSuggestion {
  summary: string;
  suggestedCategory: string | null;
  suggestedTags: string[];
  suggestedSeries: string | null;
  suggestedRelations: { title: string; reason: string }[];
  suggestedInternalLinks: { anchorText: string; targetDescription: string; reason: string }[];
  suggestedContentType: string | null;
  suggestedSlug: string | null;
  suggestedMetaDescription: string | null;
  suggestedAltTexts: { blockId: string; altText: string }[];
}

export interface LearningSummary {
  period: string;
  totalContent: number;
  categories: string[];
  topTags: string[];
  summary: string;
  suggestedNextTopics: string[];
  aiGenerated?: boolean;
}

/**
 * Generate a learning summary for content created/updated in a given period.
 * Defaults to a fast, zero-cost database summary; invokes the AI provider only
 * when `useAi` is explicitly requested so loading /admin never burns paid tokens.
 */
export async function generateLearningSummary(
  months = 1,
  options: { useAi?: boolean } = {},
): Promise<LearningSummary> {
  const since = new Date();
  since.setMonth(since.getMonth() - months);

  const contents = await prisma.content.findMany({
    where: { updatedAt: { gte: since }, deletedAt: null },
    select: {
      title: true,
      category: { select: { name: true } },
      tags: { include: { tag: { select: { name: true } } } },
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });

  if (contents.length === 0) {
    return {
      period: `Last ${months} month(s)`,
      totalContent: 0,
      categories: [],
      topTags: [],
      summary: "ยังไม่มีเนื้อหาที่สร้างหรืออัปเดตในช่วงเวลานี้",
      suggestedNextTopics: [],
      aiGenerated: false,
    };
  }

  const categoryCounts = new Map<string, number>();
  const tagCounts = new Map<string, number>();
  const titles: string[] = [];

  for (const content of contents) {
    titles.push(content.title);
    const catName = content.category?.name || "Uncategorized";
    categoryCounts.set(catName, (categoryCounts.get(catName) ?? 0) + 1);
    for (const { tag } of content.tags) {
      tagCounts.set(tag.name, (tagCounts.get(tag.name) ?? 0) + 1);
    }
  }

  const topCategories = [...categoryCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name]) => name);

  const topTags = [...tagCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name]) => name);

  const period = `${since.toISOString().slice(0, 10)} to ${new Date().toISOString().slice(0, 10)}`;
  let aiSummary = `คุณอัปเดตเนื้อหา ${contents.length} รายการใน ${topCategories.length} หมวดหมู่ หัวข้อหลัก: ${topTags.slice(0, 5).join(", ") || topCategories.join(", ")}.`;
  let suggestedNextTopics = topTags.slice(0, 5);
  let aiGenerated = false;

  if (options.useAi) {
    let jobId: string | null = null;
    try {
      await checkBudget();
      const provider = getProvider("typhoon");
      const model = getTyphoonModel();

      const job = await prisma.aIJob.create({
        data: {
          jobType: "LEARNING_SUMMARY",
          provider: "typhoon",
          model,
          promptVersion: getTemplateVersion("taxonomy"),
          inputHash: `learning-summary-${since.toISOString().slice(0, 10)}-${contents.length}`,
          status: "RUNNING",
        },
      });
      jobId = job.id;

      const result = await provider.requestMetadataSuggestion({
        title: `Learning Summary: ${period}`,
        excerpt: `Content created/updated: ${titles.slice(0, 30).join(", ")}`,
        blocks: [],
        availableCategories: topCategories,
        existingTags: topTags,
        maxTokens: 1024,
        systemPrompt: [
          "You are a learning coach analyzing a knowledge base.",
          "Summarize what topics the owner has been learning about recently in Thai.",
          "Suggest 3-5 next topics they might want to explore based on patterns.",
          "Return only the required structured JSON result.",
        ].join(" "),
        responseSchema: metadataResponseSchema,
      });

      aiSummary = result.suggestion.summary;
      suggestedNextTopics = result.suggestion.suggestedTags.slice(0, 5);
      aiGenerated = true;

      const cost = estimateCost(result.inputTokens ?? 0, result.outputTokens ?? 0);
      await prisma.aIJob.update({
        where: { id: job.id },
        data: {
          status: "COMPLETED",
          model: result.model,
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
          estimatedCost: cost,
          completedAt: new Date(),
        },
      });
      await trackUsage(cost).catch(() => {});
    } catch (error) {
      if (jobId) {
        await prisma.aIJob
          .update({
            where: { id: jobId },
            data: {
              status: "FAILED",
              errorMessage: error instanceof Error ? error.message.slice(0, 500) : "AI summary failed",
              completedAt: new Date(),
            },
          })
          .catch(() => {});
      }
    }
  }

  return {
    period,
    totalContent: contents.length,
    categories: topCategories,
    topTags,
    summary: aiSummary,
    suggestedNextTopics,
    aiGenerated,
  };
}

/**
 * Suggest learning paths based on content relations and taxonomy.
 */
export async function suggestLearningPaths(): Promise<{
  existingSeries: { name: string; slug: string; progress: number; totalItems: number }[];
  suggestedPaths: { title: string; description: string; topics: string[] }[];
}> {
  const series = await prisma.series.findMany({
    where: { visibility: { in: ["PUBLIC", "UNLISTED"] } },
    include: { _count: { select: { items: true } } },
    orderBy: { updatedAt: "desc" },
    take: 20,
  });

  const existingSeries = series.map((s) => ({
    name: s.name,
    slug: s.slug,
    progress: 0,
    totalItems: s._count.items,
  }));

  const relations = await prisma.contentRelation.findMany({
    where: { relationType: { in: ["PREREQUISITE", "FOLLOW_UP"] } },
    include: {
      sourceContent: { select: { title: true, slug: true, category: { select: { name: true } } } },
      targetContent: { select: { title: true, slug: true, category: { select: { name: true } } } },
    },
    take: 50,
  });

  const pathMap = new Map<string, { title: string; description: string; topics: Set<string> }>();

  for (const rel of relations) {
    const catName = rel.sourceContent.category?.name || "General";
    if (!pathMap.has(catName)) {
      pathMap.set(catName, {
        title: `Learning Path: ${catName}`,
        description: `Suggested learning sequence for ${catName}`,
        topics: new Set(),
      });
    }
    const path = pathMap.get(catName)!;
    path.topics.add(rel.sourceContent.title);
    path.topics.add(rel.targetContent.title);
  }

  const suggestedPaths = [...pathMap.values()].map((p) => ({
    ...p,
    topics: [...p.topics].slice(0, 10),
  }));

  return { existingSeries, suggestedPaths };
}