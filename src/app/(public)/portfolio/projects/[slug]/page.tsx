import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ChevronRight, Code2, ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { extractYouTubeId } from "@/core/media/youtube";
import { findPublicPortfolioProject } from "@/core/portfolio/service";
import { getCanonicalSiteUrl, sanitizeHref } from "@/lib/safe-url";

type Props = { params: Promise<{ slug: string }> };

const PROJECT_STATUS_LABELS: Record<string, string> = {
  COMPLETED: "เสร็จสมบูรณ์",
  IN_PROGRESS: "กำลังพัฒนา",
  PROTOTYPE: "ต้นแบบ",
  ARCHIVED: "เก็บถาวร",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = await findPublicPortfolioProject((await params).slug);
  if (!project) return { title: "ไม่พบผลงาน" };
  return {
    title: `${project.title} — Portfolio`,
    description: project.summary,
    alternates: { canonical: `/portfolio/projects/${project.slug}` },
    robots: project.visibility === "UNLISTED" ? { index: false, follow: false } : undefined,
  };
}

export default async function PortfolioProjectDetailPage({ params }: Props) {
  const project = await findPublicPortfolioProject((await params).slug);
  if (!project) notFound();

  const safeDemoUrl = sanitizeHref(project.demoUrl, { allowRelative: false });
  const safeRepoUrl = sanitizeHref(project.repoUrl, { allowRelative: false });
  const safeCoverUrl = sanitizeHref(project.coverUrl, { allowRelative: true });
  const safeVideoUrl = sanitizeHref(project.videoUrl, { allowRelative: false });
  const youtubeId = safeVideoUrl ? extractYouTubeId(safeVideoUrl) : null;
  const siteUrl = getCanonicalSiteUrl();

  const projectLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.summary,
    url: `${siteUrl}/portfolio/projects/${project.slug}`,
    keywords: project.technologies.join(", "),
  };

  return (
    <div className="container" style={{ maxWidth: 860, paddingBottom: 80 }}>
      <nav className="breadcrumbs" aria-label="เส้นทาง" style={{ paddingTop: 28 }}>
        <Link href="/">หน้าแรก</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <Link href={"/portfolio" as Route}>Portfolio</Link>
        <ChevronRight size={12} aria-hidden="true" />
        <span>{project.title}</span>
      </nav>

      <header className="article-header" style={{ paddingTop: 18 }}>
        <div className="article-header-badges">
          <span className="pill">{project.category}</span>
          <span className="pill">{PROJECT_STATUS_LABELS[project.status] ?? project.status}</span>
          {project.role && <span className="pill">Role: {project.role}</span>}
        </div>
        <h1>{project.title}</h1>
        <p className="article-excerpt">{project.summary}</p>
        <div className="hero-actions" style={{ marginTop: 18 }}>
          {safeDemoUrl && (
            <a className="primary-button" href={safeDemoUrl} target="_blank" rel="noopener noreferrer">
              เปิด Live Demo <ExternalLink size={15} aria-hidden="true" />
            </a>
          )}
          {safeRepoUrl && (
            <a className="secondary-button" href={safeRepoUrl} target="_blank" rel="noopener noreferrer">
              <Code2 size={15} aria-hidden="true" /> Source Code
            </a>
          )}
        </div>
      </header>

      {safeCoverUrl && (
        <figure className="article-cover">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={safeCoverUrl} alt={project.title} />
        </figure>
      )}

      {youtubeId ? (
        <figure className="lesson-video-hero">
          <div className="embed-responsive">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${youtubeId}`}
              title={`${project.title} Demo Video`}
              allow="accelerometer; encrypted-media; picture-in-picture"
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </div>
        </figure>
      ) : safeVideoUrl ? (
        <p style={{ marginBlock: 16 }}>
          <a className="secondary-button" href={safeVideoUrl} target="_blank" rel="noopener noreferrer">
            ดูวิดีโอสาธิตผลงาน <ExternalLink size={14} aria-hidden="true" />
          </a>
        </p>
      ) : null}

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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(projectLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
