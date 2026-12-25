import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { RandomizerApp } from "@/components/tools/randomizer-app";

export const metadata: Metadata = {
  title: "Randomizer — สุ่มรายชื่อ ผู้โชคดี อาหาร & นำเข้า Excel ในเบราว์เซอร์",
  description: "เครื่องมือสุ่มรายชื่อ จับฉลากผู้โชคดี สุ่มอาหาร และนำเข้าไฟล์ Excel (.xlsx) หรือ CSV ประมวลผลในเบราว์เซอร์ 100% ไม่เก็บข้อมูลส่วนตัว",
};

export default function RandomizerPage() {
  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label="เส้นทาง" style={{ paddingTop: 28 }}>
        <Link href="/">หน้าแรก</Link>
        <ChevronRight size={12} />
        <Link href={"/tools" as Route}>Web Tools</Link>
        <ChevronRight size={12} />
        <span>Randomizer</span>
      </nav>
      <header className="page-hero" style={{ paddingTop: 20 }}>
        <p className="eyebrow">Web Tools · Randomizer</p>
        <h1>Randomizer</h1>
        <p>สุ่มรายชื่อผู้โชคดี สุ่มเมนูอาหาร หรือนำเข้าไฟล์ Excel / CSV เลือกชีตและคอลัมน์ได้ทันทีโดยไม่ส่งไฟล์ออกนอกเครื่อง</p>
      </header>
      <RandomizerApp />
    </div>
  );
}
