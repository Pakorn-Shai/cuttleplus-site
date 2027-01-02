import type { MetadataRoute } from "next";
import { contentRepository } from "@/core/content/repository";
import { prisma } from "@/lib/prisma";
import { getCanonicalSiteUrl } from "@/lib/safe-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getCanonicalSiteUrl();
  const now = new Date();
  const [contents, categories, tags, series, collections, subjects, lessons, projects] = await Promise.all([
    contentRepository.listPublic(),
    contentRepository.listCategories(),
    contentRepository.listPublicTags(),
    contentRepository.listPublicSeries(),
    contentRepository.listPublicCollections(),
    prisma.learningSubject.findMany({ where: { visibility: "PUBLIC" }, select: { slug: true, updatedAt: true } }).catch(() => []),
    prisma.learningLesson.findMany({
      where: { status: "PUBLISHED", visibility: "PUBLIC", subject: { visibility: "PUBLIC" } },
      select: { slug: true, updatedAt: true, subject: { select: { slug: true } } },
    }).catch(() => []),
    prisma.portfolioProject.findMany({ where: { visibility: "PUBLIC" }, select: { slug: true, updatedAt: true } }).catch(() => []),
  ]);

  const staticRoutes = [
    "",
    "/knowledge",
    "/learning",
    "/tools",
    "/tools/typing",
    "/tools/randomizer",
    "/tools/quiz-games",
    "/portfolio",
    "/resume",
    "/contact",
    "/about",
    "/archive",
    "/categories",
    "/tags",
    "/series",
    "/collections",
    "/projects",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1.0 : 0.7,
  }));

  const publicCategories = categories.filter((c) => (c.contentCount ?? 0) > 0);

  return [
    ...staticRoutes,
    ...publicCategories.map((cat) => ({
      url: `${baseUrl}/categories/${cat.slug}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...tags.map((tag) => ({ url: `${baseUrl}/tags/${tag.slug}`, changeFrequency: "weekly" as const, priority: 0.4 })),
    ...series.map((item) => ({ url: `${baseUrl}/series/${item.slug}`, changeFrequency: "weekly" as const, priority: 0.6 })),
    ...collections.map((item) => ({ url: `${baseUrl}/collections/${item.slug}`, changeFrequency: "weekly" as const, priority: 0.5 })),
    ...contents.map((content) => ({
      url: `${baseUrl}/knowledge/${content.slug}`,
      lastModified: new Date(content.updatedAt),
      changeFrequency: "monthly" as const,
      priority: content.featured ? 0.85 : 0.7,
    })),
    ...subjects.map((sub) => ({
      url: `${baseUrl}/learning/${sub.slug}`,
      lastModified: sub.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...lessons.map((l) => ({
      url: `${baseUrl}/learning/${l.subject.slug}/${l.slug}`,
      lastModified: l.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...projects.map((p) => ({
      url: `${baseUrl}/portfolio/projects/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.65,
    })),
  ];
}
