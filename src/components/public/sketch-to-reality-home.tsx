"use client";

import Link from "next/link";
import type { Route } from "next";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Code2,
  FileSpreadsheet,
  GraduationCap,
  Keyboard,
  Layers,
  Play,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Terminal,
  Trophy,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface HomeStoryProps {
  siteName: string;
  siteDescription: string;
  articleCount: number;
  seriesCount: number;
  lessonCount: number;
  projectCount: number;
  categories: { name: string; slug: string; count: number }[];
}

const SCENES = [
  {
    id: "scene-knowledge",
    num: "01",
    step: "DISCOVER",
    backdropWord: "KNOWLEDGE",
    section: "Knowledge Base",
    title: "สมุดโน้ตที่จัดระเบียบจากความคิดจริง",
    subtitle:
      "รวมความรู้จาก Notion เป็นบทความอ่านง่าย แบ่งหมวดและ Series (MS-SQL, SQLite, MongoDB, Python) พร้อมโค้ดและช่องแสดงผลลัพธ์จริง รองรับทั้งโหมดส่วนตัวและสาธารณะ",
    href: "/knowledge",
    cta: "สำรวจ Knowledge Base",
    accentTone: "amber",
  },
  {
    id: "scene-learning",
    num: "02",
    step: "LEARN",
    backdropWord: "LEARNING",
    section: "Learning Hub",
    title: "บทเรียนวิดีโอคู่สูตรและคำอธิบายทีละขั้น",
    subtitle:
      "จัดหมวดเป็นลำดับตั้งแต่วิชาพื้นฐาน ป.1–ม.6 ไปจนถึงหมวดทักษะการทำงานและเทคโนโลยี (Excel, Google Sheets, Data) แนบวิดีโอ YouTube คู่สรุปและตัวอย่างโจทย์",
    href: "/learning",
    cta: "เข้าสู่ Learning Hub",
    accentTone: "terracotta",
  },
  {
    id: "scene-tools",
    num: "03",
    step: "APPLY",
    backdropWord: "WEB TOOLS",
    section: "Web Tools",
    title: "เครื่องมือเว็บขนาดเล็กที่เปิดใช้ได้ทันที",
    subtitle:
      "ทดลองใช้งานจริงบนเบราว์เซอร์โดยไม่ต้องติดตั้ง — ฝึกพิมพ์จับความเร็ว (Typing Lab), สุ่มรายชื่อจาก Excel แบบไม่เก็บข้อมูลบนเซิร์ฟเวอร์ (Randomizer) และเกมตอบคำถาม (Quiz)",
    href: "/tools",
    cta: "ลองใช้ Web Tools",
    accentTone: "sage",
  },
  {
    id: "scene-portfolio",
    num: "04",
    step: "CREATE",
    backdropWord: "PORTFOLIO",
    section: "Portfolio",
    title: "จากหน้ากระดาษเปล่า สู่ผลงานและเรซูเม่",
    subtitle:
      "รวมประวัติการทำงาน ทักษะ ใบรับรอง และผลงานคัดสรรด้าน Data/BI, Automation และ Web App ในรูปแบบ Scrollytelling ที่ภาพพื้นหลังเปลี่ยนตามเรื่องราว พร้อมเรซูเม่ PDF",
    href: "/portfolio",
    cta: "เปิดดู Portfolio & เรซูเม่",
    accentTone: "espresso",
  },
] as const;

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

