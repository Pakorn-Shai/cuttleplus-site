"use client";

import Link from "next/link";
import type { Route } from "next";
import { ArrowUpRight, Award, Briefcase, Download, ExternalLink, GraduationCap, Mail, MapPin, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PortfolioProfile } from "@/core/portfolio/service";

interface PublicProjectItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  summary: string;
  role: string | null;
  technologies: string[];
  coverUrl: string | null;
  demoUrl: string | null;
  repoUrl: string | null;
  status: string;
  featured: boolean;
}

const CHAPTERS = [
  { key: "hero", label: "01 · Profile", fallbackGradient: "radial-gradient(circle at 20% 25%, #f5cfa3 0%, #e8dfd0 42%, #f7f5f0 100%)" },
  { key: "experience", label: "02 · Experience", fallbackGradient: "radial-gradient(circle at 80% 30%, #f0c292 0%, #e5dac7 48%, #f7f5f0 100%)" },
  { key: "skills", label: "03 · Skills", fallbackGradient: "radial-gradient(circle at 30% 75%, #ebd5b8 0%, #f3ece0 52%, #f7f5f0 100%)" },
  { key: "projects", label: "04 · Projects", fallbackGradient: "radial-gradient(circle at 75% 70%, #f5c694 0%, #e8dfd0 46%, #f7f5f0 100%)" },
  { key: "education", label: "05 · Education", fallbackGradient: "radial-gradient(circle at 50% 25%, #edd9bf 0%, #f7f5f0 65%)" },
] as const;

const statusLabel: Record<string, string> = {
  COMPLETED: "เสร็จสมบูรณ์",
  IN_PROGRESS: "กำลังพัฒนา",
  PROTOTYPE: "Prototype",
  ARCHIVED: "เก็บคลัง",
};

