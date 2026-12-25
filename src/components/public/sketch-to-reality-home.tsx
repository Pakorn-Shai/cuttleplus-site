"use client";

import Link from "next/link";
import type { Route } from "next";
import { ArrowDown, ArrowRight, BookOpen, Briefcase, Code2, GraduationCap, Keyboard, Layers, Shuffle, Trophy } from "lucide-react";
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
    section: "Knowledge Base",
    title: "เปิดสมุดโน้ตที่จัดระเบียบจากความคิดจริง",
    subtitle: "รวบรวมความรู้จาก Notion เป็นบทความอ่านง่าย แบ่งหมวดหมู่และ Series (เช่น SQL → MS-SQL, SQLite, MongoDB) พร้อมโค้ด Python / HTML-JS-CSS และช่องแสดงผลลัพธ์จริง",
    href: "/knowledge",
    cta: "สำรวจ Knowledge Base",
    accentLabel: "บทความ · โค้ด + Output · Series",
  },
  {
    id: "scene-learning",
    num: "02",
    step: "LEARN",
    section: "Learning Hub",
    title: "เส้นดินสอที่ยกตัวเป็นบทเรียนวิดีโอ",
    subtitle: "เรียนรู้เป็นลำดับผ่านวิดีโอ YouTube คู่คำอธิบาย สูตร และตัวอย่างโจทย์ ครอบคลุมตั้งแต่ชั้น ป.1–ม.6 จนถึงหมวดทักษะการทำงาน (Excel, Google Sheets, Data)",
    href: "/learning",
    cta: "เข้าสู่ Learning Hub",
    accentLabel: "ป.1–ม.6 · ทักษะการทำงานและเทคโนโลยี",
  },
  {
    id: "scene-tools",
    num: "03",
    step: "APPLY",
    section: "Web Tools",
    title: "เปลี่ยนความรู้เป็นเครื่องมือที่ใช้ได้ทันที",
    subtitle: "รวมเว็บแอปขนาดเล็กที่ทดลองสร้างและใช้งานได้ทันทีในเบราว์เซอร์ — ฝึกพิมพ์ (Typing Tools), สุ่มรายชื่อ/นำเข้า Excel แบบไม่เก็บข้อมูล (Randomizer) และเกมตอบคำถาม (Quiz)",
    href: "/tools",
    cta: "ลองใช้ Web Tools",
    accentLabel: "Typing · Privacy Randomizer · Quiz",
  },
  {
    id: "scene-portfolio",
    num: "04",
    step: "CREATE",
    section: "Portfolio",
    title: "จากหน้ากระดาษเปล่า สู่ผลงานและเรซูเม่",
    subtitle: "รวบรวมประวัติการทำงาน ทักษะ ใบรับรอง และผลงานคัดสรรด้าน Data/BI, Automation, Web App และงานสร้างสรรค์ พร้อมเรซูเม่ฉบับพิมพ์เป็น PDF",
    href: "/portfolio",
    cta: "เปิดดู Portfolio & เรซูเม่",
    accentLabel: "Resume · Experience · Projects",
  },
] as const;

