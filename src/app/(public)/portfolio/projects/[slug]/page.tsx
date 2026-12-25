import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ChevronRight, Code2, ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { findPublicPortfolioProject } from "@/core/portfolio/service";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await findPublicPortfolioProject((await params).slug);
  if (!project) return { title: "ไม่พบผลงาน" };
  return {
    title: `${project.title} — Portfolio`,
    description: project.summary,
    alternates: { canonical: `/portfolio/projects/${project.slug}` },
  };
}

export default async function PortfolioProjectDetailPage({ params }: Props) {
  const project = await findPublicPortfolioProject((await params).slug);
  if (!project) notFound();

  return (
    <div className="container" style={{ maxWidth: 860, paddingBottom: 80 }}>
      <nav className="breadcrumbs" aria-label="เส้นทาง" style={{ paddingTop: 28 }}>
        <Link href="/">หน้าแรก</Link>
        <ChevronRight size={12} />
        <Link href={"/portfolio" as Route}>Portfolio</Link>
        <ChevronRight size={12} />
        <span>{project.title}</span>
      </nav>

      <header className="article-header" style={{ paddingTop: 18 }}>
        <div className="article-header-badges">
          <span className="pill">{project.category}</span>
          <span className="pill">{project.status}</span>
          {project.role && <span className="pill">Role: {project.role}</span>}
        </div>
        <h1>{project.title}</h1>
        <p className="article-excerpt">{project.summary}</p>
        <div className="hero-actions" style={{ marginTop: 18 }}>
          {project.demoUrl && (
            <a className="primary-button" href={project.demoUrl} target="_blank" rel="noopener noreferrer">
              เปิด Live Demo <ExternalLink size={15} />
            </a>
          )}
          {project.repoUrl && (
            <a className="secondary-button" href={project.repoUrl} target="_blank" rel="noopener noreferrer">
              <Code2 size={15} /> Source Code
            </a>
          )}
        </div>
      </header>

      {project.coverUrl && (
        <figure className="article-cover">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={project.coverUrl} alt={project.title} />
        </figure>
      )}

      {project.problem && (
        <section className="section" style={{ paddingBlock: 20 }}>
          <h2>โจทย์และเป้าหมายของโปรเจกต์</h2>
          <p>{project.problem}</p>
        </section>
      )}

      {project.features.length > 0 && (
        <section className="section" style={{ paddingBlock: 20 }}>
          <h2>ฟีเจอร์และความสามารถหลัก</h2>
          <ul>
            {project.features.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </section>
      )}

      {project.technologies.length > 0 && (
        <section className="section" style={{ paddingBlock: 20 }}>
          <h2>เทคโนโลยีที่ใช้</h2>
          <div className="tag-row">
            {project.technologies.map((tech) => <span className="tag" key={tech}>{tech}</span>)}
          </div>
        </section>
      )}

      <div style={{ marginTop: 32 }}>
        <Link className="text-link" href={"/portfolio" as Route}>← กลับไปหน้า Portfolio</Link>
      </div>
    </div>
  );
}
