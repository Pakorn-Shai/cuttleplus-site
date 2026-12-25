import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, PlayCircle } from "lucide-react";
import type { LearningTrack } from "@/generated/prisma/client";
import { getTrackMeta, LEARNING_TRACKS, listPublicLearningSubjects } from "@/core/learning/repository";

export const metadata: Metadata = {
  title: "Learning Hub — บทเรียนวิดีโอและสื่อการสอน",
  description: "เรียนรู้ทีละบทด้วยวิดีโอ YouTube คำอธิบาย สูตร และแบบฝึกหัด ตั้งแต่ ป.1–ม.6 และหมวดทักษะการทำงาน (Excel, Google Sheets, Data)",
};

const VALID_TRACKS = new Set<LearningTrack>(["PRIMARY", "LOWER_SECONDARY", "UPPER_SECONDARY", "WORK_SKILLS"]);

export default async function LearningHubPage({
  searchParams,
}: {
  searchParams: Promise<{ track?: string; grade?: string }>;
}) {
  const query = await searchParams;
  const activeTrack = query.track && VALID_TRACKS.has(query.track as LearningTrack) ? (query.track as LearningTrack) : undefined;
  const activeGrade = query.grade?.trim() || undefined;

  const subjects = await listPublicLearningSubjects({ track: activeTrack, grade: activeGrade });
  const selectedTrackMeta = activeTrack ? getTrackMeta(activeTrack) : undefined;

  return (
    <div className="container">
      <header className="page-hero">
        <p className="eyebrow">Learning Hub · Video-First</p>
        <h1>ศูนย์การเรียนรู้และสื่อการสอน</h1>
        <p>เรียนเป็นลำดับบทเรียนด้วยวิดีโอ YouTube คู่กับคำอธิบาย สูตร ภาพประกอบ และแบบฝึกหัด ครอบคลุมตั้งแต่ ป.1–ม.6 จนถึงหมวดทักษะการทำงานและเทคโนโลยี</p>
      </header>

      {/* Track Tabs */}
      <nav className="learning-track-tabs" aria-label="เลือกกลุ่มระดับชั้นและทักษะ">
        <Link href={"/learning" as Route} className={!activeTrack ? "track-tab active" : "track-tab"}>
          ทั้งหมด
        </Link>
        {LEARNING_TRACKS.map((track) => (
          <Link
            key={track.id}
            href={`/learning?track=${track.id}` as Route}
            className={activeTrack === track.id ? "track-tab active" : "track-tab"}
          >
            {track.shortLabel}
          </Link>
        ))}
      </nav>

      {/* Grade / Skill Level Pills */}
      {selectedTrackMeta && (
        <div className="learning-grade-bar" aria-label="เลือกระดับชั้นหรือระดับความยาก">
          <Link
            href={`/learning?track=${selectedTrackMeta.id}` as Route}
            className={!activeGrade ? "grade-pill active" : "grade-pill"}
          >
            ทุกระดับใน{selectedTrackMeta.shortLabel}
          </Link>
          {selectedTrackMeta.grades.map((g) => (
            <Link
              key={g}
              href={`/learning?track=${selectedTrackMeta.id}&grade=${encodeURIComponent(g)}` as Route}
              className={activeGrade === g ? "grade-pill active" : "grade-pill"}
            >
              {g}
            </Link>
          ))}
        </div>
      )}

      {/* Subjects Grid */}
      {subjects.length > 0 ? (
        <section className="section" style={{ paddingTop: 28 }}>
          <div className="content-grid">
            {subjects.map((subject) => {
              const trackMeta = getTrackMeta(subject.track);
              return (
                <Link
                  href={`/learning/${subject.slug}` as Route}
                  className="learning-subject-card"
                  key={subject.id}
                  style={{ "--category": subject.color } as React.CSSProperties}
                >
                  <div className="card-top">
                    <span className="pill">{trackMeta.shortLabel}{subject.gradeLevel ? ` · ${subject.gradeLevel}` : ""}</span>
                    <PlayCircle size={18} style={{ color: "var(--accent)" }} />
                  </div>
                  <h3>{subject.name}</h3>
                  <p>{subject.description || "บทเรียนวิดีโอพร้อมคำอธิบายและตัวอย่างโจทย์"}</p>
                  <div className="card-meta">
                    <span><BookOpen size={13} /> {subject.lessonCount} บทเรียน</span>
                    <span className="text-link">เข้าเรียน →</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="section" style={{ paddingTop: 28 }}>
          <div className="learning-roadmap-grid">
            {LEARNING_TRACKS.filter((t) => !activeTrack || t.id === activeTrack).map((track) => (
              <article className="learning-roadmap-card" key={track.id}>
                <div className="card-top">
                  <span className="pill"><GraduationCap size={13} /> {track.shortLabel}</span>
                </div>
                <h3>{track.label}</h3>
                <p>{track.description}</p>
                <div className="tag-row" style={{ marginTop: 12 }}>
                  {track.grades.map((g) => <span className="tag" key={g}>{g}</span>)}
                </div>
                <p className="muted" style={{ fontSize: ".8rem", marginTop: 14 }}>
                  พร้อมเพิ่มรายวิชาและบทเรียนวิดีโอ YouTube ได้ทันทีจากหน้า Admin → Learning Hub
                </p>
              </article>
            ))}
          </div>
          <div style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}>
            <Link className="primary-button" href="/knowledge">อ่านบทความใน Knowledge Base <ArrowRight size={15} /></Link>
            <Link className="secondary-button" href={"/tools" as Route}>ลองใช้ Web Tools</Link>
          </div>
        </section>
      )}
    </div>
  );
}
