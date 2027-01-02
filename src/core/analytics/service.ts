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

export interface TopPathView {
  path: string;
  label: string;
  views: number;
}

export interface PageViewSummary {
  days: number;
  totalViews: number;
  articleViews: number;
  todayViews: number;
  topArticles: TopArticleView[];
  topPaths: TopPathView[];
  viewsByDay: { date: string; views: number }[];
  topReferrers: { referrer: string; views: number }[];
}

const STATIC_PAGE_LABELS: Record<string, string> = {
  "/": "Home (หน้าแรก)",
  "/knowledge": "Knowledge Hub (คลังความรู้)",
  "/learning": "Learning Hub",
  "/series": "Series ทั้งหมด",
  "/categories": "หมวดหมู่ทั้งหมด",
  "/tags": "แท็กทั้งหมด",
  "/collections": "Collections",
  "/tools": "Web Tools",
  "/tools/typing": "Web Tools · Typing Lab",
  "/tools/randomizer": "Web Tools · Randomizer",
  "/tools/quiz-games": "Web Tools · Quiz Games",
  "/portfolio": "Portfolio",
  "/projects": "Projects",
  "/resume": "Resume",
  "/about": "About (เกี่ยวกับฉัน)",
  "/contact": "Contact (ติดต่อ)",
  "/search": "Search (ค้นหา)",
  "/archive": "Archive",
};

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

  const [
    totalViews,
    todayViews,
    topArticlesRaw,
    topPathsRaw,
    viewsByDay,
    topReferrers,
    publishedContents,
    categories,
    seriesList,
    tags,
    subjects,
    projects,
  ] = await Promise.all([
    prisma.pageView.count({ where: { date: { gte: since } } }),
    prisma.pageView.count({ where: { date: { gte: todayStart } } }),
    prisma.pageView.groupBy({
      by: ["path"],
      _count: { path: true },
      orderBy: { _count: { path: "desc" } },
      where: { date: { gte: since }, path: { startsWith: "/knowledge/" } },
    }),
    prisma.pageView.groupBy({
      by: ["path"],
      _count: { path: true },
      orderBy: { _count: { path: "desc" } },
      take: 60,
      where: { date: { gte: since } },
    }),
    prisma.$queryRaw<{ day: string; views: bigint }[]>`
      SELECT TO_CHAR("date" AT TIME ZONE 'Asia/Bangkok', 'YYYY-MM-DD') AS day, COUNT(*)::bigint AS views
      FROM "PageView"
      WHERE "date" >= ${since}
      GROUP BY day
      ORDER BY day ASC
    `,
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
    prisma.content.findMany({
      where: { status: "PUBLISHED", visibility: "PUBLIC", deletedAt: null },
      select: { slug: true, title: true },
    }),
    prisma.category.findMany({ select: { slug: true, name: true } }),
    prisma.series.findMany({ where: { visibility: "PUBLIC" }, select: { slug: true, name: true } }),
    prisma.tag.findMany({ select: { slug: true, name: true } }),
    prisma.learningSubject.findMany({ where: { visibility: "PUBLIC" }, select: { slug: true, name: true } }).catch(() => []),
    prisma.portfolioProject.findMany({ where: { visibility: "PUBLIC" }, select: { slug: true, title: true } }).catch(() => []),
  ]);

  const titleBySlug = new Map(publishedContents.map((c) => [c.slug, c.title]));
  const categoryBySlug = new Map(categories.map((c) => [c.slug, c.name]));
  const seriesBySlug = new Map(seriesList.map((s) => [s.slug, s.name]));
  const tagBySlug = new Map(tags.map((t) => [t.slug, t.name]));
  const subjectBySlug = new Map(subjects.map((s) => [s.slug, s.name]));
  const projectBySlug = new Map(projects.map((p) => [p.slug, p.title]));

  function decodeSlug(raw: string): string {
    try {
      return decodeURIComponent(raw).trim();
    } catch {
      return raw.trim();
    }
  }

  // Merge percent-encoded vs decoded Thai slugs so articles never appear duplicated
  const articleMap = new Map<string, TopArticleView>();
  let articleViews = 0;
  for (const item of topArticlesRaw) {
    const slug = decodeSlug(item.path.replace(/^\/knowledge\//, ""));
    const title = titleBySlug.get(slug);
    if (!title) continue;
    articleViews += item._count.path;
    const existing = articleMap.get(slug);
    if (existing) {
      existing.views += item._count.path;
    } else {
      articleMap.set(slug, {
        path: `/knowledge/${slug}`,
        slug,
        title,
        views: item._count.path,
      });
    }
  }
  const topArticles = [...articleMap.values()].sort((a, b) => b.views - a.views);

  function resolvePathLabel(path: string): string | null {
    if (STATIC_PAGE_LABELS[path]) return STATIC_PAGE_LABELS[path];

    if (path.startsWith("/knowledge/")) {
      const slug = decodeSlug(path.slice("/knowledge/".length));
      const title = titleBySlug.get(slug);
      return title ?? null; // Hide deleted or unpublished articles
    }
    if (path.startsWith("/categories/")) {
      const slug = decodeSlug(path.slice("/categories/".length));
      const name = categoryBySlug.get(slug);
      return name ? `หมวดหมู่ · ${name}` : null;
    }
    if (path.startsWith("/series/")) {
      const slug = decodeSlug(path.slice("/series/".length));
      const name = seriesBySlug.get(slug);
      return name ? `Series · ${name}` : null;
    }
    if (path.startsWith("/tags/")) {
      const slug = decodeSlug(path.slice("/tags/".length));
      if (slug === "private") return null;
      const name = tagBySlug.get(slug);
      return name ? `แท็ก · #${name}` : null;
    }
    if (path.startsWith("/learning/")) {
      const parts = path.slice("/learning/".length).split("/").map(decodeSlug);
      const subjectName = subjectBySlug.get(parts[0]);
      if (!subjectName) return null;
      return parts.length > 1 ? `Learning · ${subjectName} (${parts[1]})` : `Learning · ${subjectName}`;
    }
    if (path.startsWith("/portfolio/projects/")) {
      const slug = decodeSlug(path.slice("/portfolio/projects/".length));
      const title = projectBySlug.get(slug);
      return title ? `Portfolio · ${title}` : null;
    }
    return decodeSlug(path);
  }

  const pathMap = new Map<string, TopPathView>();
  for (const item of topPathsRaw) {
    const label = resolvePathLabel(item.path);
    if (!label) continue;
    const normalizedPath = decodeSlug(item.path);
    const existing = pathMap.get(normalizedPath);
    if (existing) {
      existing.views += item._count.path;
    } else {
      pathMap.set(normalizedPath, {
        path: normalizedPath,
        label,
        views: item._count.path,
      });
    }
  }
  const topPaths = [...pathMap.values()].sort((a, b) => b.views - a.views).slice(0, 20);

  const dailyViews = viewsByDay.map((row) => ({
    date: row.day,
    views: Number(row.views),
  }));

  return {
    days: safeDays,
    totalViews,
    articleViews,
    todayViews,
    topArticles: topArticles.slice(0, 20),
    topPaths,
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

/**
 * Get total page view counts grouped by article slug for /knowledge/[slug] paths.
 */
export async function getContentViewCountsBySlug(): Promise<Map<string, number>> {
  const rows = await prisma.pageView.groupBy({
    by: ["path"],
    _count: { path: true },
    where: { path: { startsWith: "/knowledge/" } },
  });

  const counts = new Map<string, number>();
  for (const row of rows) {
    const rawSlug = row.path.slice("/knowledge/".length);
    let slug = rawSlug.trim();
    try {
      slug = decodeURIComponent(rawSlug).trim();
    } catch {
      // preserve raw slug if malformed percent-encoding
    }
    if (!slug) continue;
    counts.set(slug, (counts.get(slug) ?? 0) + row._count.path);
  }
  return counts;
}