import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { notFound } from "next/navigation";
import { ArticleReader } from "@/components/public/article-reader";
import { contentRepository } from "@/core/content/repository";
import { findPublicLearningLesson, getTrackMeta } from "@/core/learning/repository";
import { extractYouTubeId } from "@/core/media/youtube";
import { getCanonicalSiteUrl } from "@/lib/safe-url";

type Props = { params: Promise<{ subject: string; lesson: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subject, lesson } = await params;
  const data = await findPublicLearningLesson(subject, lesson);
  if (!data) return { title: "ไม่พบบทเรียน" };
  return {
    title: `${data.lesson.title} · ${data.lesson.subjectName} — Learning Hub`,
    description: data.lesson.summary || `บทเรียน ${data.lesson.title} ในวิชา ${data.lesson.subjectName}`,
    alternates: { canonical: `/learning/${subject}/${lesson}` },
    robots: data.visibility === "UNLISTED" ? { index: false, follow: false } : undefined,
  };
}

export default async function LearningLessonPage({ params }: Props) {
  const { subject, lesson: lessonSlug } = await params;
  const data = await findPublicLearningLesson(subject, lessonSlug);
  if (!data) notFound();

  const { lesson, previous, next, totalLessons, lessonIndex } = data;
  const trackMeta = getTrackMeta(lesson.track);
  const youtubeId = lesson.youtubeUrl ? extractYouTubeId(lesson.youtubeUrl) : null;
  const siteUrl = getCanonicalSiteUrl();

  // Resolve only PUBLIC related Knowledge Base articles (never leak UNLISTED articles)
  const relatedArticles = (
    await Promise.all(lesson.relatedContentSlugs.map((slug) => contentRepository.findPublicBySlug(slug)))
  ).filter((item): item is NonNullable<typeof item> => item !== null && item.visibility === "public");

  const lessonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: lesson.title,
    description: lesson.summary || lesson.title,
    inLanguage: "th",
    url: `${siteUrl}/learning/${lesson.subjectSlug}/${lesson.slug}`,
    datePublished: lesson.publishedAt,
    dateModified: lesson.updatedAt,
    educationalLevel: lesson.gradeLevel || trackMeta.shortLabel,
  };

  return (
    <div className="container learning-lesson-shell">
      <nav className="breadcrumbs" aria-label="เส้นทาง" style={{ paddingTop: 28 }}>
        <Link href="/">หน้าแรก</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link href={"/learning" as Route}>Learning Hub</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link href={`/learning/${lesson.subjectSlug}` as Route}>{lesson.subjectName}</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span>{lesson.title}</span>
      </nav>

      <header className="article-header" style={{ paddingTop: 18 }}>
        <div className="article-header-badges">
          <span className="pill">{trackMeta.shortLabel}</span>
          {lesson.gradeLevel && <span className="pill">{lesson.gradeLevel}</span>}
          {lesson.chapter && <span className="pill">{lesson.chapter}</span>}
          <span className="pill">บทที่ {lessonIndex}/{totalLessons}</span>
        </div>
        <h1>{lesson.title}</h1>
        {lesson.summary && <p className="article-excerpt">{lesson.summary}</p>}
      </header>

      {youtubeId && (
        <figure className="lesson-video-hero">
          <div className="embed-responsive">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
              title={lesson.title}
              allow="accelerometer; encrypted-media; picture-in-picture"
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </figure>
      )}

      {lesson.blocks.length > 0 && (
        <section className="lesson-article-body">
          <ArticleReader blocks={lesson.blocks} />
        </section>
      )}

      {relatedArticles.length > 0 && (
        <section className="article-related">
          <h2>บทความเพิ่มเติมจาก Knowledge Base</h2>
          <ul>
            {relatedArticles.map((art) => (
              <li key={art.id}>
                <span className="relation-type">{art.category.name}</span>
                <Link href={`/knowledge/${art.slug}`}>{art.title}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav className="article-sibling-nav" aria-label="บทเรียนก่อนหน้าและถัดไป">
        {previous ? (
          <Link href={`/learning/${lesson.subjectSlug}/${previous.slug}` as Route}>
            <small>← บทเรียนก่อนหน้า</small>
            {previous.title}
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={`/learning/${lesson.subjectSlug}/${next.slug}` as Route}>
            <small>บทเรียนถัดไป →</small>
            {next.title}
          </Link>
        )}
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(lessonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