export function PortfolioScrollytelling({
  profile,
  projects,
}: {
  profile: PortfolioProfile;
  projects: PublicProjectItem[];
}) {
  const [activeChapter, setActiveChapter] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const els = sectionRefs.current.filter((el): el is HTMLElement => el !== null);
    if (!els.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        let bestIdx = -1;
        let bestRatio = 0;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= bestRatio) {
            const idx = els.indexOf(entry.target as HTMLElement);
            if (idx >= 0) {
              bestRatio = entry.intersectionRatio;
              bestIdx = idx;
            }
          }
        }
        if (bestIdx >= 0) setActiveChapter(bestIdx);
      },
      { threshold: [0.2, 0.45, 0.7], rootMargin: "-12% 0px -20% 0px" },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const categories = ["ALL", ...new Set(projects.map((p) => p.category))];
  const visibleProjects = selectedCategory === "ALL" ? projects : projects.filter((p) => p.category === selectedCategory);

  return (
    <div className="portfolio-story-root">
      {/* Sticky Full-Bleed Changing Background Backdrop */}
      <div className="portfolio-bg-stage" aria-hidden="true">
        {CHAPTERS.map((chapter, idx) => {
          const imgUrl = profile.sectionBackgrounds[chapter.key];
          return (
            <div
              key={chapter.key}
              className={`portfolio-bg-layer ${activeChapter === idx ? "is-active" : ""}`}
              style={
                imgUrl
                  ? { backgroundImage: `url(${imgUrl})` }
                  : { background: chapter.fallbackGradient }
              }
            />
          );
        })}
        <div className="portfolio-bg-scrim" />
      </div>

      {/* Floating Chapter Progress Indicator */}
      <aside className="portfolio-chapter-rail" aria-label="นำทางส่วนต่าง ๆ ของเรซูเม่">
        {CHAPTERS.map((chapter, idx) => (
          <button
            key={chapter.key}
            type="button"
            className={activeChapter === idx ? "active" : ""}
            onClick={() => {
              setActiveChapter(idx);
              sectionRefs.current[idx]?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <span className="rail-dot" />
            <span className="rail-label">{chapter.label}</span>
          </button>
        ))}
      </aside>

      <div className="container portfolio-foreground">
        {/* Chapter 1: Hero Portrait & Summary */}
        <section
          ref={(el) => { sectionRefs.current[0] = el; }}
          className={`portfolio-chapter portfolio-hero-chapter ${activeChapter === 0 ? "is-visible" : ""}`}
        >
          <div className="portfolio-resume-glass">
            <p className="eyebrow">Portfolio &amp; Online Resume</p>
            <h1>{profile.fullName}</h1>
            <p className="portfolio-headline">{profile.headline}</p>
            <p className="portfolio-summary">{profile.summary}</p>
            <div className="portfolio-meta-row">
              {profile.location && <span className="pill"><MapPin size={13} /> {profile.location}</span>}
              {profile.githubUrl && (
                <a className="pill" href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
                  GitHub <ExternalLink size={12} />
                </a>
              )}
              {profile.linkedinUrl && (
                <a className="pill" href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer">
                  LinkedIn <ExternalLink size={12} />
                </a>
              )}
            </div>
            <div className="hero-actions" style={{ marginTop: 22 }}>
              {profile.resumePdfUrl ? (
                <a className="primary-button" href={profile.resumePdfUrl} target="_blank" rel="noopener noreferrer">
                  <Download size={16} /> ดาวน์โหลด Resume (PDF)
                </a>
              ) : (
                <Link className="primary-button" href={"/resume" as Route}>
                  <Download size={16} /> เปิดหน้า Resume / พิมพ์เป็น PDF
                </Link>
              )}
              <Link className="secondary-button" href={"/contact" as Route}>
                <Mail size={15} /> ติดต่อ
              </Link>
            </div>
          </div>
        </section>

        {/* Chapter 2: Work Experience */}
        <section
          ref={(el) => { sectionRefs.current[1] = el; }}
          className={`portfolio-chapter ${activeChapter === 1 ? "is-visible" : ""}`}
        >
          <div className="portfolio-resume-glass">
            <p className="eyebrow"><Briefcase size={13} style={{ verticalAlign: "middle", marginRight: 6 }} /> 02 · Work Experience</p>
            <h2>ประสบการณ์การทำงาน</h2>
            <div className="resume-timeline">
              {profile.experiences.map((exp, idx) => (
                <article className="resume-timeline-item" key={`${exp.company}-${idx}`}>
                  <div className="resume-timeline-head">
                    <div>
                      <h3>{exp.role}</h3>
                      <p className="muted">{exp.company}</p>
                    </div>
                    <span className="pill">{exp.period}</span>
                  </div>
                  <p>{exp.summary}</p>
                  {exp.highlights.length > 0 && (
                    <ul>
                      {exp.highlights.map((h) => <li key={h}>{h}</li>)}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Chapter 3: Skills */}
        <section
          ref={(el) => { sectionRefs.current[2] = el; }}
          className={`portfolio-chapter ${activeChapter === 2 ? "is-visible" : ""}`}
        >
          <div className="portfolio-resume-glass">
            <p className="eyebrow"><Sparkles size={13} style={{ verticalAlign: "middle", marginRight: 6 }} /> 03 · Skills &amp; Stack</p>
            <h2>ทักษะและเครื่องมือที่เชี่ยวชาญ</h2>
            <div className="portfolio-skills-grid">
              {profile.skillGroups.map((sg) => (
                <div className="portfolio-skill-group" key={sg.group}>
                  <h3>{sg.group}</h3>
                  <div className="tag-row">
                    {sg.items.map((item) => <span className="tag" key={item}>{item}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Chapter 4: Selected Projects */}
        <section
          ref={(el) => { sectionRefs.current[3] = el; }}
          className={`portfolio-chapter ${activeChapter === 3 ? "is-visible" : ""}`}
        >
          <div className="portfolio-resume-glass">
            <p className="eyebrow">04 · Selected Projects</p>
            <h2>ผลงานคัดสรร</h2>
            {categories.length > 2 && (
              <div className="learning-grade-bar" style={{ marginTop: 12 }}>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={selectedCategory === cat ? "grade-pill active" : "grade-pill"}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat === "ALL" ? "ทุกหมวดผลงาน" : cat}
                  </button>
                ))}
              </div>
            )}

            {visibleProjects.length > 0 ? (
              <div className="portfolio-projects-grid">
                {visibleProjects.map((project) => (
                  <Link href={`/portfolio/projects/${project.slug}` as Route} className="portfolio-project-card" key={project.id}>
                    {project.coverUrl && (
                      <div className="card-cover">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={project.coverUrl} alt={project.title} loading="lazy" />
                      </div>
                    )}
                    <div className="card-body">
                      <div className="card-top">
                        <span className="pill">{project.category}</span>
                        <span className="muted" style={{ fontSize: ".75rem" }}>{statusLabel[project.status] ?? project.status}</span>
                      </div>
                      <h3>{project.title}</h3>
                      <p>{project.summary}</p>
                      <div className="tag-row">
                        {project.technologies.slice(0, 4).map((t) => <span className="tag" key={t}>{t}</span>)}
                      </div>
                      <div className="card-meta" style={{ marginTop: 14 }}>
                        <span>{project.role || "Creator"}</span>
                        <span className="text-link">ดูรายละเอียด <ArrowUpRight size={13} /></span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="muted" style={{ marginTop: 14 }}>
                ยังไม่มีรายการผลงานในระบบ — เพิ่มผลงานและรูปภาพพื้นหลังแต่ละช่วงได้ทันทีจากหน้า Admin → Portfolio &amp; เรซูเม่
              </p>
            )}
          </div>
        </section>

        {/* Chapter 5: Education, Certificates & Contact */}
        <section
          ref={(el) => { sectionRefs.current[4] = el; }}
          className={`portfolio-chapter ${activeChapter === 4 ? "is-visible" : ""}`}
        >
          <div className="portfolio-resume-glass">
            <div className="portfolio-two-col">
              <div>
                <p className="eyebrow"><GraduationCap size={13} style={{ verticalAlign: "middle", marginRight: 6 }} /> Education</p>
                <h2>การศึกษา</h2>
                {profile.education.map((edu, idx) => (
                  <div className="resume-mini-item" key={`${edu.institution}-${idx}`}>
                    <strong>{edu.degree}</strong>
                    <span className="muted">{edu.institution} · {edu.period}</span>
                    {edu.detail && <p>{edu.detail}</p>}
                  </div>
                ))}
              </div>
              <div>
                <p className="eyebrow"><Award size={13} style={{ verticalAlign: "middle", marginRight: 6 }} /> Certificates</p>
                <h2>ใบรับรองและคอร์สสำคัญ</h2>
                {profile.certificates.map((cert, idx) => (
                  <div className="resume-mini-item" key={`${cert.name}-${idx}`}>
                    <strong>{cert.name}</strong>
                    <span className="muted">{cert.issuer} · {cert.year}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="portfolio-cta-footer">
              <div>
                <h3>สนใจร่วมงานหรือพูดคุยเรื่องโปรเจกต์?</h3>
                <p className="muted">ดูเรซูเม่ฉบับพร้อมพิมพ์เป็น PDF หรือส่งข้อความผ่านช่องทางติดต่อ</p>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link className="primary-button" href={"/resume" as Route}>เปิดหน้า Resume</Link>
                <Link className="secondary-button" href={"/contact" as Route}>ช่องทางติดต่อ</Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
