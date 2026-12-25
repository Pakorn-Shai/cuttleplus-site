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
    badge: "Typing Tools",
    title: "ฝึกพิมพ์สัมผัส & ทดสอบความเร็ว",
    description: "ฝึกพิมพ์ภาษาไทย (แป้นเหย้า/คำศัพท์ทั่วไป) อังกฤษ และโค้ด SQL/Python พร้อมวัด WPM, CPM และความแม่นยำแบบเรียลไทม์ (รองรับต่อยอด Thai Typing Lab และ Cantonese Typing Trainer)",
    highlights: ["โหมดฝึกพิมพ์ไทย & อังกฤษ", "วัด WPM และความแม่นยำทันที", "ไม่ต้องล็อกอิน ใช้งานได้บนมือถือและเดสก์ท็อป"],
    cta: "เปิด Typing Tools",
  },
  {
    id: "randomizer",
    href: "/tools/randomizer",
    icon: Shuffle,
    badge: "Randomizer",
    title: "สุ่มรายชื่อ ผู้โชคดี อาหาร & นำเข้า Excel/CSV",
    description: "สุ่มชื่อผู้โชคดี เลือกร้านอาหาร/เมนู หรือนำเข้าไฟล์ .xlsx / .csv เลือกชีตและคอลัมน์เพื่อสุ่มได้ทันที โดยประมวลผลทั้งหมดในเบราว์เซอร์ของคุณเท่านั้น",
    highlights: ["ประมวลผล 100% ในเบราว์เซอร์ (ไม่อัปโหลดขึ้นเซิร์ฟเวอร์)", "เลือกชีต/คอลัมน์ ตัดค่าซ้ำ และกันสุ่มซ้ำผู้ชนะเดิมได้", "ไม่เก็บข้อมูลส่วนตัวถาวร และไม่ส่งเข้า Analytics"],
    cta: "เปิด Randomizer",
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
