import type { MetadataRoute } from "next";
import { contentRepository } from "@/core/content/repository";
import { getPublicSections } from "@/core/site/sections";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const [contents, categories, tags, series, collections, { learning, tools, portfolio }] = await Promise.all([
    contentRepository.listPublic(), contentRepository.listCategories(), contentRepository.listPublicTags(),
    contentRepository.listPublicSeries(), contentRepository.listPublicCollections(), getPublicSections(),
  ]);
  const paths = ["", "/knowledge", "/categories", "/tags", "/series", "/collections", "/search", "/about", "/projects"];
  if (tools.published) paths.push("/tools", "/tools/typing", "/tools/randomizer", "/tools/quiz-games");
  if (learning.published) {
    paths.push("/learning");
    for (const subject of learning.subjects) {
      paths.push(`/learning/${encodeURIComponent(subject.slug)}`);
      for (const course of subject.courses) for (const chapter of course.chapters) {
        paths.push(...chapter.lessons.map((lesson) => `/learning/${encodeURIComponent(subject.slug)}/${encodeURIComponent(lesson.slug)}`));
      }
    }
  }
  if (portfolio.published) paths.push("/portfolio", ...portfolio.projects.map((item) => `/portfolio/projects/${encodeURIComponent(item.slug)}`));
  return [
    ...paths.map((path) => ({ url: `${baseUrl}${path}` })),
    ...categories.map((category) => ({ url: `${baseUrl}/categories/${encodeURIComponent(category.slug)}` })),
    ...tags.map((tag) => ({ url: `${baseUrl}/tags/${encodeURIComponent(tag.slug)}` })),
    ...series.map((item) => ({ url: `${baseUrl}/series/${encodeURIComponent(item.slug)}` })),
    ...collections.map((item) => ({ url: `${baseUrl}/collections/${encodeURIComponent(item.slug)}` })),
    ...contents.map((content) => ({ url: `${baseUrl}/knowledge/${encodeURIComponent(content.slug)}`, lastModified: new Date(content.updatedAt) })),
  ];
}
