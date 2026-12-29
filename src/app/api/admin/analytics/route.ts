import { NextRequest, NextResponse } from "next/server";
import { getPageViewSummary } from "@/core/analytics/service";
import { getOwnerSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  const session = await getOwnerSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const rawDays = Number(request.nextUrl.searchParams.get("days") || 30);
    const days = Number.isFinite(rawDays) ? Math.min(Math.max(Math.trunc(rawDays), 1), 365) : 30;
    const summary = await getPageViewSummary(days);
    return NextResponse.json(summary);
  } catch {
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 });
  }
}