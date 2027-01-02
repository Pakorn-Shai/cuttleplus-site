import type { Metadata } from "next";
import Link from "next/link";
import { KnowledgeCard } from "@/components/public/knowledge-card";
import { SketchToRealityHome } from "@/components/public/sketch-to-reality-home";
import { contentRepository } from "@/core/content/repository";
import { getSiteSettings } from "@/core/site/settings";
import { prisma } from "@/lib/prisma";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: { absolute: settings.defaultMetaTitle.trim() || settings.siteName },
    description: settings.defaultMetaDescription.trim() || settings.siteDescription,
    alternates: { canonical: "/" },
  };
}

export default async function HomePage() {
  const [contents, categories, seriesList, settings, lessonCount, projectCount] = await Promise.all([
    contentRepository.listPublic(),
    contentRepository.listCategories(),
    contentRepository.listPublicSeries(),
    getSiteSettings(),
    prisma.learningLesson
      .count({ where: { status: "PUBLISHED", visibility: "PUBLIC", subject: { visibility: "PUBLIC" } } })
      .catch(() => 0),
    prisma.portfolioProject.count({ where: { visibility: "PUBLIC" } }).catch(() => 0),
  ]);

  const categoryCounts = new Map(
    categories.map((category) => [category.slug, contents.filter((item) => item.category.slug === category.slug).length]),
  );
  const heroCategories = categories
    .map((category) => ({
      name: category.name,
      slug: category.slug,
      count: categoryCounts.get(category.slug) ?? 0,
    }))
    .filter((category) => category.count > 0);

  return (
    <>
      <SketchToRealityHome
        siteName={settings.siteName}
        siteDescription={settings.siteDescription}
        articleCount={contents.length}
        seriesCount={seriesList.length}
        lessonCount={lessonCount}
        projectCount={projectCount}
        categories={heroCategories}
      />
      {contents.length > 0 && (
        <section className="section section-tint">
          <div className="container">
            <div className="section-head">
              <div>
                <p className="eyebrow">Latest Knowledge Base</p>
                <h2>บทความล่าสุดจากคลังความรู้</h2>
              </div>
              <Link className="text-link" href="/knowledge">เปิดคลังทั้งหมด →</Link>
            </div>
            <div className="content-grid">
              {contents.slice(0, 6).map((content) => (
                <KnowledgeCard content={content} key={content.id} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}