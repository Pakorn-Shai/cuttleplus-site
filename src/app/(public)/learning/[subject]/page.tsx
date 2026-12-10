import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicSections } from "@/core/site/sections";

type Props = { params: Promise<{ subject: string }> };

export async function generateMetadata({ params }: Props) {
  const [{ subject: slug }, { learning }] = await Promise.all([params, getPublicSections()]);
  const subject = learning.published && learning.subjects.find((item) => item.slug === slug);
  return subject ? { title: subject.title, description: subject.description, alternates: { canonical: `/learning/${slug}` } } : {};
}

export default async function SubjectPage({ params }: Props) {
  const [{ subject: slug }, { learning }] = await Promise.all([params, getPublicSections()]);
  const subject = learning.published && learning.subjects.find((item) => item.slug === slug);
  if (!subject) notFound();

  return <div className="container hub-section">
    <header className="page-hero"><Link className="text-link" href="/learning">← Learning Hub</Link><h1>{subject.title}</h1><p>{subject.description}</p></header>
    {subject.courses.map((course) => <section className="learning-course" key={course.slug}>
      <h2>{course.title}</h2>
      {course.chapters.map((chapter) => <div key={chapter.title} className="learning-chapter">
        <h3>{chapter.title}</h3>
        <ol>{chapter.lessons.map((lesson) => <li key={lesson.slug}><Link href={`/learning/${subject.slug}/${lesson.slug}`}>
          <strong>{lesson.title}</strong><span>{lesson.summary}</span>
        </Link></li>)}</ol>
      </div>)}
    </section>)}
  </div>;
}
