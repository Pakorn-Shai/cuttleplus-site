import Link from "next/link";
import { notFound } from "next/navigation";
import { QuizGame } from "@/components/tools/quiz-game";
import { getPublicSections } from "@/core/site/sections";

export const metadata = { title: "Category Quiz Challenge", alternates: { canonical: "/tools/quiz-games" } };

export default async function QuizPage() {
  const { tools } = await getPublicSections();
  if (!tools.published) notFound();
  return <div className="container hub-section">
    <header className="page-hero"><Link className="text-link" href="/tools">← Web Tools</Link><h1>Category Quiz Challenge</h1><p>ตอบให้ได้ 10 ข้อติดต่อกันภายใน 60 วินาที ตอบผิดคะแนนจะกลับเป็นศูนย์</p></header>
    <QuizGame />
  </div>;
}
