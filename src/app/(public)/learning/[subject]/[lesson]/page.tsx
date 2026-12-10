import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleReader } from "@/components/public/article-reader";
import { parseYouTubeUrl } from "@/core/media/youtube";
import { safeContentUrl } from "@/core/content/safe-url";
import { findLesson } from "@/core/site/sections-schema";
import { getPublicSections } from "@/core/site/sections";
import { prisma } from "@/lib/prisma";

type Props = { params: Promise<{ subject: string; lesson: string }> };

export async function generateMetadata({ params }: Props) {
  const [{ subject, lesson }, { learning }] = await Promise.all([params, getPublicSections()]);
  const found = learning.published && findLesson(learning, subject, lesson);
  return found ? { title: found.lesson.title, description: found.lesson.summary, alternates: { canonical: `/learning/${subject}/${lesson}` } } : {};
}

export default async function LessonPage({ params }: Props) {
  const [{ subject, lesson }, { learning }] = await Promise.all([params, getPublicSections()]);
  const found = learning.published && findLesson(learning, subject, lesson);
  if (!found) notFound();
  const video = parseYouTubeUrl(found.lesson.youtubeUrl);
  if (!video) notFound();
  const related = await prisma.content.findMany({
    where: { slug: { in: found.lesson.relatedArticles }, status: "PUBLISHED", visibility: "PUBLIC", deletedAt: null },
    select: { slug: true, title: true },
  });

  return <article className="container lesson-page hub-section">
    <header className="page-hero">
      <Link className="text-link" href={`/learning/${subject}`}>← {found.subject.title}</Link>
      <p>{found.course.title} · {found.chapter.title}</p>
      <h1>{found.lesson.title}</h1><p>{found.lesson.summary}</p>
    </header>
    <figure className="article-embed">
      <div className="embed-responsive"><iframe src={video.embedUrl} title={found.lesson.title} allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" /></div>
      <figcaption><a className="text-link" href={video.url}>เปิดบน YouTube</a>{found.lesson.videoCredit && ` · ${found.lesson.videoCredit}`}</figcaption>
    </figure>
    <ArticleReader blocks={found.lesson.blocks} />
    {found.lesson.resources.length > 0 && <section className="lesson-links"><h2>เอกสารและแบบฝึกหัด</h2><ul>{found.lesson.resources.map((item) => <li key={item.url}><a className="text-link" href={safeContentUrl(item.url)}>{item.label}</a></li>)}</ul></section>}
    {related.length > 0 && <section className="lesson-links"><h2>บทความเกี่ยวข้อง</h2><ul>{related.map((item) => <li key={item.slug}><Link className="text-link" href={`/knowledge/${item.slug}`}>{item.title}</Link></li>)}</ul></section>}
    {(found.previous || found.next) && <nav className="catalog-pagination" aria-label="บทเรียนก่อนหน้าและถัดไป">
      {found.previous && <Link className="secondary-button" href={`/learning/${subject}/${found.previous.slug}`}>← {found.previous.title}</Link>}
      {found.next && <Link className="secondary-button" href={`/learning/${subject}/${found.next.slug}`}>{found.next.title} →</Link>}
    </nav>}
  </article>;
}
