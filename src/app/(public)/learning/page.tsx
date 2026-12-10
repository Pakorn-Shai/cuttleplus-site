import Link from "next/link";
import { notFound } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { getPublicSections } from "@/core/site/sections";

export const metadata = { title: "Learning Hub", alternates: { canonical: "/learning" } };

export default async function LearningPage() {
  const { learning } = await getPublicSections();
  if (!learning.published) notFound();
  return <div className="container hub-section">
    <header className="page-hero"><h1>Learning Hub</h1><p>เรียนเป็นลำดับผ่านวิดีโอ คำอธิบาย และแบบฝึกหัด</p></header>
    <div className="content-grid">{learning.subjects.map((subject) => <Link className="hub-card" key={subject.slug} href={`/learning/${subject.slug}`}>
      <GraduationCap aria-hidden="true" size={27} /><h2>{subject.title}</h2><p>{subject.description}</p><span>{subject.courses.length} ระดับ</span>
    </Link>)}</div>
  </div>;
}
