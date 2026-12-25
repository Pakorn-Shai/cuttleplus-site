import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { QuizChallenge } from "@/components/tools/quiz-challenge";

export const metadata: Metadata = {
  title: "Quiz & Games — Category Quiz Challenge",
  description: "เกมตอบคำถามจับเวลา 1 นาที เลือกหมวดและระดับ ตอบถูก +1 ผิดรีเซ็ตเป็น 0 ครบ 10 คะแนนชนะทันที",
};

export default function QuizGamesPage() {
  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label="เส้นทาง" style={{ paddingTop: 28 }}>
        <Link href="/">หน้าแรก</Link>
        <ChevronRight size={12} />
        <Link href={"/tools" as Route}>Web Tools</Link>
        <ChevronRight size={12} />
        <span>Quiz &amp; Games</span>
      </nav>
      <header className="page-hero" style={{ paddingTop: 20 }}>
        <p className="eyebrow">Web Tools · Quiz &amp; Games</p>
        <h1>Category Quiz Challenge</h1>
        <p>ทดสอบความแม่นยำใน 60 วินาที — ตอบถูกติดต่อกันให้ครบ 10 ข้อเพื่อชนะรอบทันที!</p>
      </header>
      <QuizChallenge />
    </div>
  );
}
