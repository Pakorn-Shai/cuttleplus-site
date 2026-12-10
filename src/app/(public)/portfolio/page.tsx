import Link from "next/link";
import { ArrowUpRight, FileText } from "lucide-react";
import { safeContentUrl } from "@/core/content/safe-url";
import { getPublicSections } from "@/core/site/sections";
import { projectStatusLabels } from "@/core/site/sections-schema";

export async function generateMetadata() {
  const { portfolio } = await getPublicSections();
  return { title: portfolio.published ? `Portfolio · ${portfolio.name}` : "Portfolio", description: portfolio.published ? portfolio.role : "Profile, experience, projects, and selected work.", alternates: { canonical: "/portfolio" } };
}

export default async function PortfolioPage() {
  const { portfolio } = await getPublicSections();
  if (!portfolio.published) return <div className="container hub-section portfolio">
    <header className="page-hero"><p className="eyebrow">04 · CREATE</p><h1>Portfolio</h1><p>โปรไฟล์ ประสบการณ์ และผลงานที่ต่อยอดจากความรู้</p></header>
    <section className="section-empty portfolio-empty" aria-labelledby="portfolio-empty-title">
      <span className="section-empty-icon"><FileText size={24} aria-hidden="true" /></span>
      <div><p className="eyebrow">PROFILE · EXPERIENCE · PROJECTS</p><h2 id="portfolio-empty-title">กำลังจัดเตรียมโปรไฟล์และผลงาน</h2>
        <p>ส่วนนี้จะรวบรวมประสบการณ์ การศึกษา ทักษะ เรซูเม่ และโปรเจกต์ที่คัดเลือกไว้ เนื้อหาจะปรากฏเมื่อเจ้าของตรวจทานและเผยแพร่แล้ว</p>
      </div>
    </section>
  </div>;
  const timeline = [{ title: "ประสบการณ์", items: portfolio.experience }, { title: "การศึกษา", items: portfolio.education }];
  return <div className="container hub-section portfolio">
    <header className="page-hero portfolio-hero"><div>
      <p>{portfolio.role}</p><h1>{portfolio.name}</h1><p className="preserve-lines">{portfolio.bio}</p>
      <div className="hero-actions">
        {portfolio.resumeUrl && <a className="primary-button" id="resume" href={safeContentUrl(portfolio.resumeUrl)}><FileText size={18} /> เรซูเม่ PDF</a>}
        {portfolio.contact.length > 0 && <a className="secondary-button" href="#contact">ช่องทางติดต่อ</a>}
      </div>
    </div>{portfolio.image && (
      // eslint-disable-next-line @next/next/no-img-element -- The owner supplies an approved URL.
      <img src={safeContentUrl(portfolio.image.url)} alt={portfolio.image.alt} width={220} height={220} />
    )}</header>
    {portfolio.projects.length > 0 && <section className="portfolio-group"><h2>ผลงาน</h2><div className="content-grid">{portfolio.projects.map((project) => <Link className="hub-card" key={project.slug} href={`/portfolio/projects/${project.slug}`}>
      <span>{projectStatusLabels[project.status]}</span><h3>{project.title}</h3><p>{project.summary}</p><ArrowUpRight size={18} aria-hidden="true" />
    </Link>)}</div></section>}
    {timeline.filter((group) => group.items.length).map((group) => <section className="portfolio-group" key={group.title}><h2>{group.title}</h2><div className="portfolio-timeline">
      {group.items.map((entry, index) => <article key={index}><p>{entry.period}</p><h3>{entry.role}</h3><strong>{entry.organization}</strong>{entry.description && <p>{entry.description}</p>}</article>)}
    </div></section>)}
    {portfolio.skills.length > 0 && <section className="portfolio-group"><h2>ทักษะ</h2><ul className="skill-list">{portfolio.skills.map((skill, index) => <li key={index} className="tag">{skill}</li>)}</ul></section>}
    {portfolio.certificates.length > 0 && <section className="portfolio-group"><h2>ใบรับรอง</h2><ul>{portfolio.certificates.map((item) => <li key={item.url}><a className="text-link" href={safeContentUrl(item.url)}>{item.label}</a></li>)}</ul></section>}
    {portfolio.contact.length > 0 && <section className="portfolio-group" id="contact"><h2>ติดต่อ</h2><div className="hero-actions">{portfolio.contact.map((item) => <a key={item.url} className="secondary-button" href={safeContentUrl(item.url)}>{item.label} <ArrowUpRight size={16} /></a>)}</div></section>}
  </div>;
}
