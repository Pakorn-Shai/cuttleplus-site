import type { MetadataRoute } from "next";
import { contentRepository } from "@/core/content/repository";
import { prisma } from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const [contents, tags, series, collections, subjects, lessons, projects] = await Promise.all([
    contentRepository.listPublic(),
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
    "/categories",
    "/series",
    "/search",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date("2026-12-25"),
    changeFrequency: "weekly" as const,
  }));

  return [
    ...staticRoutes,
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
