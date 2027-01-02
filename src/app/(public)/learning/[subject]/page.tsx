import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ChevronRight, PlayCircle } from "lucide-react";
import { notFound } from "next/navigation";
import { findPublicLearningSubject, getTrackMeta } from "@/core/learning/repository";
import { getCanonicalSiteUrl } from "@/lib/safe-url";

type Props = { params: Promise<{ subject: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const subject = await findPublicLearningSubject((await params).subject);
  if (!subject) return { title: "ไม่พบรายวิชา" };
  return {
    title: `${subject.name} — Learning Hub`,
    description: subject.description || `บทเรียนวิดีโอและเอกสารประกอบการเรียนวิชา ${subject.name}`,
    alternates: { canonical: `/learning/${subject.slug}` },
    robots: subject.visibility === "UNLISTED" ? { index: false, follow: false } : undefined,
  };
}

export default async function LearningSubjectPage({ params }: Props) {
  const subject = await findPublicLearningSubject((await params).subject);
  if (!subject) notFound();
  const trackMeta = getTrackMeta(subject.track);
  const siteUrl = getCanonicalSiteUrl();

  const chapters = new Map<string, typeof subject.lessons>();
  for (const lesson of subject.lessons) {
    const key = lesson.chapter?.trim() || "บทเรียนทั้งหมด";
    const list = chapters.get(key) ?? [];
    list.push(lesson);
    chapters.set(key, list);
  }

  const courseLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: subject.name,
    description: subject.description || `ชุดบทเรียนวิดีโอวิชา ${subject.name}`,
    url: `${siteUrl}/learning/${subject.slug}`,
    inLanguage: "th",
    numberOfCredits: subject.lessons.length,
  };

  let runningIndex = 0;

  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label="เส้นทาง" style={{ paddingTop: 28 }}>
        <Link href="/">หน้าแรก</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link href={"/learning" as Route}>Learning Hub</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span>{subject.name}</span>
      </nav>

      <header className="page-hero" style={{ paddingTop: 24 }}>
        <span className="pill">{trackMeta.label}{subject.gradeLevel ? ` · ${subject.gradeLevel}` : ""}</span>
        <h1 style={{ marginTop: 12 }}>{subject.name}</h1>
        <p>{subject.description || "ชุดบทเรียนวิดีโอพร้อมคำอธิบายและแบบฝึกหัด"}</p>
      </header>

      <section className="learning-chapters">
        {Array.from(chapters.entries()).map(([chapterName, lessons]) => (
          <div className="learning-chapter-group" key={chapterName}>
            <h2>{chapterName}</h2>
            <div className="content-list">
              {lessons.map((lesson) => {
                runningIndex += 1;
                return (
                  <Link
                    href={`/learning/${subject.slug}/${lesson.slug}` as Route}
                    className="knowledge-list-item"
                    key={lesson.id}
                  >
                    <span className="list-icon" style={{ "--category": subject.color } as React.CSSProperties}>
                      <PlayCircle size={20} aria-hidden="true" />
                    </span>
                    <span className="list-copy">
                      <h3>
                        {lesson.gradeLevel ? `[${lesson.gradeLevel}] ` : ""}
                        บทที่ {runningIndex}: {lesson.title}
                      </h3>
                      <p>{lesson.summary || "บทเรียนวิดีโอพร้อมคำอธิบายประกอบ"}</p>
                    </span>
                    <span className="list-side">
                      {lesson.youtubeUrl ? "วิดีโอ + บทความ" : "บทความ"}
                      <br />
                      เริ่มเรียน →
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
        {subject.lessons.length === 0 && (
          <div className="empty-state">
            <h2>ยังไม่มีบทเรียนที่เผยแพร่ในวิชานี้</h2>
            <p>กำลังเตรียมบทเรียนวิดีโอและตัวอย่างโจทย์เพิ่มเติม</p>
            <Link href={"/learning" as Route} className="text-link">← กลับไป Learning Hub</Link>
          </div>
        )}
      </section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(courseLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
