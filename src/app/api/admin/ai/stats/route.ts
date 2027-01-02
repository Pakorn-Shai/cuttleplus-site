import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOwnerSession } from "@/lib/auth";
import { getSiteSettings } from "@/core/site/settings";

export async function GET() {
  const session = await getOwnerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [totals, byStatus, byModel, recentFailures, dailyRows, settings] = await Promise.all([
    prisma.aIJob.aggregate({
      _count: { id: true },
      _sum: { inputTokens: true, outputTokens: true, estimatedCost: true },
    }),
    prisma.aIJob.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
    prisma.aIJob.groupBy({
      by: ["model"],
      _count: { id: true },
      _sum: { inputTokens: true, outputTokens: true, estimatedCost: true },
      orderBy: { _count: { id: "desc" } },
    }),
    prisma.aIJob.findMany({
      where: { status: "FAILED" },
      select: { id: true, model: true, jobType: true, errorMessage: true, createdAt: true, content: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
    prisma.$queryRaw<Array<{ day: string; jobs: bigint; inputTokens: bigint; outputTokens: bigint; cost: number }>>`
      SELECT
        TO_CHAR("createdAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day,
        COUNT(*)::bigint AS jobs,
        COALESCE(SUM("inputTokens"), 0)::bigint AS "inputTokens",
        COALESCE(SUM("outputTokens"), 0)::bigint AS "outputTokens",
        COALESCE(SUM("estimatedCost"), 0)::double precision AS cost
      FROM "AIJob"
      WHERE "createdAt" >= NOW() - INTERVAL '90 days'
      GROUP BY 1
      ORDER BY 1 ASC
    `,
    getSiteSettings(),
  ]);

  const statusMap = Object.fromEntries(byStatus.map((s) => [s.status, s._count.id]));
  const totalJobs = totals._count.id;
  const completedJobs = statusMap.COMPLETED ?? 0;
  const failedJobs = statusMap.FAILED ?? 0;
  const successRate = totalJobs > 0 ? ((completedJobs / totalJobs) * 100).toFixed(1) : "0.0";

  const daily = dailyRows.map((row) => ({
    date: row.day,
    jobs: Number(row.jobs),
    inputTokens: Number(row.inputTokens),
    outputTokens: Number(row.outputTokens),
    cost: Number(row.cost),
  }));

  const monthlyBudget = settings.aiMonthlyBudgetUsd;
  const usageThisMonth = settings.aiUsageThisMonthUsd;
  const budgetPercent = monthlyBudget > 0 ? Math.min(100, Math.round((usageThisMonth / monthlyBudget) * 100)) : 0;
  const budgetWarning = monthlyBudget > 0 && usageThisMonth >= monthlyBudget * 0.8;

  return NextResponse.json({
    totals: {
      jobs: totalJobs,
      inputTokens: totals._sum.inputTokens ?? 0,
      outputTokens: totals._sum.outputTokens ?? 0,
      estimatedCost: Number(totals._sum.estimatedCost ?? 0),
    },
    successRate: `${successRate}%`,
    completedJobs,
    failedJobs,
    queuedJobs: statusMap.QUEUED ?? 0,
    runningJobs: statusMap.RUNNING ?? 0,
    cancelledJobs: statusMap.CANCELLED ?? 0,
    byModel: byModel.map((m) => ({
      model: m.model,
      jobs: m._count.id,
      inputTokens: m._sum.inputTokens ?? 0,
      outputTokens: m._sum.outputTokens ?? 0,
      estimatedCost: Number(m._sum.estimatedCost ?? 0),
    })),
    recentFailures: recentFailures.map((f) => ({
      id: f.id,
      model: f.model,
      jobType: f.jobType,
      errorMessage: f.errorMessage,
      createdAt: f.createdAt.toISOString(),
      contentTitle: f.content?.title ?? null,
    })),
    daily,
    budget: {
      monthlyLimit: monthlyBudget,
      usageThisMonth,
      percent: budgetPercent,
      warning: budgetWarning,
    },
  });
}