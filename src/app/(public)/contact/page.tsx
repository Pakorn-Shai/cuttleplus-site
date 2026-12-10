import Link from "next/link";
import { ArrowUpRight, Mail } from "lucide-react";
import { redirect } from "next/navigation";
import { getPublicSections } from "@/core/site/sections";

export default async function ContactPage() {
  const { portfolio } = await getPublicSections();
  if (portfolio.published && portfolio.contact.length) redirect("/portfolio#contact");
  return <div className="container hub-section">
    <header className="page-hero"><p className="eyebrow">PORTFOLIO · CONTACT</p><h1>Contact</h1><p>ช่องทางติดต่อจะปรากฏเมื่อเจ้าของเพิ่มและอนุมัติข้อมูลสำหรับเผยแพร่</p></header>
    <section className="section-empty" aria-label="ช่องทางติดต่อ">
      <span className="section-empty-icon"><Mail size={24} aria-hidden="true" /></span>
      <div><h2>กำลังจัดเตรียมช่องทางติดต่อ</h2><p>ดูข้อมูลโปรไฟล์และผลงานที่เปิดเผยแล้วได้ที่ Portfolio</p>
        <Link className="text-link" href="/portfolio">ไปที่ Portfolio <ArrowUpRight size={16} aria-hidden="true" /></Link>
      </div>
    </section>
  </div>;
}
