"use client";

import Link from "next/link";
import type { Route } from "next";
import { ArrowRight, BookOpen, Briefcase, Code2, GraduationCap, Keyboard, Layers, Shuffle, Trophy } from "lucide-react";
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
    step: "01 · DISCOVER",
    section: "Knowledge Base",
    title: "เปิดสมุดโน้ตที่จัดระเบียบแล้ว",
    subtitle: "รวบรวมความรู้จาก Notion เป็นบทความอ่านง่าย แบ่งหมวดหมู่และ Series (เช่น SQL → MS-SQL, SQLite, MongoDB) พร้อมโค้ด Python / HTML-JS-CSS และช่องแสดงผลลัพธ์จริง",
    href: "/knowledge",
    cta: "สำรวจ Knowledge Base",
    accentLabel: "บทความ · โค้ด · Series",
  },
  {
    id: "scene-learning",
    step: "02 · LEARN",
    section: "Learning Hub",
    title: "เส้นวาดที่ยกตัวเป็นบทเรียนวิดีโอ",
    subtitle: "เรียนรู้เป็นลำดับผ่านวิดีโอ YouTube คู่คำอธิบาย สูตร และแบบฝึกหัด ครอบคลุมตั้งแต่ชั้น ป.1–ม.6 จนถึงหมวดทักษะการทำงาน (Excel, Google Sheets, Data)",
    href: "/learning",
    cta: "เข้าสู่ Learning Hub",
    accentLabel: "ป.1–ม.6 · ทักษะการทำงาน",
  },
  {
    id: "scene-tools",
    step: "03 · APPLY",
    section: "Web Tools",
    title: "เปลี่ยนความรู้เป็นเครื่องมือที่ใช้ได้จริง",
    subtitle: "รวมเว็บแอปขนาดเล็กที่ทดลองสร้างและใช้งานได้ทันทีในเบราว์เซอร์ — ฝึกพิมพ์ (Typing Tools), สุ่มรายชื่อ/นำเข้า Excel แบบไม่เก็บข้อมูล (Randomizer) และเกมตอบคำถาม (Quiz)",
    href: "/tools",
    cta: "ลองใช้ Web Tools",
    accentLabel: "Typing · Randomizer · Quiz",
  },
  {
    id: "scene-portfolio",
    step: "04 · CREATE",
    section: "Portfolio",
    title: "จากหน้ากระดาษเปล่า สู่ผลงานและเรซูเม่",
    subtitle: "รวบรวมประวัติการทำงาน ทักษะ ใบรับรอง และผลงานคัดสรรด้าน BI/Data, Automation, Web App และงานสร้างสรรค์ พร้อมเรซูเม่ฉบับพร้อมดาวน์โหลด",
    href: "/portfolio",
    cta: "เปิดดู Portfolio & เรซูเม่",
    accentLabel: "Resume · Experience · Projects",
  },
] as const;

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
  const sceneRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const els = sceneRefs.current.filter((el): el is HTMLElement => el !== null);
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
        if (bestIdx >= 0) setActiveScene(bestIdx);
      },
      { threshold: [0.25, 0.5, 0.75], rootMargin: "-15% 0px -25% 0px" },
    );

    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="sketch-home">
      {/* Intro Hero Banner */}
      <section className="sketch-hero">
        <div className="container sketch-hero-inner">
          <div className="sketch-hero-copy">
            <p className="eyebrow">From Sketch to Reality</p>
            <h1>
              Every idea begins with a <em>blank page.</em>
            </h1>
            <p className="hero-copy">
              {siteDescription || `${siteName} — พื้นที่รวมคลังความรู้ บทเรียน เครื่องมือเว็บ และผลงานที่ค่อย ๆ ก่อร่างจากเส้นดินสอบนหน้ากระดาษ`}
            </p>
            <div className="hero-actions">
              <Link className="primary-button" href="/knowledge">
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
              <div><strong>{projectCount}</strong><span>ผลงาน Portfolio</span></div>
            </div>
          </div>

          <div className="sketch-hero-pills" aria-label="ทางลัด 4 หมวดหลัก">
            <Link href="/knowledge" className="sketch-section-pill">
              <BookOpen size={20} />
              <div><strong>Knowledge Base</strong><span>คลังบทความ โค้ด และ Series</span></div>
            </Link>
            <Link href={"/learning" as Route} className="sketch-section-pill">
              <GraduationCap size={20} />
              <div><strong>Learning Hub</strong><span>บทเรียนวิดีโอ ป.1–ม.6 &amp; ทักษะทำงาน</span></div>
            </Link>
            <Link href={"/tools" as Route} className="sketch-section-pill">
              <Keyboard size={20} />
              <div><strong>Web Tools</strong><span>Typing, Randomizer &amp; Quiz</span></div>
            </Link>
            <Link href={"/portfolio" as Route} className="sketch-section-pill">
              <Briefcase size={20} />
              <div><strong>Portfolio</strong><span>เรซูเม่ ประสบการณ์ และผลงาน</span></div>
            </Link>
          </div>
        </div>
      </section>

      {/* Scroll-Driven 4-Scene Book & Pencil Story */}
      <section className="sketch-story container" aria-label="เรื่องราว 4 หมวดหลักของเว็บไซต์">
        <div className="sketch-stage-col">
          <div className={`sketch-stage-card scene-active-${activeScene}`} aria-live="polite">
            <div className="sketch-stage-progress" role="tablist" aria-label="เลือกดูฉาก">
              {SCENES.map((scene, idx) => (
                <button
                  key={scene.id}
                  type="button"
                  role="tab"
                  aria-selected={activeScene === idx}
                  className={activeScene === idx ? "active" : ""}
                  onClick={() => {
                    setActiveScene(idx);
                    sceneRefs.current[idx]?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                >
                  <span>0{idx + 1}</span>
                  <small>{scene.section}</small>
                </button>
              ))}
            </div>

            {/* Recurring Open Book + Pencil SVG Canvas */}
            <div className="sketch-canvas" aria-hidden="true">
              <svg viewBox="0 0 560 390" className="book-pencil-svg" fill="none">
                {/* Soft Paper Desk Shadow */}
                <ellipse cx="280" cy="348" rx="220" ry="18" fill="#E8DFD0" opacity="0.9" />

                {/* Open Book Cover & Spine */}
                <rect x="44" y="56" width="472" height="276" rx="18" fill="#E8DFD0" stroke="#252525" strokeWidth="2.2" />
                <path d="M58 64 H274 C278 64 280 68 280 74 V324 C280 318 274 314 266 314 H58 Z" fill="#FFFDF9" stroke="#252525" strokeWidth="1.8" />
                <path d="M502 64 H286 C282 64 280 68 280 74 V324 C280 318 286 314 294 314 H502 Z" fill="#FFFDF9" stroke="#252525" strokeWidth="1.8" />
                <line x1="280" y1="68" x2="280" y2="324" stroke="#C8BFA9" strokeWidth="2" />

                {/* Subtle Ruled Lines on Left Page */}
                <g opacity="0.28" stroke="#929292" strokeWidth="1">
                  <line x1="82" y1="106" x2="254" y2="106" />
                  <line x1="82" y1="136" x2="254" y2="136" />
                  <line x1="82" y1="166" x2="254" y2="166" />
                  <line x1="82" y1="196" x2="254" y2="196" />
                  <line x1="82" y1="226" x2="254" y2="226" />
                  <line x1="82" y1="256" x2="254" y2="256" />
                </g>

                {/* Scene 1 Layer: Knowledge Base — Article & SQL/Python Code Sketch */}
                <g className={`svg-layer ${activeScene === 0 ? "visible" : ""}`}>
                  <rect x="82" y="92" width="106" height="14" rx="4" fill="#F28C38" />
                  <rect x="82" y="118" width="166" height="8" rx="4" fill="#252525" opacity="0.78" />
                  <rect x="82" y="136" width="144" height="8" rx="4" fill="#252525" opacity="0.45" />
                  <rect x="82" y="160" width="168" height="72" rx="10" fill="#252525" />
                  <text x="96" y="185" fill="#F28C38" fontSize="11" fontFamily="monospace">SELECT * FROM notes</text>
                  <text x="96" y="204" fill="#F7F5F0" fontSize="11" fontFamily="monospace">WHERE topic = &apos;SQL&apos;;</text>
                  <text x="96" y="221" fill="#929292" fontSize="10" fontFamily="monospace">→ 23 lessons in Series</text>
                  {/* Right page: Output table + cards */}
                  <rect x="304" y="92" width="174" height="86" rx="10" fill="#F7F5F0" stroke="#252525" strokeWidth="1.6" />
                  <line x1="304" y1="118" x2="478" y2="118" stroke="#252525" strokeWidth="1.2" />
                  <line x1="366" y1="92" x2="366" y2="178" stroke="#D8CEBC" strokeWidth="1.2" />
                  <text x="316" y="110" fill="#252525" fontSize="10" fontWeight="700">Series</text>
                  <text x="378" y="110" fill="#252525" fontSize="10" fontWeight="700">Status</text>
                  <text x="316" y="138" fill="#252525" fontSize="10">MS-SQL</text>
                  <text x="378" y="138" fill="#F28C38" fontSize="10" fontWeight="700">Published</text>
                  <text x="316" y="162" fill="#252525" fontSize="10">Python</text>
                  <text x="378" y="162" fill="#252525" fontSize="10">Code + Output</text>
                  <rect x="304" y="196" width="80" height="84" rx="10" fill="#E8DFD0" stroke="#252525" strokeWidth="1.5" />
                  <rect x="396" y="196" width="82" height="84" rx="10" fill="#FDEBD7" stroke="#F28C38" strokeWidth="1.5" />
                  <text x="316" y="232" fill="#252525" fontSize="11" fontWeight="700">Private</text>
                  <text x="316" y="250" fill="#6E6A63" fontSize="9.5">บันทึกส่วนตัว</text>
                  <text x="410" y="232" fill="#252525" fontSize="11" fontWeight="700">Public</text>
                  <text x="410" y="250" fill="#6E6A63" fontSize="9.5">SEO / GEO</text>
                </g>

                {/* Scene 2 Layer: Learning Hub — Formula, Coordinate Graph & YouTube Lesson */}
                <g className={`svg-layer ${activeScene === 1 ? "visible" : ""}`}>
                  {/* Left page: Coordinate Axis + Parabola + Triangle */}
                  <line x1="94" y1="248" x2="248" y2="248" stroke="#252525" strokeWidth="1.6" />
                  <line x1="120" y1="96" x2="120" y2="268" stroke="#252525" strokeWidth="1.6" />
                  <path d="M98 238 Q166 96 240 226" stroke="#F28C38" strokeWidth="3" fill="none" strokeLinecap="round" />
                  <circle cx="168" cy="164" r="5" fill="#F28C38" />
                  <text x="132" y="114" fill="#252525" fontSize="13" fontWeight="700">y = ax² + bx + c</text>
                  <polygon points="104,288 156,288 156,256" fill="#FDEBD7" stroke="#252525" strokeWidth="1.5" />
                  <text x="166" y="284" fill="#6E6A63" fontSize="11">a² + b² = c²</text>
                  {/* Right page: Lifted Video Lesson Card */}
                  <g className="svg-float-card">
                    <rect x="304" y="92" width="174" height="106" rx="12" fill="#252525" />
                    <circle cx="391" cy="145" r="22" fill="#F28C38" />
                    <polygon points="385,135 403,145 385,155" fill="#FFFDF9" />
                    <text x="318" y="186" fill="#E8DFD0" fontSize="9.5">YouTube Lesson · ป.1–ม.6 &amp; Skills</text>
                  </g>
                  <rect x="304" y="214" width="174" height="28" rx="7" fill="#E8DFD0" />
                  <text x="316" y="232" fill="#252525" fontSize="10.5" fontWeight="600">บทที่ 1 · คำอธิบาย + ตัวอย่างโจทย์</text>
                  <rect x="304" y="250" width="174" height="28" rx="7" fill="#F7F5F0" stroke="#E2D9C8" strokeWidth="1.2" />
                  <text x="316" y="268" fill="#6E6A63" fontSize="10.5">Excel &amp; Google Sheets Skill Track</text>
                </g>

                {/* Scene 3 Layer: Web Tools — Keyboard, Randomizer Wheel, Quiz Card */}
                <g className={`svg-layer ${activeScene === 2 ? "visible" : ""}`}>
                  {/* Left page: Keyboard sketch */}
                  <rect x="82" y="102" width="170" height="84" rx="12" fill="#F7F5F0" stroke="#252525" strokeWidth="1.8" />
                  <g fill="#E8DFD0" stroke="#252525" strokeWidth="1">
                    <rect x="94" y="116" width="22" height="16" rx="3" />
                    <rect x="122" y="116" width="22" height="16" rx="3" />
                    <rect x="150" y="116" width="22" height="16" rx="3" fill="#F28C38" />
                    <rect x="178" y="116" width="22" height="16" rx="3" />
                    <rect x="206" y="116" width="34" height="16" rx="3" />
                    <rect x="94" y="140" width="30" height="16" rx="3" />
                    <rect x="130" y="140" width="66" height="16" rx="3" />
                    <rect x="202" y="140" width="38" height="16" rx="3" />
                  </g>
                  <text x="94" y="176" fill="#252525" fontSize="10" fontWeight="700">Typing Tools · WPM &amp; Accuracy</text>
                  {/* Quiz Card */}
                  <rect x="82" y="204" width="170" height="84" rx="12" fill="#252525" />
                  <text x="96" y="228" fill="#F28C38" fontSize="10" fontWeight="700">QUIZ · 01:00 · 10 PTS</text>
                  <text x="96" y="250" fill="#FFFDF9" fontSize="11">Category Quiz Challenge</text>
                  <rect x="96" y="262" width="64" height="14" rx="4" fill="#F28C38" />
                  <rect x="168" y="262" width="64" height="14" rx="4" fill="#464646" />
                  {/* Right page: Randomizer Wheel */}
                  <circle cx="390" cy="176" r="64" fill="#F7F5F0" stroke="#252525" strokeWidth="2" />
                  <path d="M390 176 L390 112 A64 64 0 0 1 445 144 Z" fill="#F28C38" />
                  <path d="M390 176 L445 144 A64 64 0 0 1 445 208 Z" fill="#E8DFD0" />
                  <path d="M390 176 L445 208 A64 64 0 0 1 390 240 Z" fill="#FDEBD7" />
                  <circle cx="390" cy="176" r="14" fill="#252525" />
                  <polygon points="390,100 383,116 397,116" fill="#252525" />
                  <text x="326" y="266" fill="#252525" fontSize="11" fontWeight="700">Randomizer · Browser-only Excel</text>
                </g>

                {/* Scene 4 Layer: Portfolio & Resume Showcase Board */}
                <g className={`svg-layer ${activeScene === 3 ? "visible" : ""}`}>
                  {/* Left page: Portrait & Resume Card */}
                  <rect x="84" y="92" width="166" height="196" rx="12" fill="#F7F5F0" stroke="#252525" strokeWidth="1.8" />
                  <circle cx="167" cy="142" r="28" fill="#E8DFD0" stroke="#F28C38" strokeWidth="2.5" />
                  <circle cx="167" cy="134" r="9" fill="#252525" />
                  <path d="M149 160 C154 148 180 148 185 160" fill="#252525" />
                  <rect x="114" y="184" width="106" height="10" rx="5" fill="#252525" />
                  <rect x="128" y="202" width="78" height="7" rx="3.5" fill="#929292" />
                  <rect x="102" y="226" width="130" height="18" rx="6" fill="#FDEBD7" stroke="#F28C38" strokeWidth="1.2" />
                  <text x="126" y="239" fill="#252525" fontSize="9.5" fontWeight="700">BI · Data · Full-Stack</text>
                  <rect x="102" y="254" width="130" height="20" rx="6" fill="#252525" />
                  <text x="124" y="268" fill="#FFFDF9" fontSize="9.5" fontWeight="700">Download Resume PDF</text>
                  {/* Right page: Project Board */}
                  <rect x="304" y="92" width="174" height="56" rx="10" fill="#FDEBD7" stroke="#F28C38" strokeWidth="1.5" />
                  <text x="318" y="116" fill="#252525" fontSize="11" fontWeight="700">BI &amp; Data Dashboards</text>
                  <text x="318" y="134" fill="#6E6A63" fontSize="9.5">Power BI · SQL · Analytics</text>
                  <rect x="304" y="160" width="174" height="56" rx="10" fill="#E8DFD0" stroke="#252525" strokeWidth="1.4" />
                  <text x="318" y="184" fill="#252525" fontSize="11" fontWeight="700">Apps Script &amp; Automation</text>
                  <text x="318" y="202" fill="#6E6A63" fontSize="9.5">Google Workspace · Workflows</text>
                  <rect x="304" y="228" width="174" height="56" rx="10" fill="#F7F5F0" stroke="#252525" strokeWidth="1.4" />
                  <text x="318" y="252" fill="#252525" fontSize="11" fontWeight="700">Web, Game &amp; 3D Creations</text>
                  <text x="318" y="270" fill="#6E6A63" fontSize="9.5">Next.js · Interactive Tools</text>
                </g>

                {/* Recurring Pencil Motif — smoothly shifts across scenes */}
                <g className={`sketch-pencil pencil-pos-${activeScene}`}>
                  <g transform="rotate(-32)">
                    <rect x="0" y="0" width="112" height="16" rx="3" fill="#F28C38" stroke="#252525" strokeWidth="1.8" />
                    <rect x="94" y="0" width="18" height="16" rx="2" fill="#E8DFD0" stroke="#252525" strokeWidth="1.6" />
                    <polygon points="0,0 -22,8 0,16" fill="#F7F5F0" stroke="#252525" strokeWidth="1.8" />
                    <polygon points="-14,5 -22,8 -14,11" fill="#252525" />
                  </g>
                </g>
              </svg>
            </div>

            <div className="sketch-stage-footer">
              <span className="pill">{SCENES[activeScene].step}</span>
              <Link className="text-link" href={SCENES[activeScene].href as Route}>
                {SCENES[activeScene].cta} →
              </Link>
            </div>
          </div>
        </div>

        {/* 4 Scrollable Narrative Cards */}
        <div className="sketch-steps-col">
          {SCENES.map((scene, idx) => (
            <article
              key={scene.id}
              id={scene.id}
              ref={(el) => { sceneRefs.current[idx] = el; }}
              className={`sketch-scene-card ${activeScene === idx ? "is-active" : ""}`}
            >
              <span className="eyebrow">{scene.step}</span>
              <h2>{scene.section}</h2>
              <h3>{scene.title}</h3>
              <p>{scene.subtitle}</p>

              {idx === 0 && categories.length > 0 && (
                <div className="sketch-mini-chips">
                  {categories.slice(0, 6).map((cat) => (
                    <Link key={cat.slug} href={`/knowledge?category=${cat.slug}` as Route} className="tag">
                      {cat.name} ({cat.count})
                    </Link>
                  ))}
                </div>
              )}

              {idx === 1 && (
                <div className="sketch-mini-chips">
                  <Link href={"/learning?track=PRIMARY" as Route} className="tag">ประถม ป.1–ป.6</Link>
                  <Link href={"/learning?track=LOWER_SECONDARY" as Route} className="tag">ม.ต้น ม.1–ม.3</Link>
                  <Link href={"/learning?track=UPPER_SECONDARY" as Route} className="tag">ม.ปลาย ม.4–ม.6</Link>
                  <Link href={"/learning?track=WORK_SKILLS" as Route} className="tag">ทักษะการทำงาน (Excel / Sheets)</Link>
                </div>
              )}

              {idx === 2 && (
                <div className="sketch-mini-chips">
                  <Link href={"/tools/typing" as Route} className="tag"><Keyboard size={12} /> Typing Tools</Link>
                  <Link href={"/tools/randomizer" as Route} className="tag"><Shuffle size={12} /> Randomizer</Link>
                  <Link href={"/tools/quiz-games" as Route} className="tag"><Trophy size={12} /> Quiz &amp; Games</Link>
                </div>
              )}

              {idx === 3 && (
                <div className="sketch-mini-chips">
                  <Link href={"/portfolio" as Route} className="tag"><Briefcase size={12} /> Portfolio Showcase</Link>
                  <Link href={"/resume" as Route} className="tag"><Layers size={12} /> Resume / PDF</Link>
                  <Link href={"/contact" as Route} className="tag"><Code2 size={12} /> Contact</Link>
                </div>
              )}

              <div className="sketch-scene-cta">
                <Link className="primary-button" href={scene.href as Route}>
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
