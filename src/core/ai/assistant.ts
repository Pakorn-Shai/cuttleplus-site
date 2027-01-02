import "server-only";

import { prisma } from "@/lib/prisma";
import { semanticSearch } from "@/core/search/embeddings";
import { checkBudget, trackUsage } from "./budget";
import { estimateCost } from "./cost";

export interface AssistantAnswer {
  answer: string;
  sources: { title: string; slug: string; excerpt: string; relevance: string }[];
  model: string;
}

/**
 * Natural-language knowledge assistant.
 * Uses semantic search to find relevant content, then asks the AI to
 * synthesize an answer with citations from the knowledge base.
 */
export async function askAssistant(question: string): Promise<AssistantAnswer> {
  await checkBudget();

  // Step 1: Find relevant content via semantic search (with local fallback when embeddings table is empty)
  const relevant = await semanticSearch(question, 5, { allowExternalApi: true });

  if (relevant.length === 0) {
    return {
      answer: "ไม่พบเนื้อหาที่เกี่ยวข้องในคลังความรู้ ลองถามด้วยคำอื่นหรือเพิ่มเนื้อหาในหัวข้อนี้ก่อน",
      sources: [],
      model: "none",
    };
  }

  // Step 2: Load the matched content preserving relevance order
  const contents = await prisma.content.findMany({
    where: { id: { in: relevant.map((r) => r.contentId) } },
    select: {
      id: true,
      title: true,
      slug: true,
      excerpt: true,
      plainText: true,
      category: { select: { name: true } },
    },
  });

  const scoreMap = new Map(relevant.map((r) => [r.contentId, r.score]));
  const orderedContents = [...contents].sort((a, b) => (scoreMap.get(b.id) ?? 0) - (scoreMap.get(a.id) ?? 0));

  const context = orderedContents
    .map((c) => `## ${c.title}\nCategory: ${c.category?.name ?? "Uncategorized"}\n\n${c.plainText.slice(0, 2000)}`)
    .join("\n\n---\n\n");

  const sources = orderedContents.map((c) => ({
    title: c.title,
    slug: c.slug,
    excerpt: c.excerpt ?? "",
    relevance: (scoreMap.get(c.id) ?? 0).toFixed(2),
  }));

  const apiKey = process.env.TYPHOON_API_KEY;
  if (!apiKey) {
    return fallbackAnswer(question, sources);
  }

  try {
    const model = process.env.TYPHOON_MODEL || "typhoon-v2.5-30b-a3b-instruct";
    const baseUrl = (process.env.TYPHOON_BASE_URL || "https://api.opentyphoon.ai/v1").replace(/\/$/, "");

    const systemPrompt = [
      "You are a helpful knowledge assistant. Answer the user's question based ONLY on the provided context from their personal knowledge base.",
      "If the context doesn't contain enough information, say so honestly.",
      "Always cite which articles you used to form your answer.",
      "Keep answers concise and in the same language as the question.",
      "Format: Provide a clear answer, then list sources at the end.",
    ].join(" ");

    const userMessage = `Context from knowledge base:\n\n${context}\n\nQuestion: ${question}\n\nPlease answer based on the context above. Include source citations.`;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        max_tokens: 1024,
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      return fallbackAnswer(question, sources);
    }

    const payload = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
      model?: string;
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };

    const cost = estimateCost(payload.usage?.prompt_tokens ?? 0, payload.usage?.completion_tokens ?? 0);
    if (cost > 0) await trackUsage(cost).catch(() => {});

    const answer = payload.choices?.[0]?.message?.content || fallbackAnswer(question, sources).answer;

    return {
      answer,
      sources,
      model: payload.model ?? model,
    };
  } catch {
    return fallbackAnswer(question, sources);
  }
}

function fallbackAnswer(
  question: string,
  sources: { title: string; slug: string; excerpt: string; relevance: string }[],
): AssistantAnswer {
  const titles = sources.map((c) => `- [${c.title}](/knowledge/${c.slug})`).join("\n");
  return {
    answer: `จากคลังความรู้ของคุณ มีบทความที่อาจเกี่ยวข้องกับคำถาม "${question}":\n\n${titles}\n\nลองเปิดอ่านบทความเหล่านี้เพื่อหาคำตอบ`,
    sources,
    model: "fallback",
  };
}