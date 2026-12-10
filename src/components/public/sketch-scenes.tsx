import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ArticleCardContent } from "@/core/content/types";
import { KnowledgeCard } from "./knowledge-card";

type Destination = { label: string; url: "/knowledge" | "/learning" | "/tools" | "/portfolio"; visible: boolean };

const scenes = [
  { label: "Knowledge", description: "เปิดหน้ากระดาษไปสู่บทความ คู่มือ และตัวอย่างที่นำไปใช้ได้จริง", action: "สำรวจคลังความรู้", step: "01 · DISCOVER" },
  { label: "Learning", description: "ต่อยอดความรู้ผ่านบทเรียนคณิตศาสตร์ วิดีโอ และคำอธิบายทีละขั้น", action: "สำรวจบทเรียน", step: "02 · LEARN" },
  { label: "Tools", description: "นำสิ่งที่เรียนรู้ไปใช้กับเครื่องมือฝึกพิมพ์ สุ่มข้อมูล และแบบทดสอบ", action: "เลือกเครื่องมือ", step: "03 · APPLY" },
  { label: "Portfolio", description: "ปิดท้ายด้วยผลงาน ประสบการณ์ และสิ่งที่สร้างขึ้นจากความรู้", action: "ชมผลงาน", step: "04 · CREATE" },
] as const;

function BookIllustration({ scene }: { scene: number }) {
  return <svg className="sketch-svg" viewBox="0 0 520 300" aria-hidden="true">
    <ellipse cx="260" cy="256" rx="180" ry="16" fill="#252525" opacity=".08" />
    <path d="M58 91 Q155 63 258 96 Q363 64 462 91 L477 236 Q360 211 258 245 Q153 211 43 236Z" fill="#C2AA8E" stroke="#756551" strokeWidth="2" />
    {scene === 0 && <path d="M47 224 Q153 198 258 232 Q366 195 473 222 L477 236 Q360 211 258 245 Q153 211 43 236Z" fill="#B48B62" stroke="#756551" strokeWidth="1.5" />}
    <path d="M66 78 Q150 53 258 87 Q369 53 454 78 L468 222 Q366 198 258 235 Q151 198 52 222Z" fill="#FFFDF8" stroke="#756551" strokeWidth="2" />
    <path d="M66 78 Q150 53 258 87 L258 235 Q151 198 52 222Z" fill="#F6F0E7" />
    <path d="M258 88V233 M52 222 Q151 198 258 235 Q366 198 468 222" stroke="#756551" fill="none" strokeWidth="1.5" />
    <path d="M233 100 Q159 81 92 94 M230 113 Q155 95 92 109 M229 126 Q157 110 92 122 M230 191 Q152 174 80 191" stroke="#D9CBBB" fill="none" strokeWidth="1.6" strokeLinecap="round" />
    {scene === 0 && <g className="sketch-ink">
      <path d="M103 146 Q166 133 220 150 M101 160 Q154 149 201 161 M100 174 Q137 165 170 169" />
      <path d="M288 111 L414 97 L421 182 L290 198Z M302 132 L385 119 M303 148 L397 136 M303 165 L372 156" />
      <path className="sketch-accent" d="M306 178L348 170" />
    </g>}
    {scene === 1 && <g className="sketch-ink">
      <path d="M97 179 L120 139 L164 172 Z M119 140 L119 175 M282 183 L417 166 M310 193V103 M297 172 Q327 178 346 150 T404 112" />
      <path className="sketch-accent" d="M343 151L351 151 M347 147L347 155" />
      <text x="109" y="155" transform="rotate(-6 109 155)">x</text>
      <text x="369" y="119" transform="rotate(-6 369 119)">y = x²</text>
    </g>}
    {scene === 2 && <g className="sketch-ink">
      <path d="M94 146 L223 139 L232 184 L90 188 Z M104 157L216 153 M102 170L222 165 M116 151L117 178 M139 149L140 177 M162 148L163 176 M186 146L188 175 M208 145L210 174" />
      <circle cx="336" cy="149" r="35" /><path d="M336 114V184 M301 149H371 M311 124L361 174" />
      <path className="sketch-accent" d="M337 149L366 127" />
      <path d="M396 125 L420 122 L424 166 L400 169Z M403 136L415 134 M405 146L414 144" />
    </g>}
    {scene === 3 && <g className="sketch-ink">
      <path d="M95 143 L215 136 L218 185 L91 192Z M108 156L157 151 M107 171L185 164" />
      <circle cx="321" cy="130" r="13" /><path d="M298 163 Q321 137 345 160 M368 117L417 109 M368 133L420 125 M370 148L417 140 M289 187L425 168" />
      <path className="sketch-accent" d="M298 105L353 97" />
    </g>}
    {scene === 0 && <g className="sketch-cover">
      <path d="M66 78 Q150 54 258 87 L258 235 Q151 198 52 222Z" fill="#E8DFD0" stroke="#756551" strokeWidth="2" />
      <path d="M86 111 Q157 90 226 111 M83 125 Q151 105 226 125 M81 139 Q149 120 226 139" fill="none" stroke="#C2AA8E" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M149 174 Q163 158 177 174 Q191 158 205 174 L205 190 L149 190Z" fill="none" stroke="#F28C38" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </g>}
    <g className="sketch-pencil" transform="translate(326 209) rotate(-22)">
      <path d="M0 0 L25 -8 L147 -8 Q155 -8 155 0 Q155 8 147 8 L25 8Z" fill="#F28C38" stroke="#6E4E37" strokeWidth="1.4" />
      <path d="M0 0 L25 -8 L25 8Z" fill="#E7C49D" stroke="#6E4E37" strokeWidth="1.3" />
      <path d="M0 0 L7 -2.4 L7 2.4Z" fill="#252525" />
      <path d="M27 -3H136 M27 3H136 M137 -8V8" stroke="#AC5A20" strokeWidth="1" />
      <path d="M140 -8H147 Q155 -8 155 0 Q155 8 147 8H140Z" fill="#B9867A" />
    </g>
  </svg>;
}

export function SketchScenes({ siteName, destinations, cards }: { siteName: string; destinations: readonly Destination[]; cards: ArticleCardContent[] }) {
  const visible = destinations.filter((item) => item.visible);
  return <>
    {visible.map((item) => {
      const index = destinations.indexOf(item);
      const scene = scenes[index];
      return <section className={`sketch-scene sketch-scene-${index}`} key={item.url}>
        <div className="container sketch-inner">
          <div className="sketch-copy">
            {index === 0 ? <>
              <p className="sketch-site-name">{siteName}</p>
              <p className="sketch-step">{scene.step}</p>
              <h1>From Sketch<br />to Reality<span>.</span></h1>
              <p>ทุกความคิดเริ่มจากหน้ากระดาษเปล่า</p>
              <p className="sketch-scene-description">{scene.description}</p>
            </> : <><p className="sketch-step">{scene.step}</p><h2>{scene.label}<span>.</span></h2><p>{scene.description}</p></>}
            <Link className="sketch-link" href={item.url}>{scene.action} <ArrowUpRight size={19} aria-hidden="true" /></Link>
          </div>
          <div className="sketch-stage"><BookIllustration scene={index} /></div>
        </div>
      </section>;
    })}
    {cards.length > 0 && <section className="container home-latest">
      <div className="section-head"><h2>บทความล่าสุด</h2><Link className="text-link" href="/knowledge">ดูบทความทั้งหมด <ArrowUpRight size={16} /></Link></div>
      <div className="content-grid">{cards.map((card) => <KnowledgeCard key={card.id} content={card} />)}</div>
    </section>}
  </>;
}
