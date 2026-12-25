import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { Briefcase, Code2, ExternalLink, Mail, MapPin } from "lucide-react";
import { getPortfolioProfile } from "@/core/portfolio/service";

export const metadata: Metadata = {
  title: "Contact — ช่องทางติดต่อ",
  description: "ช่องทางติดต่อสำหรับงาน BI, Data, Automation และโปรเจกต์พัฒนาเว็บ",
};

export default async function ContactPage() {
  const profile = await getPortfolioProfile();

  return (
    <div className="container" style={{ maxWidth: 780, paddingBottom: 80 }}>
      <header className="page-hero">
        <p className="eyebrow">Contact</p>
        <h1>ช่องทางติดต่อ</h1>
        <p>สามารถติดต่อพูดคุยเรื่องงาน Data / BI, Automation, พัฒนาเว็บ หรือแลกเปลี่ยนความรู้ได้ผ่านช่องทางด้านล่างครับ</p>
      </header>

      <div className="contact-cards-grid">
        {profile.contactEmail && (
          <a className="tool-subcard" href={`mailto:${profile.contactEmail}`}>
            <span className="pill"><Mail size={14} /> Email</span>
            <h3>{profile.contactEmail}</h3>
            <p>ส่งอีเมลติดต่อโดยตรง</p>
          </a>
        )}
        {profile.githubUrl && (
          <a className="tool-subcard" href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
            <span className="pill"><Code2 size={14} /> GitHub</span>
            <h3>GitHub Profile <ExternalLink size={14} /></h3>
            <p>ดูซอร์สโค้ดและโปรเจกต์โอเพนซอร์ส</p>
          </a>
        )}
        {profile.linkedinUrl && (
          <a className="tool-subcard" href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer">
            <span className="pill"><Briefcase size={14} /> LinkedIn</span>
            <h3>LinkedIn Profile <ExternalLink size={14} /></h3>
            <p>เชื่อมต่อสายงานและประสบการณ์</p>
          </a>
        )}
        <div className="tool-subcard">
          <span className="pill"><MapPin size={14} /> Location</span>
          <h3>{profile.location}</h3>
          <p>เปิดรับงานและโอกาสความร่วมมือทั้งแบบ Remote และในพื้นที่</p>
        </div>
      </div>

      <div style={{ marginTop: 28 }}>
        <Link className="text-link" href={"/portfolio" as Route}>← กลับไปหน้า Portfolio</Link>
      </div>
    </div>
  );
}
