import "server-only";

import { prisma } from "@/lib/prisma";

const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;
const SELF_REFERRER_HOSTS = new Set(["cuttleplus.com", "www.cuttleplus.com", "localhost", "127.0.0.1"]);

export interface TopArticleView {
  path: string;
  slug: string;
  title: string;
  views: number;
}

export interface PageViewSummary {
  days: number;
  totalViews: number;
  articleViews: number;
  todayViews: number;
  topArticles: TopArticleView[];
  topPaths: { path: string; views: number }[];
  viewsByDay: { date: string; views: number }[];
  topReferrers: { referrer: string; views: number }[];
}

function normalizeHost(host?: string | null): string | null {
  if (!host) return null;
  return host.split(":")[0].trim().toLowerCase() || null;
}

function isSelfReferrer(hostname: string, requestHost?: string): boolean {
  const lower = hostname.toLowerCase();
  const cleanRef = lower.replace(/^www\./, "");
  if (SELF_REFERRER_HOSTS.has(lower) || SELF_REFERRER_HOSTS.has(cleanRef)) {
    return true;
  }
  if (lower.startsWith("cuttleplus-") && lower.endsWith(".vercel.app")) {
    return true;
  }
  const cleanReq = normalizeHost(requestHost)?.replace(/^www\./, "");
  return Boolean(cleanReq && cleanRef === cleanReq);
}

function formatBangkokDateKey(date: Date): string {
  return new Date(date.getTime() + BANGKOK_OFFSET_MS).toISOString().slice(0, 10);
}

function getBangkokTodayStartUtc(now: Date): Date {
  const bkkDate = formatBangkokDateKey(now);
  return new Date(`${bkkDate}T00:00:00+07:00`);
}

/**
 * Track a page view. Only tracks public paths, ignores admin/API routes.
 * Does not store IP addresses, user agents, or any PII.
 */
export async function trackPageView(path: string, referrer?: string, requestHost?: string): Promise<void> {
  const strippedPath = path.split("?")[0].split("#")[0].trim();
  const normalizedPath = strippedPath.replace(/\/$/, "") || "/";

  // Only track public-facing pages
  if (
    !normalizedPath.startsWith("/")
    || normalizedPath.startsWith("/admin")
    || normalizedPath.startsWith("/api")
    || normalizedPath.startsWith("/login")
    || normalizedPath.startsWith("/_next")
  ) {
    return;
  }

  // Extract external referrer hostname only (ignore self-referrals)
  const normalizedReferrer = referrer
    ? (() => {
        try {
          const url = new URL(referrer);
          const host = normalizeHost(url.hostname);
          if (!host || isSelfReferrer(host, requestHost)) return null;
          return host;
        } catch {
          return null;
        }
      })()
    : null;

  await prisma.pageView.create({
    data: {
      path: normalizedPath,
      referrer: normalizedReferrer,
      date: new Date(),
    },
  });
}

/**
 * Get analytics summary for the admin dashboard filtered by the selected number of days.
 */
export async function getPageViewSummary(days = 30): Promise<PageViewSummary> {
  const safeDays = Number.isFinite(days) ? Math.min(Math.max(Math.trunc(days), 1), 365) : 30;
  const now = new Date();
  const since = new Date(now.getTime() - safeDays * 24 * 60 * 60 * 1000);
  const todayStart = getBangkokTodayStartUtc(now);
  const excludedReferrers = Array.from(SELF_REFERRER_HOSTS);

  const [totalViews, articleViews, todayViews, topArticlesRaw, topPaths, viewsByDay, topReferrers] = await Promise.all([
    prisma.pageView.count({ where: { date: { gte: since } } }),
    prisma.pageView.count({ where: { date: { gte: since }, path: { startsWith: "/knowledge/" } } }),
    prisma.pageView.count({ where: { date: { gte: todayStart } } }),
    prisma.pageView.groupBy({
      by: ["path"],
      _count: { path: true },
      orderBy: { _count: { path: "desc" } },
      take: 20,
      where: { date: { gte: since }, path: { startsWith: "/knowledge/" } },
    }),
    prisma.pageView.groupBy({
      by: ["path"],
      _count: { path: true },
      orderBy: { _count: { path: "desc" } },
      take: 20,
      where: { date: { gte: since } },
    }),
    prisma.pageView.findMany({
      where: { date: { gte: since } },
      select: { date: true },
      orderBy: { date: "asc" },
    }),
    prisma.pageView.groupBy({
      by: ["referrer"],
      _count: { referrer: true },
      orderBy: { _count: { referrer: "desc" } },
      take: 30,
      where: {
        date: { gte: since },
        referrer: { not: null, notIn: excludedReferrers },
      },
    }),
  ]);

  // Resolve article titles for top /knowledge/[slug] paths
  const articleSlugs = topArticlesRaw
    .map((item) => item.path.replace(/^\/knowledge\//, "").trim())
    .filter((slug) => Boolean(slug) && !slug.includes("/"));

  const matchedContents = articleSlugs.length
    ? await prisma.content.findMany({
        where: { slug: { in: articleSlugs }, deletedAt: null },
        select: { slug: true, title: true },
      })
    : [];
  const titleBySlug = new Map(matchedContents.map((c) => [c.slug, c.title]));

  const topArticles: TopArticleView[] = topArticlesRaw
    .map((item) => {
      const slug = item.path.replace(/^\/knowledge\//, "").trim();
      return {
        path: item.path,
        slug,
        title: titleBySlug.get(slug) ?? slug,
        views: item._count.path,
      };
    })
    .filter((item) => Boolean(item.slug) && !item.slug.includes("/"));

  // Aggregate views by day in Asia/Bangkok timezone
  const dayMap = new Map<string, number>();
  for (const view of viewsByDay) {
    const day = formatBangkokDateKey(view.date);
    dayMap.set(day, (dayMap.get(day) ?? 0) + 1);
  }
  const dailyViews = Array.from(dayMap.entries())
    .map(([date, views]) => ({ date, views }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return {
    days: safeDays,
    totalViews,
    articleViews,
    todayViews,
    topArticles,
    topPaths: topPaths.map((p) => ({ path: p.path, views: p._count.path })),
    viewsByDay: dailyViews,
    topReferrers: topReferrers
      .filter((r) => r.referrer !== null && !isSelfReferrer(r.referrer))
      .slice(0, 10)
      .map((r) => ({ referrer: r.referrer!, views: r._count.referrer })),
  };
}

/**
 * Get page views for a specific content path.
 */
export async function getContentPageViews(slug: string, days = 30): Promise<number> {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  return prisma.pageView.count({
    where: {
      path: `/knowledge/${slug}`,
      date: { gte: since },
    },
  });
}