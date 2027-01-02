import "server-only";

import { prisma } from "@/lib/prisma";

const EXTERNAL_EMBEDDING_MODEL = "text-embedding-3-small";
const FALLBACK_EMBEDDING_MODEL = "local-hash-256";

export interface EmbeddingResult {
  vector: number[];
  model: string;
}

/**
 * Generate an embedding vector for text.
 * Uses Typhoon's embedding-compatible endpoint when explicitly permitted and configured,
 * otherwise falls back to a deterministic local TF-style hash vector.
 */
export async function generateEmbeddingWithModel(
  text: string,
  options: { allowExternalApi?: boolean } = { allowExternalApi: true },
): Promise<EmbeddingResult> {
  const apiKey = options.allowExternalApi ? process.env.TYPHOON_API_KEY : undefined;
  if (!apiKey) {
    return { vector: simpleEmbedding(text), model: FALLBACK_EMBEDDING_MODEL };
  }

  try {
    const baseUrl = (process.env.TYPHOON_BASE_URL || "https://api.opentyphoon.ai/v1").replace(/\/$/, "");
    const response = await fetch(`${baseUrl}/embeddings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: EXTERNAL_EMBEDDING_MODEL,
        input: text.slice(0, 8000),
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      return { vector: simpleEmbedding(text), model: FALLBACK_EMBEDDING_MODEL };
    }

    const payload = (await response.json()) as { data?: { embedding: number[] }[] };
    const vector = payload.data?.[0]?.embedding;
    if (Array.isArray(vector) && vector.length > 0) {
      return { vector, model: EXTERNAL_EMBEDDING_MODEL };
    }
    return { vector: simpleEmbedding(text), model: FALLBACK_EMBEDDING_MODEL };
  } catch {
    return { vector: simpleEmbedding(text), model: FALLBACK_EMBEDDING_MODEL };
  }
}

export async function generateEmbedding(
  text: string,
  options: { allowExternalApi?: boolean } = { allowExternalApi: true },
): Promise<number[]> {
  const { vector } = await generateEmbeddingWithModel(text, options);
  return vector;
}

/**
 * Deterministic bag-of-words / character bigram hash vector for fast local fallback.
 * Handles both English word tokens and Thai/CJK scripts cleanly.
 */
function simpleEmbedding(text: string): number[] {
  const normalized = text.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const words = normalized.split(" ").filter(Boolean);

  const vector = new Array<number>(256).fill(0);
  for (const word of words) {
    const hash = simpleHash(word) % 256;
    vector[hash] += 1;
    // Also add 3-char overlapping n-grams so Thai/CJK compounds match substrings
    if (word.length >= 4) {
      for (let i = 0; i <= Math.min(word.length - 3, 24); i += 1) {
        const gram = word.slice(i, i + 3);
        vector[simpleHash(gram) % 256] += 0.5;
      }
    }
  }

  const magnitude = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0));
  if (magnitude > 0) {
    for (let i = 0; i < vector.length; i += 1) {
      vector[i] /= magnitude;
    }
  }

  return vector;
}

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Compute cosine similarity between two vectors.
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < maxLen; i += 1) {
    const va = a[i] ?? 0;
    const vb = b[i] ?? 0;
    dotProduct += va * vb;
    normA += va * va;
    normB += vb * vb;
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Create or update embedding for a content item using its rendered plainText.
 */
export async function embedContent(contentId: string): Promise<void> {
  const content = await prisma.content.findUnique({
    where: { id: contentId },
    select: { id: true, title: true, excerpt: true, plainText: true, deletedAt: true },
  });
  if (!content || content.deletedAt) return;

  const text = `${content.title}\n${content.excerpt ?? ""}\n${content.plainText}`.trim();
  const { vector, model } = await generateEmbeddingWithModel(text, { allowExternalApi: true });

  await prisma.contentEmbedding.upsert({
    where: { contentId },
    update: { embedding: vector, model },
    create: { contentId, embedding: vector, model },
  });
}

/**
 * Search content by semantic similarity.
 * Falls back to on-the-fly local similarity over published content when embeddings have not yet been generated.
 */
export async function semanticSearch(
  query: string,
  limit = 20,
  options: { allowExternalApi?: boolean } = { allowExternalApi: false },
): Promise<{ contentId: string; score: number }[]> {
  const published = await prisma.content.findMany({
    where: { status: "PUBLISHED", visibility: "PUBLIC", deletedAt: null },
    select: { id: true, title: true, excerpt: true, plainText: true },
    orderBy: { updatedAt: "desc" },
    take: 300,
  });
  if (published.length === 0) return [];

  const publishedIds = published.map((c) => c.id);
  const storedEmbeddings = await prisma.contentEmbedding.findMany({
    where: { contentId: { in: publishedIds } },
    select: { contentId: true, embedding: true, model: true },
  });

  if (storedEmbeddings.length > 0) {
    const hasExternal = storedEmbeddings.some((e) => e.model === EXTERNAL_EMBEDDING_MODEL);
    const { vector: queryEmbedding } = await generateEmbeddingWithModel(query, {
      allowExternalApi: Boolean(options.allowExternalApi && hasExternal),
    });

    const scored = storedEmbeddings
      .map((e) => {
        const stored = Array.isArray(e.embedding) ? (e.embedding as number[]) : [];
        return { contentId: e.contentId, score: cosineSimilarity(queryEmbedding, stored) };
      })
      .filter((r) => r.score > 0.1)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    if (scored.length > 0) return scored;
  }

  // Fallback: compute local hash similarity directly against published content so assistant/search always works
  const localQuery = simpleEmbedding(query);
  return published
    .map((c) => {
      const docVec = simpleEmbedding(`${c.title} ${c.excerpt ?? ""} ${c.plainText.slice(0, 1500)}`);
      return { contentId: c.id, score: cosineSimilarity(localQuery, docVec) };
    })
    .filter((r) => r.score > 0.08)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}