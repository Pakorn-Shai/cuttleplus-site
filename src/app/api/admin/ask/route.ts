import { NextRequest, NextResponse } from "next/server";
import { askAssistant } from "@/core/ai/assistant";
import { getOwnerSession } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";
import { hasTrustedOrigin } from "@/lib/request-security";

const MAX_QUESTION_LENGTH = 1000;

export async function POST(request: NextRequest) {
  if (!hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const session = await getOwnerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const rateLimit = await consumeRateLimit("admin-ask", session.id, 20, 60);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "ส่งคำถามถี่เกินไป กรุณารอสักครู่" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  try {
    const body = (await request.json()) as { question?: string };
    const question = typeof body.question === "string" ? body.question.trim() : "";
    if (question.length < 3 || question.length > MAX_QUESTION_LENGTH) {
      return NextResponse.json(
        { error: `Question must be between 3 and ${MAX_QUESTION_LENGTH} characters` },
        { status: 400 },
      );
    }

    const result = await askAssistant(question);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    if (message === "AI_BUDGET_EXCEEDED") {
      return NextResponse.json({ error: "AI budget exceeded for this month" }, { status: 429 });
    }
    return NextResponse.json({ error: "Failed to process question" }, { status: 500 });
  }
}