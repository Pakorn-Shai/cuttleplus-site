import Link from "next/link";
import { ArrowUpRight, GraduationCap } from "lucide-react";
import { getPublicSections } from "@/core/site/sections";

export const metadata = { title: "Learning", alternates: { canonical: "/learning" } };

export default async function LearningPage() {
  const { learning } = await getPublicSections();
  const subjects = learning.published ? learning.subjects : [];
  return <div className="container hub-section">
    <header className="page-hero"><p className="eyebrow">02 · LEARN</p><h1>Learning</h1><p>เรียนรู้ผ่านวิดีโอ คำอธิบาย และตัวอย่างที่เรียงเป็นลำดับ</p></header>
    {subjects.length ? <div className="content-grid">{subjects.map((subject) => <Link className="hub-card" key={subject.slug} href={`/learning/${subject.slug}`}>
      <GraduationCap aria-hidden="true" size={27} /><h2>{subject.title}</h2><p>{subject.description}</p><span>{subject.courses.length} ระดับ</span>
    </Link>)}</div> : <section className="section-empty" aria-labelledby="learning-empty-title">
      <span className="section-empty-icon"><GraduationCap size={24} aria-hidden="true" /></span>
      <div><p className="eyebrow">MATHEMATICS · VIDEO FIRST</p><h2 id="learning-empty-title">กำลังจัดเตรียมบทเรียนแรก</h2>
        <p>พื้นที่นี้วางโครงไว้สำหรับบทเรียนคณิตศาสตร์แบบวิดีโอ พร้อมคำอธิบายและสื่อประกอบ บทเรียนจะปรากฏที่นี่เมื่อพร้อมเผยแพร่</p>
        <Link className="text-link" href="/knowledge">อ่านคลังความรู้ระหว่างนี้ <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </section>}
  </div>;
}
