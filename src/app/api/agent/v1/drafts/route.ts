import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { authenticateAgentRequest } from "@/core/agent/auth";
import { agentDraftPackageSchema, submitAgentDraft } from "@/core/agent/draft-service";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const auth = await authenticateAgentRequest(request, "draft:write");
  if (!auth.ok) return auth.response;

  const url = new URL(request.url);
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 20) || 20, 1), 100);
  const statusParam = url.searchParams.get("status");
  const allowedStatuses = new Set(["DRAFT", "IN_REVIEW", "SCHEDULED", "PUBLISHED"]);

  const drafts = await prisma.content.findMany({
    where: {
      deletedAt: null,
      agentKeyId: auth.agentKey.id,
      ...(statusParam && allowedStatuses.has(statusParam) ? { status: statusParam as "DRAFT" | "IN_REVIEW" | "SCHEDULED" | "PUBLISHED" } : {}),
    },
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
      visibility: true,
      scheduledAt: true,
      publishedAt: true,
      updatedAt: true,
      agentRequestId: true,
    },
    orderBy: { updatedAt: "desc" },
    take: limit,
  });

  return NextResponse.json({ drafts });
}

export async function POST(request: Request) {
  const auth = await authenticateAgentRequest(request, "draft:write");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = agentDraftPackageSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid content package schema", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const result = await submitAgentDraft(parsed.data, auth.agentKey);
    revalidatePath("/admin");
    revalidatePath("/admin/content");
    revalidatePath("/admin/agent");
    return NextResponse.json(
      {
        id: result.draft.id,
        slug: result.draft.slug,
        status: result.draft.status,
        visibility: result.draft.visibility,
        idempotentReplay: result.idempotentReplay,
        previewPath: `/admin/content/${result.draft.id}/preview`,
      },
      { status: result.idempotentReplay ? 200 : 201 },
    );
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_SLUG") {
      return NextResponse.json({ error: "Valid title or slug is required" }, { status: 400 });
    }
    if (error instanceof Error && error.message === "SENSITIVE_LEARNING_BLOCK") {
      return NextResponse.json({ error: "Sensitive data detected in block content" }, { status: 400 });
    }
    console.error("Agent draft submission error", error);
    return NextResponse.json({ error: "Unable to create draft" }, { status: 500 });
  }
}