export function SketchToRealityHome({
  siteName,
  siteDescription,
  articleCount,
  seriesCount,
  lessonCount,
  projectCount,
  categories,
}: HomeStoryProps) {
  const [activeScene, setActiveScene] = useState(0);
  const activeSceneRef = useRef(0);
  const runwayRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const heroArtRef = useRef<HTMLDivElement | null>(null);
  const sceneLayerRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    activeSceneRef.current = activeScene;
    const stage = stageRef.current;
    if (!stage) return;
    if (window.innerWidth < 860) {
      const ratio = activeScene / (SCENES.length - 1);
      stage.style.setProperty("--global-p", ratio.toFixed(4));
      stage.style.setProperty("--progress-pct", `${(ratio * 100).toFixed(1)}%`);
    }
  }, [activeScene]);

  // Subtle pointer tilt on hero sketchbook focal piece
  useEffect(() => {
    const card = heroArtRef.current;
    if (!card) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const onMove = (e: PointerEvent) => {
      const rect = card.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.setProperty("--hero-rx", `${(-ny * 7).toFixed(2)}deg`);
      card.style.setProperty("--hero-ry", `${(nx * 9).toFixed(2)}deg`);
      card.style.setProperty("--mx", `${((nx + 0.5) * 100).toFixed(1)}%`);
      card.style.setProperty("--my", `${((ny + 0.5) * 100).toFixed(1)}%`);
    };
    const onLeave = () => {
      card.style.setProperty("--hero-rx", "0deg");
      card.style.setProperty("--hero-ry", "0deg");
    };

    card.addEventListener("pointermove", onMove, { passive: true });
    card.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Subtle 3D spatial pointer parallax inside the unified cinema block
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const onMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const nx = clamp((e.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
      const ny = clamp((e.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
      stage.style.setProperty("--px", nx.toFixed(3));
      stage.style.setProperty("--py", ny.toFixed(3));
      stage.style.setProperty("--spot-x", `${((nx + 0.5) * 100).toFixed(1)}%`);
      stage.style.setProperty("--spot-y", `${((ny + 0.5) * 100).toFixed(1)}%`);
    };
    const onLeave = () => {
      stage.style.setProperty("--px", "0");
      stage.style.setProperty("--py", "0");
    };

    stage.addEventListener("pointermove", onMove, { passive: true });
    stage.addEventListener("pointerleave", onLeave, { passive: true });
    return () => {
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Continuous 60fps 3D scroll-scrubbed choreography across the unified single block
  useEffect(() => {
    const runway = runwayRef.current;
    const stage = stageRef.current;
    if (!runway || !stage) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      // On narrow mobile screens (< 860px), the block uses interactive tabs instead of tall sticky runway
      if (window.innerWidth < 860) {
        const ratio = activeSceneRef.current / (SCENES.length - 1);
        stage.style.setProperty("--global-p", ratio.toFixed(4));
        stage.style.setProperty("--progress-pct", `${(ratio * 100).toFixed(1)}%`);
        return;
      }

      const rect = runway.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight);
      const raw = clamp(-rect.top / scrollable, 0, 1);
      const continuous = raw * (SCENES.length - 1); // 0.0 -> 3.0
      const nearest = clamp(Math.round(continuous), 0, SCENES.length - 1);

      setActiveScene((prev) => (prev === nearest ? prev : nearest));

      stage.style.setProperty("--global-p", raw.toFixed(4));
      stage.style.setProperty("--progress-pct", `${(raw * 100).toFixed(1)}%`);

      sceneLayerRefs.current.forEach((layer, idx) => {
        if (!layer) return;
        const delta = clamp(continuous - idx, -1.5, 1.5);
        const absD = Math.abs(delta);
        if (reduced) {
          layer.style.setProperty("--d", idx === nearest ? "0" : "1");
          layer.style.setProperty("--abs-d", idx === nearest ? "0" : "1");
          layer.style.setProperty("--vis", idx === nearest ? "1" : "0");
          return;
        }
        // Smooth optical crossfade: full clarity near 0, vanishes by 0.72
        const vis = clamp(1 - Math.max(0, absD - 0.16) / 0.56, 0, 1);
        layer.style.setProperty("--d", delta.toFixed(4));
        layer.style.setProperty("--abs-d", absD.toFixed(4));
        layer.style.setProperty("--vis", vis.toFixed(4));
      });
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const jumpToChapter = (idx: number) => {
    setActiveScene(idx);
    const runway = runwayRef.current;
    if (!runway) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior: ScrollBehavior = reduced ? "auto" : "smooth";
    if (window.innerWidth < 860) {
      runway.scrollIntoView({ behavior, block: "start" });
      return;
    }
    const runwayTop = runway.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, runway.offsetHeight - window.innerHeight);
    const targetY = runwayTop + (idx / (SCENES.length - 1)) * scrollable;
    window.scrollTo({ top: targetY, behavior });
  };

  const currentScene = SCENES[activeScene];

  return (
    <div className="sketch-home">
      {/* Editorial Atelier Hero */}
      <section className="sketch-hero">
        <div className="paper-grain-overlay" aria-hidden="true" />
        <div className="container">
          <div className="hero-masthead-meta">
            <span>{siteName}</span>
            <span className="masthead-rule" aria-hidden="true" />
            <span>FROM SKETCH TO REALITY</span>
          </div>

          <div className="sketch-hero-inner">
            <div className="sketch-hero-copy">
              <h1 className="hero-headline-reveal">
                <span className="headline-line">Every idea begins</span>
                <span className="headline-line">with a <em>blank page.</em></span>
              </h1>
              <p className="hero-copy">
                {siteDescription ||
                  `${siteName} — พื้นที่รวมคลังความรู้ บทเรียนวิดีโอ เครื่องมือเว็บ และพอร์ตโฟลิโอที่ค่อย ๆ ก่อร่างจากเส้นดินสอบนหน้ากระดาษ`}
              </p>
              <div className="hero-actions">
                <Link className="primary-button button-magnetic" href="/knowledge">
                  เปิด Knowledge Base <ArrowRight size={16} />
                </Link>
                <Link className="secondary-button" href={"/portfolio" as Route}>
                  ดู Portfolio &amp; เรซูเม่
                </Link>
              </div>
              <div className="sketch-quick-stats" aria-label="สรุปภาพรวมเว็บไซต์">
                <div><strong>{articleCount}</strong><span>บทความสาธารณะ</span></div>
                <div><strong>{seriesCount}</strong><span>Series ต่อเนื่อง</span></div>
                <div><strong>{lessonCount}</strong><span>บทเรียนวิดีโอ</span></div>
                <div><strong>{projectCount}</strong><span>ผลงานคัดสรร</span></div>
              </div>
            </div>

            {/* Interactive Tilted Atelier Sketchbook Focal Piece */}
            <div className="hero-atelier-stage" ref={heroArtRef}>
              <div className="atelier-card">
                <div className="atelier-card-head">
                  <span className="atelier-fig">FIG. 01 · ARCHIVE INDEX</span>
                  <span className="atelier-edition">4 CHAPTERS</span>
                </div>

                <div className="atelier-blueprint" aria-hidden="true">
                  <svg viewBox="0 0 380 180" fill="none">
                    <path
                      className="hero-ink-stroke"
                      d="M28 136 C 68 44, 132 44, 174 118 S 282 152, 348 56"
                      stroke="var(--accent)"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                    <path
                      className="hero-ink-stroke delay-1"
                      d="M28 148 H352 M48 26 V154"
                      stroke="var(--ink)"
                      strokeOpacity="0.22"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                    />
                    <circle className="hero-ink-dot d1" cx="76" cy="78" r="5" fill="var(--accent)" />
                    <circle className="hero-ink-dot d2" cx="174" cy="118" r="5" fill="var(--ink)" />
                    <circle className="hero-ink-dot d3" cx="276" cy="126" r="5" fill="var(--accent)" />
                    <circle className="hero-ink-dot d4" cx="348" cy="56" r="6" fill="var(--accent)" />
                    <text x="64" y="64" fill="var(--muted)" fontSize="10" fontFamily="var(--font-mono), monospace">01 · Notes</text>
                    <text x="150" y="140" fill="var(--muted)" fontSize="10" fontFamily="var(--font-mono), monospace">02 · Learn</text>
                    <text x="250" y="146" fill="var(--muted)" fontSize="10" fontFamily="var(--font-mono), monospace">03 · Build</text>
                    <text x="302" y="42" fill="var(--ink)" fontSize="10.5" fontWeight="700" fontFamily="var(--font-mono), monospace">04 · Ship</text>
                  </svg>
                </div>

                <nav className="atelier-chapter-index" aria-label="ทางลัด 4 หมวดหลัก">
                  <Link href="/knowledge" className="atelier-index-row">
                    <span className="index-num">01</span>
                    <div className="index-text">
                      <strong>Knowledge Base</strong>
                      <span>บทความ โค้ด และ Series</span>
                    </div>
                    <BookOpen size={16} className="index-icon" />
                  </Link>
                  <Link href={"/learning" as Route} className="atelier-index-row">
                    <span className="index-num">02</span>
                    <div className="index-text">
                      <strong>Learning Hub</strong>
                      <span>วิดีโอ ป.1–ม.6 &amp; ทักษะทำงาน</span>
                    </div>
                    <GraduationCap size={16} className="index-icon" />
                  </Link>
                  <Link href={"/tools" as Route} className="atelier-index-row">
                    <span className="index-num">03</span>
                    <div className="index-text">
                      <strong>Web Tools</strong>
                      <span>Typing, Randomizer &amp; Quiz</span>
                    </div>
                    <Keyboard size={16} className="index-icon" />
                  </Link>
                  <Link href={"/portfolio" as Route} className="atelier-index-row">
                    <span className="index-num">04</span>
                    <div className="index-text">
                      <strong>Portfolio</strong>
                      <span>เรซูเม่ ประสบการณ์ และผลงาน</span>
                    </div>
                    <Briefcase size={16} className="index-icon" />
                  </Link>
                </nav>
              </div>
            </div>
          </div>

          <button type="button" className="hero-scroll-cue" onClick={() => jumpToChapter(0)}>
            <span>เลื่อนลงเพื่อสัมผัสพื้นที่ทั้ง 4 หมวดแบบ 3 มิติ</span>
            <ArrowDown size={15} />
          </button>
        </div>
      </section>

      {/* Unified Single-Block 3D Dimensional Scroll Showcase */}
      <section
        className="cinema-story-runway"
        ref={runwayRef}
        aria-label="เรื่องราว 4 หมวดหลักของ Ideorin Hub"
      >
        <div className="cinema-sticky-viewport">
          <div className="container cinema-container">
            <div
              className={`cinema-unified-block tone-${currentScene.accentTone}`}
              ref={stageRef}
              data-active-scene={activeScene}
            >
              {/* Layer 0: Dynamic Atmospheric Glow + Orbiting Compass Rings */}
              <div className="cinema-atmosphere" aria-hidden="true">
                <div className="cinema-spotlight" />
                <div className="cinema-compass-ring ring-outer" />
                <div className="cinema-compass-ring ring-inner" />
                <div className="paper-grain-overlay" />
              </div>

              {/* Top Utility Strip inside the unified block */}
              <div className="cinema-top-bar">
                <div className="cinema-chapter-pill">
                  <span className="cinema-live-dot" aria-hidden="true" />
                  <span>CHAPTER {currentScene.num} / 04 · {currentScene.step}</span>
                </div>
                <div className="cinema-scroll-hint" aria-hidden="true">
                  <span>SCROLL TO EXPLORE</span>
                  <div className="cinema-mini-bar">
                    <span className="cinema-mini-bar-fill" />
                  </div>
                </div>
              </div>

              {/* Layer 1 + 2: 3D Perspective Multi-Plane Visual Theater (decorative visual mockups) */}
              <div className="cinema-stage-arena" aria-hidden="true">
                {/* Scene 0: Knowledge Base 3D Depth Stack */}
                <div
                  ref={(el) => { sceneLayerRefs.current[0] = el; }}
                  className={`cinema-scene-layer ${activeScene === 0 ? "is-current" : ""}`}
                  aria-hidden={activeScene !== 0}
                >
                  <div className="cinema-backdrop-word">{SCENES[0].backdropWord}</div>
                  <div className="cinema-3d-rig">
                    {/* Back depth plane: Series Navigator */}
                    <div className="artifact-card depth-back kb-series-card">
                      <span className="artifact-kicker"><Layers size={12} /> SERIES TRACK</span>
                      <div className="kb-series-row is-on"><span>01</span><strong>MS-SQL Server</strong><em>23 บท</em></div>
                      <div className="kb-series-row"><span>02</span><strong>SQLite &amp; DuckDB</strong><em>Query</em></div>
                      <div className="kb-series-row"><span>03</span><strong>Python for Excel</strong><em>Code</em></div>
                    </div>

                    {/* Main center depth plane: Interactive SQL + Output Terminal */}
                    <div className="artifact-card depth-main kb-terminal-card">
                      <div className="artifact-window-bar">
                        <span className="win-dots"><i /><i /><i /></span>
                        <span className="win-title"><Terminal size={12} /> query-example.sql · MS-SQL</span>
                        <span className="win-badge">Live Output</span>
                      </div>
                      <pre className="kb-code-pre">
                        <code>
                          <span className="tok-kw">SELECT</span> topic, series_name, reading_min{"\n"}
                          <span className="tok-kw">FROM</span> ideorin_knowledge{"\n"}
                          <span className="tok-kw">WHERE</span> visibility = <span className="tok-str">&apos;PUBLIC&apos;</span>{"\n"}
                          <span className="tok-kw">ORDER BY</span> published_at <span className="tok-kw">DESC</span>;
                        </code>
                      </pre>
                      <div className="kb-output-table">
                        <div className="kb-out-head"><span>topic</span><span>series_name</span><span>min</span></div>
                        <div className="kb-out-row"><span>INDEX &amp; Execution Plan</span><span>MS-SQL</span><span>6m</span></div>
                        <div className="kb-out-row"><span>Pandas → Excel Report</span><span>Python</span><span>8m</span></div>
                      </div>
                    </div>

                    {/* Front depth plane: Privacy & SEO/GEO Badge */}
                    <div className="artifact-card depth-front kb-meta-card">
                      <span className="artifact-kicker"><Sparkles size={12} /> KNOWLEDGE READY</span>
                      <div className="kb-pill-stack">
                        <span><CheckCircle2 size={13} /> Private / Public เลือกได้</span>
                        <span><CheckCircle2 size={13} /> HTML / JS Live Preview</span>
                        <span><CheckCircle2 size={13} /> SEO · AEO · GEO Schema</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Scene 1: Learning Hub 3D Depth Stack */}
                <div
                  ref={(el) => { sceneLayerRefs.current[1] = el; }}
                  className={`cinema-scene-layer ${activeScene === 1 ? "is-current" : ""}`}
                  aria-hidden={activeScene !== 1}
                >
                  <div className="cinema-backdrop-word">{SCENES[1].backdropWord}</div>
                  <div className="cinema-3d-rig">
                    {/* Back plane: Grade & Skills Tracks */}
                    <div className="artifact-card depth-back lh-track-card">
                      <span className="artifact-kicker"><GraduationCap size={12} /> LEARNING TRACKS</span>
                      <div className="lh-track-chips">
                        <span>ประถม ป.1–ป.6</span>
                        <span>มัธยมต้น ม.1–ม.3</span>
                        <span>มัธยมปลาย ม.4–ม.6</span>
                        <span className="is-accent">ทักษะทำงาน · Excel / Sheets</span>
                      </div>
                    </div>

                    {/* Main center plane: Cinema Video Lesson Card */}
                    <div className="artifact-card depth-main lh-video-card">
                      <div className="lh-video-screen">
                        <div className="lh-play-orbital">
                          <span className="lh-play-ring" />
                          <span className="lh-play-btn"><Play size={22} fill="currentColor" /></span>
                        </div>
                        <div className="lh-video-caption">
                          <small>YOUTUBE LESSON · บทที่ 1</small>
                          <strong>กราฟพาราโบลา &amp; สูตร Excel ประยุกต์</strong>
                        </div>
                      </div>
                      <div className="lh-scrubber">
                        <span className="lh-scrubber-fill" />
                      </div>
                      <div className="lh-lesson-meta">
                        <span>วิดีโอสอน + สรุปเนื้อหา</span>
                        <span>ตัวอย่างโจทย์ &amp; สูตรพร้อมใช้</span>
                      </div>
                    </div>

                    {/* Front plane: Interactive Formula & Parabola Plaque */}
                    <div className="artifact-card depth-front lh-formula-card">
                      <span className="artifact-kicker"><FileSpreadsheet size={12} /> FORMULA + VISUAL</span>
                      <svg viewBox="0 0 180 74" className="lh-mini-graph" fill="none">
                        <line x1="12" y1="62" x2="168" y2="62" stroke="var(--line)" strokeWidth="1.5" />
                        <line x1="34" y1="10" x2="34" y2="68" stroke="var(--line)" strokeWidth="1.5" />
                        <path d="M22 58 Q92 4 162 54" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
                        <circle cx="92" cy="30" r="4.5" fill="var(--accent)" />
                      </svg>
                      <code className="lh-formula-pill">y = ax² + bx + c · =XLOOKUP()</code>
                    </div>
                  </div>
                </div>

                {/* Scene 2: Web Tools 3D Depth Stack */}
                <div
                  ref={(el) => { sceneLayerRefs.current[2] = el; }}
                  className={`cinema-scene-layer ${activeScene === 2 ? "is-current" : ""}`}
                  aria-hidden={activeScene !== 2}
                >
                  <div className="cinema-backdrop-word">{SCENES[2].backdropWord}</div>
                  <div className="cinema-3d-rig">
                    {/* Back plane: Sculpted Mechanical Keycaps */}
                    <div className="artifact-card depth-back wt-typing-card">
                      <span className="artifact-kicker"><Keyboard size={12} /> TYPING LAB</span>
                      <div className="wt-keycaps">
                        <kbd>I</kbd><kbd>D</kbd><kbd className="is-hot">E</kbd><kbd>O</kbd>
                      </div>
                      <div className="wt-metric-row">
                        <div><strong>78</strong><small>WPM</small></div>
                        <div><strong>99%</strong><small>Accuracy</small></div>
                      </div>
                    </div>

                    {/* Main center plane: Scroll-Spinning Randomizer Wheel */}
                    <div className="artifact-card depth-main wt-wheel-card">
                      <div className="wt-wheel-stage">
                        <div className="wt-wheel-pointer" />
                        <div className="wt-wheel-disc">
                          <svg viewBox="0 0 180 180" fill="none">
                            <circle cx="90" cy="90" r="82" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2.5" />
                            <path d="M90 90 L90 8 A82 82 0 0 1 172 90 Z" fill="var(--accent)" opacity="0.9" />
                            <path d="M90 90 L172 90 A82 82 0 0 1 90 172 Z" fill="var(--surface-2)" />
                            <path d="M90 90 L90 172 A82 82 0 0 1 8 90 Z" fill="var(--accent-soft)" />
                            <path d="M90 90 L8 90 A82 82 0 0 1 90 8 Z" fill="var(--surface-soft)" />
                            <circle cx="90" cy="90" r="18" fill="var(--ink)" />
                            <circle cx="90" cy="90" r="6" fill="var(--accent)" />
                          </svg>
                        </div>
                      </div>
                      <div className="wt-wheel-info">
                        <span className="artifact-kicker"><Shuffle size={12} /> EXCEL RANDOMIZER</span>
                        <strong>สุ่มรายชื่อจาก .xlsx / .csv</strong>
                        <small><ShieldCheck size={12} /> 100% บนเบราว์เซอร์ ไม่ส่งไฟล์ขึ้นเซิร์ฟเวอร์</small>
                      </div>
                    </div>

                    {/* Front plane: Quiz Challenge HUD */}
                    <div className="artifact-card depth-front wt-quiz-card">
                      <span className="artifact-kicker"><Trophy size={12} /> QUIZ CHALLENGE</span>
                      <div className="wt-quiz-score">
                        <strong>940</strong>
                        <span>PTS · STREAK ×5</span>
                      </div>
                      <div className="wt-quiz-bar"><span /></div>
                    </div>
                  </div>
                </div>

                {/* Scene 3: Portfolio 3D Depth Stack */}
                <div
                  ref={(el) => { sceneLayerRefs.current[3] = el; }}
                  className={`cinema-scene-layer ${activeScene === 3 ? "is-current" : ""}`}
                  aria-hidden={activeScene !== 3}
                >
                  <div className="cinema-backdrop-word">{SCENES[3].backdropWord}</div>
                  <div className="cinema-3d-rig">
                    {/* Back plane: Career Timeline */}
                    <div className="artifact-card depth-back pf-timeline-card">
                      <span className="artifact-kicker"><Briefcase size={12} /> EXPERIENCE</span>
                      <div className="pf-step"><b>2024–Now</b><span>Builder &amp; Data Architect</span></div>
                      <div className="pf-step"><b>BI &amp; SQL</b><span>Power BI · MS-SQL Pipeline</span></div>
                      <div className="pf-step"><b>Web Apps</b><span>Next.js · Automation</span></div>
                    </div>

                    {/* Main center plane: Editorial Online Resume Spread */}
                    <div className="artifact-card depth-main pf-resume-card">
                      <div className="pf-resume-head">
                        <div className="pf-monogram">I</div>
                        <div>
                          <strong>{siteName} · Resume</strong>
                          <span>Data / BI · Automation · Web Tools Creator</span>
                        </div>
                      </div>
                      <div className="pf-skill-pills">
                        <span>MS-SQL</span>
                        <span>Python</span>
                        <span>Power BI</span>
                        <span>Apps Script</span>
                        <span>Next.js</span>
                        <span>SEO / GEO</span>
                      </div>
                      <div className="pf-backdrop-note">
                        <span>Scroll-Changing Full-Bleed Portrait Backdrop · Export PDF</span>
                      </div>
                    </div>

                    {/* Front plane: Selected Project Card */}
                    <div className="artifact-card depth-front pf-project-card">
                      <span className="artifact-kicker"><Code2 size={12} /> FEATURED WORK</span>
                      <strong>Ideorin Hub Platform</strong>
                      <small>Knowledge · Learning · Web Tools · Case Studies</small>
                    </div>
                  </div>
                </div>
              </div>

              {/* Layer 3: Integrated Bottom Editorial Narrative Bar (inside the same single block) */}
              <div className="cinema-narrative-dock">
                <div className="cinema-narrative-copy">
                  <div className="cinema-narrative-head">
                    <h2>{currentScene.section}</h2>
                    <span className="cinema-subtitle-accent">{currentScene.title}</span>
                  </div>
                  <p>{currentScene.subtitle}</p>
                  <div className="cinema-quick-chips">
                    {activeScene === 0 &&
                      categories.slice(0, 4).map((cat) => (
                        <Link key={cat.slug} href={`/categories/${cat.slug}` as Route} className="tag">
                          {cat.name} ({cat.count})
                        </Link>
                      ))}
                    {activeScene === 1 && (
                      <>
                        <span className="tag">ประถม ป.1–ป.6</span>
                        <span className="tag">มัธยม ม.1–ม.6</span>
                        <span className="tag">ทักษะทำงาน (Excel / Sheets)</span>
                      </>
                    )}
                    {activeScene === 2 && (
                      <>
                        <Link href={"/tools/typing" as Route} className="tag"><Keyboard size={12} /> Typing Lab</Link>
                        <Link href={"/tools/randomizer" as Route} className="tag"><Shuffle size={12} /> Randomizer</Link>
                        <Link href={"/tools/quiz-games" as Route} className="tag"><Trophy size={12} /> Quiz Games</Link>
                      </>
                    )}
                    {activeScene === 3 && (
                      <>
                        <Link href={"/resume" as Route} className="tag"><Briefcase size={12} /> Resume PDF</Link>
                        <Link href={"/contact" as Route} className="tag">ติดต่อร่วมงาน</Link>
                      </>
                    )}
                  </div>
                </div>

                <div className="cinema-narrative-cta">
                  <Link href={currentScene.href as Route} className="primary-button button-magnetic">
                    {currentScene.cta} <ArrowRight size={15} />
                  </Link>
                </div>
              </div>

              {/* Layer 4: Integrated Interactive 4-Chapter Timeline Scrub Rail */}
              <div className="cinema-scrub-rail" role="tablist" aria-label="เลือกดูหมวดหลัก">
                <div className="cinema-scrub-track" aria-hidden="true">
                  <div className="cinema-scrub-fill" />
                </div>
                {SCENES.map((scene, idx) => (
                  <button
                    key={scene.id}
                    type="button"
                    role="tab"
                    aria-selected={activeScene === idx}
                    className={activeScene === idx ? "active" : ""}
                    onClick={() => jumpToChapter(idx)}
                  >
                    <span className="scrub-num">{scene.num}</span>
                    <span className="scrub-label">{scene.section}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
