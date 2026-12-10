import Link from "next/link";
import { QuizGame } from "@/components/tools/quiz-game";

export const metadata = { title: "Category Quiz Challenge", alternates: { canonical: "/tools/quiz-games" } };

export default function QuizPage() {
  return <div className="container hub-section">
    <header className="page-hero"><Link className="text-link" href="/tools">← Tools</Link><p className="eyebrow">QUIZ · 60 SECONDS</p><h1>Quiz &amp; Games</h1><p>ตอบให้ได้ 10 ข้อติดต่อกันภายใน 60 วินาที ตอบผิดคะแนนจะกลับเป็นศูนย์</p></header>
    <QuizGame />
  </div>;
}
