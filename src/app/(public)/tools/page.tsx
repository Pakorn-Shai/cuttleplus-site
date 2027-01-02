import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { ArrowRight, Keyboard, ShieldCheck, Shuffle, Trophy } from "lucide-react";

export const metadata: Metadata = {
  title: "Web Tools — เครื่องมือออนไลน์ขนาดเล็ก",
  description: "รวมเว็บแอปขนาดเล็กที่ใช้งานได้จริงในเบราว์เซอร์: Typing Tools, Randomizer (นำเข้า Excel/CSV แบบไม่เก็บข้อมูล), และ Category Quiz Challenge",
};

const TOOL_GROUPS = [
  {
    id: "typing",
    href: "/tools/typing",
    icon: Keyboard,
    badge: "Typing Studio",
    title: "ฝึกพิมพ์สัมผัส 4 ภาษา (ไทย · อังกฤษ · ฮ่องกง · จีน)",
    description:
      "ฝึกพิมพ์แบบบทเรียนไล่ระดับพร้อมแป้นจำลองชี้นิ้ว ระบบดาว 1–3 ดวง มินิเกม 60 วินาที และรองรับทั้ง Jyutping / Pinyin และ Native OS IME",
    highlights: [
      "ครบ 4 ภาษา: ไทย (เกษมณี), อังกฤษ/โค้ด, ฮ่องกงกวางตุ้ง, จีนกลาง",
      "บทเรียนไล่ระดับ 52 ด่าน + ด่านซ่อมปุ่มที่พลาดบ่อยอัตโนมัติ",
      "มินิเกม 60s Combo Rush เก็บสถิติในเบราว์เซอร์โดยไม่ต้องล็อกอิน",
    ],
    cta: "เปิด Typing Studio",
  },
  {
    id: "randomizer",
    href: "/tools/randomizer",
    icon: Shuffle,
    badge: "Randomizer Studio",
    title: "วงล้อสุ่ม จับฉลาก แบ่งทีม จัดลำดับ & นำเข้า Excel/CSV",
    description:
      "หมุนวงล้อสุ่ม จับฉลากหลายรางวัล แบ่งทีมสมดุล หรือจัดลำดับคิว พร้อมโหมดฉายขึ้นจอและลากวางไฟล์ .xlsx / .csv ประมวลผลในเบราว์เซอร์ 100%",
    highlights: [
      "ครบ 4 โหมด: วงล้อสุ่ม, จับฉลากหลายคน, แบ่งทีมอัตโนมัติ, จัดลำดับสุ่ม",
      "ลากวาง Excel/CSV หรือวางตาราง เลือกชีต/คอลัมน์ และส่งออกผลเป็น CSV ได้",
      "สุ่มด้วย Crypto RNG แบบไม่ลำเอียง ไม่เก็บข้อมูลส่วนตัวบนเซิร์ฟเวอร์",
    ],
    cta: "เปิด Randomizer Studio",
  },
  {
    id: "quiz-games",
    href: "/tools/quiz-games",
    icon: Trophy,
    badge: "Quiz & Games",
    title: "Category Quiz Challenge",
    description: "เกมตอบคำถามจับเวลา 1 นาที เลือกหมวดและระดับความยาก ตอบถูก +1 คะแนน ตอบผิดรีเซ็ตคะแนนเป็น 0 ทันที เก็บครบ 10 ข้อชนะรอบทันทีพร้อมตารางอันดับ",
    highlights: ["รอบละ 60 วินาที · ครบ 10 คะแนนชนะทันที", "คำถามไม่ซ้ำภายในรอบเดียว", "แยกตารางคะแนนตามหมวดและระดับ"],
    cta: "เริ่มเล่น Quiz Challenge",
  },
] as const;

export default function WebToolsPage() {
  return (
    <div className="container">
      <header className="page-hero">
        <p className="eyebrow">Web Tools · Browser-First</p>
        <h1>เครื่องมือเว็บขนาดเล็กที่ใช้ได้จริง</h1>
        <p>รวมเว็บแอปทดลองสร้างที่มีประโยชน์และใช้งานได้ทันทีในเบราว์เซอร์ ไม่ต้องสมัครสมาชิก และเน้นความเป็นส่วนตัวของข้อมูล</p>
      </header>

      <section className="tools-directory-grid">
        {TOOL_GROUPS.map((tool) => {
          const Icon = tool.icon;
          return (
            <article className="tool-directory-card" key={tool.id}>
              <div className="tool-card-head">
                <span className="tool-card-icon"><Icon size={22} /></span>
                <span className="pill">{tool.badge}</span>
              </div>
              <h2>{tool.title}</h2>
              <p>{tool.description}</p>
              <ul className="tool-highlights">
                {tool.highlights.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <Link className="primary-button" href={tool.href as Route}>
                {tool.cta} <ArrowRight size={15} />
              </Link>
            </article>
          );
        })}
      </section>

      <aside className="tool-privacy-banner">
        <ShieldCheck size={20} />
        <div>
          <strong>หลักการความเป็นส่วนตัวของ Web Tools</strong>
          <p>เครื่องมือทุกชิ้นทำงานในเบราว์เซอร์ของคุณเป็นหลัก ไฟล์ Excel/CSV และรายชื่อที่คุณนำเข้าใน Randomizer จะไม่ถูกบันทึกถาวรบนเซิร์ฟเวอร์และไม่ถูกส่งไปยังระบบโฆษณาหรือ Analytics</p>
        </div>
      </aside>
    </div>
  );
}
