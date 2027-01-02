import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { Briefcase, Code2, ExternalLink, Globe, Mail, MapPin } from "lucide-react";
import { ContactForm } from "@/components/public/contact-form";
import { getPortfolioProfile } from "@/core/portfolio/service";
import { getSiteSettings } from "@/core/site/settings";
import { sanitizeHref } from "@/lib/safe-url";

export const metadata: Metadata = {
  title: "Contact — ช่องทางติดต่อ",
  description: "ช่องทางติดต่อสำหรับงาน BI, Data, Automation และโปรเจกต์พัฒนาเว็บ",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const [profile, settings] = await Promise.all([getPortfolioProfile(), getSiteSettings()]);
  const safeGithub = sanitizeHref(profile.githubUrl, { allowRelative: false });
  const safeLinkedin = sanitizeHref(profile.linkedinUrl, { allowRelative: false });

  let socialLinks: { label: string; url: string }[] = [];
  try {
    const parsed = JSON.parse(settings.socialLinks) as unknown;
    if (Array.isArray(parsed)) {
      socialLinks = parsed
        .filter((item): item is { label: string; url: string } => Boolean(item && typeof item.label === "string" && typeof item.url === "string"))
        .map((item) => ({ label: item.label, url: sanitizeHref(item.url, { allowRelative: false }) ?? "" }))
        .filter((item) => Boolean(item.url));
    }
  } catch {
    socialLinks = [];
  }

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
            <span className="pill"><Mail size={14} aria-hidden="true" /> Email</span>
            <h3>{profile.contactEmail}</h3>
            <p>ส่งอีเมลติดต่อโดยตรง</p>
          </a>
        )}
        {safeGithub && (
          <a className="tool-subcard" href={safeGithub} target="_blank" rel="noopener noreferrer">
            <span className="pill"><Code2 size={14} aria-hidden="true" /> GitHub</span>
            <h3>GitHub Profile <ExternalLink size={14} aria-hidden="true" /></h3>
            <p>ดูซอร์สโค้ดและโปรเจกต์โอเพนซอร์ส</p>
          </a>
        )}
        {safeLinkedin && (
          <a className="tool-subcard" href={safeLinkedin} target="_blank" rel="noopener noreferrer">
            <span className="pill"><Briefcase size={14} aria-hidden="true" /> LinkedIn</span>
            <h3>LinkedIn Profile <ExternalLink size={14} aria-hidden="true" /></h3>
            <p>เชื่อมต่อสายงานและประสบการณ์</p>
          </a>
        )}
        {socialLinks.map((social) => (
          <a className="tool-subcard" href={social.url} target="_blank" rel="noopener noreferrer" key={`${social.label}-${social.url}`}>
            <span className="pill"><Globe size={14} aria-hidden="true" /> {social.label}</span>
            <h3>{social.label} <ExternalLink size={14} aria-hidden="true" /></h3>
            <p>ติดตามและติดต่อผ่าน {social.label}</p>
          </a>
        ))}
        <div className="tool-subcard">
          <span className="pill"><MapPin size={14} aria-hidden="true" /> Location</span>
          <h3>{profile.location}</h3>
          <p>เปิดรับงานและโอกาสความร่วมมือทั้งแบบ Remote และในพื้นที่</p>
        </div>
      </div>

      <ContactForm contactEmail={profile.contactEmail || undefined} />

      <div style={{ marginTop: 28 }}>
        <Link className="text-link" href={"/portfolio" as Route}>← กลับไปหน้า Portfolio</Link>
      </div>
    </div>
  );
}
