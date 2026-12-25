import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { TypingLab } from "@/components/tools/typing-lab";

export const metadata: Metadata = {
  title: "Typing Tools — ฝึกพิมพ์สัมผัสภาษาไทย อังกฤษ และโค้ด",
  description: "เครื่องมือฝึกพิมพ์สัมผัสภาษาไทย อังกฤษ และโค้ด SQL/Python พร้อมวัดความเร็ว WPM และความแม่นยำในเบราว์เซอร์",
};

export default function TypingToolsPage() {
  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label="เส้นทาง" style={{ paddingTop: 28 }}>
        <Link href="/">หน้าแรก</Link>
        <ChevronRight size={12} />
        <Link href={"/tools" as Route}>Web Tools</Link>
        <ChevronRight size={12} />
        <span>Typing Tools</span>
      </nav>
      <header className="page-hero" style={{ paddingTop: 20 }}>
        <p className="eyebrow">Web Tools · Typing</p>
        <h1>Typing Tools</h1>
        <p>ฝึกพิมพ์ภาษาไทย อังกฤษ และคำสั่งโค้ด พร้อมวัดความเร็ว (WPM/CPM) และความแม่นยำทันทีโดยไม่ต้องสมัครสมาชิก</p>
      </header>
      <TypingLab />
    </div>
  );
}