const PENCIL_WAYPOINTS = [
  { x: 222, y: 205, rot: -16 },
  { x: 185, y: 152, rot: -28 },
  { x: 315, y: 215, rot: -8 },
  { x: 372, y: 162, rot: -22 },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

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
  const storyWrapRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const heroArtRef = useRef<HTMLDivElement | null>(null);
  const sceneRefs = useRef<(HTMLElement | null)[]>([]);

  // Subtle pointer tilt on hero sketchbook focal piece (compositor-only)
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

  // Continuous scroll-scrubbed storybook motion (zero React re-render per scroll pixel)
  useEffect(() => {
    const wrap = storyWrapRef.current;
    const stage = stageRef.current;
    if (!wrap || !stage) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;

    const update = () => {
      rafId = 0;
      const rect = wrap.getBoundingClientRect();
      const scrollable = Math.max(1, rect.height - window.innerHeight * 0.72);
      const raw = clamp((-rect.top + window.innerHeight * 0.14) / scrollable, 0, 1);
      const continuous = raw * (SCENES.length - 1); // 0..3
      const idx = Math.floor(continuous);
      const nextIdx = Math.min(SCENES.length - 1, idx + 1);
      const localT = continuous - idx;
      const nearest = Math.round(continuous);

      setActiveScene((prev) => (prev === nearest ? prev : nearest));

      if (reduced) {
        stage.style.setProperty("--story-progress", `${(raw * 100).toFixed(1)}%`);
        return;
      }

      // Smoothly interpolate drafting pencil coordinates & organic writing sway
      const pA = PENCIL_WAYPOINTS[idx];
      const pB = PENCIL_WAYPOINTS[nextIdx];
      const swayX = Math.sin(continuous * Math.PI * 2) * 14;
      const swayY = Math.cos(continuous * Math.PI * 2) * 8;
      const px = lerp(pA.x, pB.x, localT) + swayX;
      const py = lerp(pA.y, pB.y, localT) + swayY;
      const prot = lerp(pA.rot, pB.rot, localT) + Math.sin(continuous * Math.PI * 4) * 4;

      // Gentle 3D book perspective rock + page-turn flap between chapters
      const bookRx = 4 - Math.sin(raw * Math.PI) * 3.5;
      const bookRy = Math.sin(continuous * Math.PI) * 5.5;
      // Page turn triggers smoothly across the middle of each chapter transition
      const turnProgress = localT > 0.15 && localT < 0.85 ? (localT - 0.15) / 0.7 : localT >= 0.85 ? 1 : 0;
      const turnDeg = -turnProgress * 180;
      const turnOpacity = Math.sin(turnProgress * Math.PI) * 0.92;

      // Ink draw offset (0 = fully drawn at chapter center, 1 = retracted at boundary)
      const distFromCenter = Math.abs(continuous - nearest);
      const drawOffset = clamp(distFromCenter * 1.4, 0, 1);

      stage.style.setProperty("--story-progress", `${(raw * 100).toFixed(1)}%`);
      stage.style.setProperty("--pencil-x", `${px.toFixed(1)}px`);
      stage.style.setProperty("--pencil-y", `${py.toFixed(1)}px`);
      stage.style.setProperty("--pencil-rot", `${prot.toFixed(1)}deg`);
      stage.style.setProperty("--book-rx", `${bookRx.toFixed(2)}deg`);
      stage.style.setProperty("--book-ry", `${bookRy.toFixed(2)}deg`);
      stage.style.setProperty("--turn-deg", `${turnDeg.toFixed(1)}deg`);
      stage.style.setProperty("--turn-opacity", `${turnOpacity.toFixed(3)}`);
      stage.style.setProperty("--ink-draw", `${drawOffset.toFixed(3)}`);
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

  const scrollToChapter = (idx: number) => {
    setActiveScene(idx);
    sceneRefs.current[idx]?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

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
                {siteDescription || `${siteName} — พื้นที่รวมคลังความรู้ บทเรียนวิดีโอ เครื่องมือเว็บ และพอร์ตโฟลิโอที่ค่อย ๆ ก่อร่างจากเส้นดินสอบนหน้ากระดาษ`}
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

                {/* Live Animated Ink Blueprint SVG */}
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

                {/* Tactile Editorial Chapter Index */}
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

          <button
            type="button"
            className="hero-scroll-cue"
            onClick={() => scrollToChapter(0)}
          >
            <span>เลื่อนลงเพื่อเปิดสมุดเรื่องราวทั้ง 4 หมวด</span>
            <ArrowDown size={15} />
          </button>
        </div>
      </section>

      {/* Scroll-Scrubbed 4-Scene Book & Pencil Story */}
      <section className="sketch-story container" ref={storyWrapRef} aria-label="เรื่องราว 4 หมวดหลักของเว็บไซต์">
        <div className="sketch-stage-col">
          <div className={`sketch-stage-card scene-active-${activeScene}`} ref={stageRef} aria-live="polite">
            {/* Continuous Progress Bar */}
            <div className="sketch-stage-meter" aria-hidden="true">
              <div className="sketch-stage-meter-fill" />
            </div>

            <div className="sketch-stage-progress" role="tablist" aria-label="เลือกดูฉาก">
              {SCENES.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={activeScene === idx}
                  className={activeScene === idx ? "active" : ""}
                  onClick={() => scrollToChapter(idx)}
                >
                  <span>{scene.num}</span>
                  <small>{scene.section}</small>
                </button>
              ))}
            </div>

            {/* 3D Perspective Open Book + Page-Turn Leaf + Scroll-Scrubbed Pencil */}
            <div className="sketch-canvas-3d" aria-hidden="true">
              <div className="sketch-book-rig">
                {/* Animated translucent page-turn leaf */}
                <div className="sketch-page-turn-leaf" />

                <svg viewBox="0 0 560 390" className="book-pencil-svg" fill="none">
                  {/* Soft Desk Shadow */}
                  <ellipse cx="280" cy="348" rx="224" ry="18" fill="var(--surface-2)" opacity="0.92" />

                  {/* Open Book Cover & Spine */}
                  <rect x="44" y="56" width="472" height="276" rx="18" fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="2.2" />
                  <path d="M58 64 H274 C278 64 280 68 280 74 V324 C280 318 274 314 266 314 H58 Z" fill="var(--surface-soft)" stroke="var(--ink)" strokeWidth="1.8" />
                  <path d="M502 64 H286 C282 64 280 68 280 74 V324 C280 318 286 314 294 314 H502 Z" fill="var(--surface-soft)" stroke="var(--ink)" strokeWidth="1.8" />
                  <line x1="280" y1="68" x2="280" y2="324" stroke="var(--line)" strokeWidth="2.4" />

                  {/* Subtle Ruled Notebook Lines */}
                  <g opacity="0.32" stroke="var(--muted)" strokeWidth="1">
                    <line x1="82" y1="106" x2="254" y2="106" />
                    <line x1="82" y1="136" x2="254" y2="136" />
                    <line x1="82" y1="166" x2="254" y2="166" />
                    <line x1="82" y1="196" x2="254" y2="196" />
                    <line x1="82" y1="226" x2="254" y2="226" />
                    <line x1="82" y1="256" x2="254" y2="256" />
                  </g>

                  {/* Scene 1: Knowledge Base */}
                  <g className={`svg-layer ${activeScene === 0 ? "visible" : ""}`}>
                    <rect x="82" y="92" width="106" height="14" rx="4" fill="var(--accent)" />
                    <rect x="82" y="118" width="166" height="8" rx="4" fill="var(--ink)" opacity="0.78" />
                    <rect x="82" y="136" width="144" height="8" rx="4" fill="var(--ink)" opacity="0.42" />
                    <rect className="svg-lifted-tile" x="82" y="160" width="168" height="72" rx="10" fill="#232220" />
                    <text x="96" y="185" fill="var(--accent)" fontSize="11" fontFamily="monospace">SELECT * FROM notes</text>
                    <text x="96" y="204" fill="#F7F5F0" fontSize="11" fontFamily="monospace">WHERE series = &apos;SQL&apos;;</text>
                    <text x="96" y="221" fill="#A8A29A" fontSize="10" fontFamily="monospace">→ Output &amp; Live Preview</text>
                    <rect className="svg-draw-rect" x="304" y="92" width="174" height="86" rx="10" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.6" />
                    <line x1="304" y1="118" x2="478" y2="118" stroke="var(--ink)" strokeWidth="1.2" />
                    <line x1="366" y1="92" x2="366" y2="178" stroke="var(--line)" strokeWidth="1.2" />
                    <text x="316" y="110" fill="var(--ink)" fontSize="10" fontWeight="700">Series</text>
                    <text x="378" y="110" fill="var(--ink)" fontSize="10" fontWeight="700">Format</text>
                    <text x="316" y="138" fill="var(--ink)" fontSize="10">MS-SQL</text>
                    <text x="378" y="138" fill="var(--accent)" fontSize="10" fontWeight="700">Query + Table</text>
                    <text x="316" y="162" fill="var(--ink)" fontSize="10">Python</text>
                    <text x="378" y="162" fill="var(--ink)" fontSize="10">Code + Output</text>
                    <rect x="304" y="196" width="80" height="84" rx="10" fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="1.5" />
                    <rect x="396" y="196" width="82" height="84" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.5" />
                    <text x="316" y="232" fill="var(--ink)" fontSize="11" fontWeight="700">Private</text>
                    <text x="316" y="250" fill="var(--muted)" fontSize="9.5">บันทึกส่วนตัว</text>
                    <text x="410" y="232" fill="var(--ink)" fontSize="11" fontWeight="700">Public</text>
                    <text x="410" y="250" fill="var(--muted)" fontSize="9.5">SEO / GEO</text>
                  </g>

                  {/* Scene 2: Learning Hub */}
                  <g className={`svg-layer ${activeScene === 1 ? "visible" : ""}`}>
                    <line x1="94" y1="248" x2="248" y2="248" stroke="var(--ink)" strokeWidth="1.6" />
                    <line x1="120" y1="96" x2="120" y2="268" stroke="var(--ink)" strokeWidth="1.6" />
                    <path className="svg-draw-curve" d="M98 238 Q166 96 240 226" stroke="var(--accent)" strokeWidth="3.2" fill="none" strokeLinecap="round" />
                    <circle cx="168" cy="164" r="5.5" fill="var(--accent)" />
                    <text x="132" y="114" fill="var(--ink)" fontSize="13" fontWeight="700">y = ax² + bx + c</text>
                    <polygon points="104,288 156,288 156,256" fill="var(--accent-soft)" stroke="var(--ink)" strokeWidth="1.5" />
                    <text x="166" y="284" fill="var(--muted)" fontSize="11">a² + b² = c²</text>
                    <g className="svg-lifted-tile">
                      <rect x="304" y="92" width="174" height="106" rx="12" fill="#232220" />
                      <circle cx="391" cy="145" r="22" fill="var(--accent)" />
                      <polygon points="385,135 403,145 385,155" fill="#FFFDF9" />
                      <text x="318" y="186" fill="#E8DFD0" fontSize="9.5">YouTube Lesson · ป.1–ม.6 &amp; Skills</text>
                    </g>
                    <rect x="304" y="214" width="174" height="28" rx="7" fill="var(--surface-2)" />
                    <text x="316" y="232" fill="var(--ink)" fontSize="10.5" fontWeight="600">บทที่ 1 · คำอธิบาย + ตัวอย่างโจทย์</text>
                    <rect x="304" y="250" width="174" height="28" rx="7" fill="var(--surface)" stroke="var(--line)" strokeWidth="1.2" />
                    <text x="316" y="268" fill="var(--muted)" fontSize="10.5">Excel &amp; Google Sheets Skill Track</text>
                  </g>

                  {/* Scene 3: Web Tools */}
                  <g className={`svg-layer ${activeScene === 2 ? "visible" : ""}`}>
                    <rect x="82" y="102" width="170" height="84" rx="12" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.8" />
                    <g fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="1">
                      <rect x="94" y="116" width="22" height="16" rx="3" />
                      <rect x="122" y="116" width="22" height="16" rx="3" />
                      <rect x="150" y="116" width="22" height="16" rx="3" fill="var(--accent)" />
                      <rect x="178" y="116" width="22" height="16" rx="3" />
                      <rect x="206" y="116" width="32" height="16" rx="3" />
                      <rect x="94" y="140" width="28" height="16" rx="3" />
                      <rect x="128" y="140" width="22" height="16" rx="3" />
                      <rect x="156" y="140" width="22" height="16" rx="3" />
                      <rect x="184" y="140" width="54" height="16" rx="3" />
                      <rect x="116" y="162" width="96" height="14" rx="3" fill="var(--accent-soft)" />
                    </g>
                    <text x="86" y="210" fill="var(--ink)" fontSize="11" fontWeight="700">Typing Lab · WPM &amp; Accuracy</text>
                    <rect x="82" y="226" width="170" height="58" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.4" />
                    <text x="96" y="250" fill="var(--ink)" fontSize="11" fontWeight="700">Quiz Challenge</text>
                    <text x="96" y="269" fill="var(--muted)" fontSize="10">จับเวลา · คะแนน · จัดอันดับ</text>
                    <g className="svg-lifted-tile">
                      <circle cx="390" cy="176" r="68" fill="var(--surface)" stroke="var(--ink)" strokeWidth="2" />
                      <path d="M390 176 L390 108 A68 68 0 0 1 458 176 Z" fill="var(--accent)" opacity="0.88" />
                      <path d="M390 176 L458 176 A68 68 0 0 1 390 244 Z" fill="var(--surface-2)" />
                      <path d="M390 176 L390 244 A68 68 0 0 1 322 176 Z" fill="var(--accent-soft)" />
                      <circle cx="390" cy="176" r="14" fill="var(--ink)" />
                      <polygon points="390,94 382,110 398,110" fill="var(--ink)" />
                    </g>
                    <text x="326" y="274" fill="var(--ink)" fontSize="10.5" fontWeight="700">Randomizer · Excel 100% Local</text>
                  </g>

                  {/* Scene 4: Portfolio */}
                  <g className={`svg-layer ${activeScene === 3 ? "visible" : ""}`}>
                    <rect x="82" y="96" width="168" height="190" rx="14" fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="1.8" />
                    <circle cx="166" cy="156" r="30" fill="var(--surface-soft)" stroke="var(--ink)" strokeWidth="1.8" />
                    <path d="M124 236 C128 202 204 202 208 236" fill="var(--surface-soft)" stroke="var(--ink)" strokeWidth="1.8" />
                    <rect x="108" y="252" width="116" height="16" rx="6" fill="var(--accent)" />
                    <text x="130" y="264" fill="#FFFDF9" fontSize="9.5" fontWeight="700">Online Resume</text>
                    <rect className="svg-lifted-tile" x="304" y="96" width="174" height="58" rx="10" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.5" />
                    <text x="318" y="120" fill="var(--accent)" fontSize="10" fontWeight="800">EXPERIENCE</text>
                    <text x="318" y="140" fill="var(--ink)" fontSize="11" fontWeight="700">BI · Data · Automation</text>
                    <rect x="304" y="166" width="174" height="54" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.4" />
                    <text x="318" y="188" fill="var(--ink)" fontSize="10.5" fontWeight="700">Selected Projects</text>
                    <text x="318" y="206" fill="var(--muted)" fontSize="9.5">Case Studies · Live Demo · GitHub</text>
                    <rect x="304" y="232" width="174" height="54" rx="10" fill="#232220" />
                    <text x="318" y="255" fill="var(--accent)" fontSize="10.5" fontWeight="700">Scroll-Changing Backdrop</text>
                    <text x="318" y="272" fill="#E8DFD0" fontSize="9.5">Downloadable Resume PDF</text>
                  </g>

                  {/* Continuous Scroll-Scrubbed Drafting Pencil */}
                  <g className="sketch-pencil-dynamic">
                    <g transform="rotate(-34)">
                      <rect x="0" y="-8" width="112" height="16" rx="4" fill="var(--accent)" stroke="var(--ink)" strokeWidth="1.8" />
                      <line x1="12" y1="-2.5" x2="102" y2="-2.5" stroke="#FFFDF9" strokeWidth="1.2" opacity="0.6" />
                      <rect x="112" y="-8" width="14" height="16" rx="2" fill="var(--surface-2)" stroke="var(--ink)" strokeWidth="1.6" />
                      <rect x="126" y="-8" width="12" height="16" rx="4" fill="#D97A54" stroke="var(--ink)" strokeWidth="1.6" />
                      <polygon points="0,-8 -24,0 0,8" fill="#F2D7B6" stroke="var(--ink)" strokeWidth="1.8" />
                      <polygon points="-16,-2.8 -24,0 -16,2.8" fill="var(--ink)" />
                    </g>
                  </g>
                </svg>
              </div>
            </div>

            <div className="sketch-stage-footer">
              <span className="pill">{SCENES[activeScene].num} · {SCENES[activeScene].accentLabel}</span>
              <Link href={SCENES[activeScene].href as Route} className="text-link">
                {SCENES[activeScene].cta} →
              </Link>
            </div>
          </div>
        </div>

        {/* Right: Editorial Story Sheets */}
        <div className="sketch-steps-col">
          {SCENES.map((scene, idx) => (
            <article
              key={scene.id}
              ref={(el) => { sceneRefs.current[idx] = el; }}
              className={`sketch-scene-card reveal-on-scroll ${activeScene === idx ? "is-active" : ""}`}
              onMouseEnter={() => setActiveScene(idx)}
            >
              <span className="scene-watermark" aria-hidden="true">{scene.num}</span>
              <p className="eyebrow">{scene.num} · {scene.step}</p>
              <h2>{scene.section}</h2>
              <h3>{scene.title}</h3>
              <p>{scene.subtitle}</p>

              {idx === 0 && categories.length > 0 && (
                <div className="sketch-mini-chips">
                  {categories.slice(0, 5).map((cat) => (
                    <Link key={cat.slug} href={`/categories/${cat.slug}` as Route} className="tag">
                      {cat.name} ({cat.count})
                    </Link>
                  ))}
                </div>
              )}

              {idx === 1 && (
                <div className="sketch-mini-chips">
                  <span className="tag">ประถม ป.1–ป.6</span>
                  <span className="tag">มัธยมต้น ม.1–ม.3</span>
                  <span className="tag">มัธยมปลาย ม.4–ม.6</span>
                  <span className="tag">ทักษะการทำงาน (Excel / Sheets)</span>
                </div>
              )}

              {idx === 2 && (
                <div className="sketch-mini-chips">
                  <Link href={"/tools/typing" as Route} className="tag"><Keyboard size={12} /> Typing Lab</Link>
                  <Link href={"/tools/randomizer" as Route} className="tag"><Shuffle size={12} /> Randomizer</Link>
                  <Link href={"/tools/quiz-games" as Route} className="tag"><Trophy size={12} /> Quiz Games</Link>
                </div>
              )}

              {idx === 3 && (
                <div className="sketch-mini-chips">
                  <span className="tag"><Code2 size={12} /> Data &amp; BI</span>
                  <span className="tag"><Layers size={12} /> Automation</span>
                  <Link href={"/resume" as Route} className="tag"><Briefcase size={12} /> Resume PDF</Link>
                </div>
              )}

              <div className="sketch-scene-cta">
                <Link href={scene.href as Route} className="primary-button button-magnetic">
                  {scene.cta} <ArrowRight size={15} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
