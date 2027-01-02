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
  const rootRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<(HTMLElement | null)[]>([]);

  // Continuous scroll-linked background parallax + active chapter detection
  useEffect(() => {
    const root = rootRef.current;
    const els = sectionRefs.current.filter((el): el is HTMLElement => el !== null);
    if (!root || !els.length) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const update = () => {
      raf = 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const scrollRatio = Math.min(1, Math.max(0, window.scrollY / maxScroll));

      // Find chapter closest to viewport vertical center
      const mid = window.innerHeight * 0.46;
      let bestIdx = 0;
      let bestDist = Number.POSITIVE_INFINITY;
      els.forEach((el, idx) => {
        const rect = el.getBoundingClientRect();
        const center = rect.top + rect.height * 0.5;
        const dist = Math.abs(center - mid);
        if (dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      setActiveChapter((prev) => (prev === bestIdx ? prev : bestIdx));

      root.style.setProperty("--portfolio-progress", `${(scrollRatio * 100).toFixed(1)}%`);
      if (!reduced) {
        const parallaxY = -(scrollRatio * 48);
        const zoom = 1.08 - scrollRatio * 0.05;
        root.style.setProperty("--bg-parallax-y", `${parallaxY.toFixed(1)}px`);
        root.style.setProperty("--bg-zoom", `${zoom.toFixed(4)}`);
      }
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  const categories = ["ALL", ...new Set(projects.map((p) => p.category))];
  const visibleProjects = selectedCategory === "ALL" ? projects : projects.filter((p) => p.category === selectedCategory);

  return (
    <div className="portfolio-story-root" ref={rootRef}>
      {/* Sticky Full-Bleed Changing Background Backdrop with Smooth Parallax */}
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

      {/* Floating Chapter Progress Rail with Continuous Progress Line */}
      <aside className="portfolio-chapter-rail" aria-label="นำทางส่วนต่าง ๆ ของเรซูเม่">
        <div className="portfolio-rail-track" aria-hidden="true">
          <div className="portfolio-rail-fill" />
        </div>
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
            <span className="rail-label">{chapter.label}</span>
            <span className="rail-dot" />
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
            <p className="eyebrow">01 · Portfolio &amp; Online Resume</p>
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
                <a className="primary-button button-magnetic" href={profile.resumePdfUrl} target="_blank" rel="noopener noreferrer">
                  <Download size={16} /> ดาวน์โหลด Resume (PDF)
                </a>
              ) : (
                <Link className="primary-button button-magnetic" href={"/resume" as Route}>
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
                <article className="resume-timeline-item reveal-on-scroll" key={`${exp.company}-${idx}`}>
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
                <div className="portfolio-skill-group reveal-on-scroll" key={sg.group}>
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
                    aria-pressed={selectedCategory === cat}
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
                  <Link href={`/portfolio/projects/${project.slug}` as Route} className="portfolio-project-card reveal-on-scroll" key={project.id}>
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
                      <span className="text-link" style={{ marginTop: 14, display: "inline-flex", alignItems: "center", gap: 4 }}>
                        ดูรายละเอียดผลงาน <ArrowUpRight size={14} aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ marginTop: 16 }}>
                ยังไม่มีผลงานในหมวดนี้ในขณะนี้ — สามารถเลือกดูหมวดอื่นหรือดูบทความเทคนิคในคลังความรู้ได้
              </div>
            )}
          </div>
        </section>

        {/* Chapter 5: Education & Certifications */}
        <section
          ref={(el) => { sectionRefs.current[4] = el; }}
          className={`portfolio-chapter ${activeChapter === 4 ? "is-visible" : ""}`}
        >
          <div className="portfolio-resume-glass">
            <div className="portfolio-two-col">
              <div>
                <p className="eyebrow"><GraduationCap size={14} aria-hidden="true" style={{ verticalAlign: "middle", marginRight: 6 }} /> 05 · Education</p>
                <h2>การศึกษา</h2>
                {profile.education.map((edu, idx) => (
                  <div className="resume-mini-item" key={`${edu.institution}-${idx}`}>
                    <strong>{edu.degree}</strong>
                    <p className="muted" style={{ margin: "2px 0" }}>{edu.institution} · {edu.period}</p>
                    {edu.detail && <p style={{ margin: "4px 0 0", fontSize: ".88rem" }}>{edu.detail}</p>}
                  </div>
                ))}
              </div>
              <div>
                <p className="eyebrow"><Award size={14} aria-hidden="true" style={{ verticalAlign: "middle", marginRight: 6 }} /> Certifications</p>
                <h2>ใบรับรอง &amp; รางวัล</h2>
                {profile.certificates.length > 0 ? (
                  profile.certificates.map((cert, idx) => (
                    <div className="resume-mini-item" key={`${cert.name}-${idx}`}>
                      <strong>{cert.name}</strong>
                      <p className="muted" style={{ margin: "2px 0" }}>{cert.issuer} {cert.year ? `· ${cert.year}` : ""}</p>
                    </div>
                  ))
                ) : (
                  <p className="muted">กำลังอัปเดตรายการใบรับรองและรางวัลเพิ่มเติม</p>
                )}
              </div>
            </div>

            <div className="portfolio-cta-footer">
              <div>
                <h3 style={{ margin: "0 0 4px" }}>สนใจร่วมงานหรือแลกเปลี่ยนความรู้?</h3>
                <p className="muted" style={{ margin: 0 }}>เปิดดูเรซูเม่ฉบับพร้อมพิมพ์หรือติดต่อผ่านช่องทางที่สะดวกได้เลย</p>
              </div>
              <div className="hero-actions">
                <Link className="primary-button button-magnetic" href={"/resume" as Route}>
                  <Download size={15} /> เปิด Resume (พิมพ์เป็น PDF)
                </Link>
                <Link className="secondary-button" href={"/contact" as Route}>
                  <Mail size={15} /> ช่องทางติดต่อ
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
