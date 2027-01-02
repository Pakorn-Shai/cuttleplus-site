import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { RandomizerApp } from "@/components/tools/randomizer-app";

export const metadata: Metadata = {
  title: "Randomizer Studio — วงล้อสุ่ม จับฉลาก แบ่งทีม จัดลำดับ & นำเข้า Excel ในเบราว์เซอร์",
  description:
    "เครื่องมือสุ่มครบชุดในเบราว์เซอร์: วงล้อสุ่ม จับฉลากหลายคน แบ่งทีมอัตโนมัติ จัดลำดับสุ่ม และลากวางไฟล์ Excel (.xlsx) หรือ CSV ได้ทันทีโดยไม่อัปโหลดข้อมูล",
};

export default function RandomizerPage() {
  return (
    <div className="container">
      <nav className="breadcrumbs" aria-label="เส้นทาง" style={{ paddingTop: 28 }}>
        <Link href="/">หน้าแรก</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link href={"/tools" as Route}>Web Tools</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span>Randomizer Studio</span>
      </nav>
      <header className="page-hero" style={{ paddingTop: 20, paddingBottom: 24 }}>
        <p className="eyebrow">Web Tools · Randomizer Studio</p>
        <h1>Randomizer Studio</h1>
        <p>
          หมุนวงล้อสุ่ม จับฉลากหลายคน แบ่งทีม หรือจัดลำดับอัตโนมัติ พร้อมลากวางไฟล์ Excel / CSV และโหมดฉายขึ้นจอ ทำงานในเบราว์เซอร์ 100%
        </p>
      </header>
      <RandomizerApp />
    </div>
  );
}
