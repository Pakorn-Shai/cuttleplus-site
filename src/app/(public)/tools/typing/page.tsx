import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { TypingLab } from "@/components/tools/typing-lab";

export const metadata: Metadata = {
  title: "Typing Studio — ฝึกพิมพ์สัมผัส ไทย อังกฤษ ฮ่องกง จีน",
  description:
    "ฝึกพิมพ์แบบบทเรียนไล่ระดับ 4 ภาษา (ไทยเกดมณี อังกฤษ ฮ่องกงกวางตุ้ง Jyutping และจีนกลาง Pinyin/IME) พร้อมแป้นพิมพ์จำลองชี้นิ้ว ระบบดาว และมินิเกม 60 วินาที",
};

export default function TypingToolsPage() {
  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label="เส้นทาง" style={{ paddingTop: 28 }}>
        <Link href="/">หน้าแรก</Link>
        <ChevronRight size={12} />
        <Link href={"/tools" as Route}>Web Tools</Link>
        <ChevronRight size={12} />
        <span>Typing Studio</span>
      </nav>
      <header className="page-hero" style={{ paddingTop: 20, paddingBottom: 24 }}>
        <p className="eyebrow">Web Tools · 4-Language Typing Studio</p>
        <h1>Typing Studio</h1>
        <p>
          ฝึกพิมพ์สัมผัสแบบบทเรียนไล่ระดับและมินิเกม 60 วินาที รองรับทั้งภาษาไทย (เกดมณี), อังกฤษ,
          ฮ่องกงกวางตุ้ง (粵拼 Jyutping / IME) และจีนกลาง (拼音 Pinyin / IME)
        </p>
      </header>
      <TypingLab />
    </div>
  );
}
