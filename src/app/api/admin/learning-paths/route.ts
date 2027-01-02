import { NextRequest, NextResponse } from "next/server";
import { generateLearningSummary, suggestLearningPaths } from "@/core/ai/learning-paths";
import { getOwnerSession } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const session = await getOwnerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const useAi = request.nextUrl.searchParams.get("ai") === "1";
  if (useAi) {
    const limit = await consumeRateLimit("admin-learning-paths-ai", session.id, 10, 3600);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "เรียกวิเคราะห์ AI ถี่เกินไป กรุณารอสักครู่" },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } },
      );
    }
  }

  try {
    const [summary, paths] = await Promise.all([
      generateLearningSummary(1, { useAi }),
      suggestLearningPaths(),
    ]);

    return NextResponse.json({
      summary,
      paths,
    });
  } catch {
    return NextResponse.json({ error: "Failed to generate learning paths" }, { status: 500 });
  }
}