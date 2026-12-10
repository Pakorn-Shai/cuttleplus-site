import type { Route } from "next";
import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import { redirect } from "next/navigation";
import { getPublicSections } from "@/core/site/sections";
import { safeContentUrl } from "@/core/content/safe-url";

export default async function ResumePage() {
  const { portfolio } = await getPublicSections();
  const resume = portfolio.resumeUrl && safeContentUrl(portfolio.resumeUrl);
  if (portfolio.published && resume && resume !== "/resume") redirect(resume as Route);
  return <div className="container hub-section">
    <header className="page-hero"><p className="eyebrow">PORTFOLIO · RESUME</p><h1>Resume</h1><p>เรซูเม่จะแสดงที่นี่เมื่อเจ้าของตรวจทานไฟล์และเผยแพร่แล้ว</p></header>
    <section className="section-empty" aria-label="เรซูเม่">
      <span className="section-empty-icon"><FileText size={24} aria-hidden="true" /></span>
      <div><h2>ยังไม่มีเรซูเม่ที่เผยแพร่</h2><p>ดูประสบการณ์และโปรเจกต์ที่เปิดเผยแล้วได้ที่ Portfolio</p>
        <Link className="text-link" href="/portfolio">ไปที่ Portfolio <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </section>
  </div>;
}
