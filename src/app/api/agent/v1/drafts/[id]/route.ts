import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { authenticateAgentRequest } from "@/core/agent/auth";
import { agentDraftPackageSchema, submitAgentDraft } from "@/core/agent/draft-service";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const auth = await authenticateAgentRequest(request, "draft:write");
  if (!auth.ok) return auth.response;

  const { id } = await params;
  const draft = await prisma.content.findFirst({
    where: { id, deletedAt: null, agentKeyId: auth.agentKey.id },
    select: {
      id: true,
      title: true,
      subtitle: true,
      slug: true,
      excerpt: true,
      status: true,
      visibility: true,
      seoTitle: true,
      seoDescription: true,
      scheduledAt: true,
      publishedAt: true,
      updatedAt: true,
      agentRequestId: true,
    },
  });

  if (!draft) return NextResponse.json({ error: "Draft not found" }, { status: 404 });
  return NextResponse.json({ draft, previewPath: `/admin/content/${draft.id}/preview` });
}

export async function PATCH(request: Request, { params }: Params) {
  const auth = await authenticateAgentRequest(request, "draft:write");
  if (!auth.ok) return auth.response;

  const { id } = await params;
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
    const result = await submitAgentDraft(parsed.data, auth.agentKey, id);
    revalidatePath("/admin");
    revalidatePath("/admin/content");
    revalidatePath("/admin/agent");
    return NextResponse.json({
      id: result.draft.id,
      slug: result.draft.slug,
      status: result.draft.status,
      visibility: result.draft.visibility,
      previewPath: `/admin/content/${result.draft.id}/preview`,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "DRAFT_NOT_FOUND") {
      return NextResponse.json({ error: "Draft not found" }, { status: 404 });
    }
    if (error instanceof Error && error.message === "CANNOT_MODIFY_LIVE_CONTENT") {
      return NextResponse.json(
        { error: "Published or archived content cannot be modified directly by an Agent. Create a new draft instead." },
        { status: 409 },
      );
    }
    if (error instanceof Error && error.message === "SENSITIVE_LEARNING_BLOCK") {
      return NextResponse.json({ error: "Sensitive data detected in block content" }, { status: 400 });
    }
    console.error("Agent draft update error", error);
    return NextResponse.json({ error: "Unable to update draft" }, { status: 500 });
  }
}
