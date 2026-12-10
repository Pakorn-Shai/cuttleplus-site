import Link from "next/link";
import { Keyboard, Shuffle, Timer } from "lucide-react";

export const metadata = { title: "Tools", alternates: { canonical: "/tools" } };

const groups = [
  { href: "/tools/typing", title: "Typing Tools", detail: "ฝึกพิมพ์และทดสอบความเร็ว", icon: Keyboard },
  { href: "/tools/randomizer", title: "Randomizer", detail: "สุ่มรายชื่อหรือรายการจากข้อความและ Excel", icon: Shuffle },
  { href: "/tools/quiz-games", title: "Quiz & Games", detail: "ท้าทายตัวเองด้วย Category Quiz Challenge", icon: Timer },
] as const;

export default async function ToolsPage() {
  return <div className="container hub-section">
    <header className="page-hero"><p className="eyebrow">03 · APPLY</p><h1>Tools</h1><p>ใช้ความรู้ผ่านเครื่องมือเล็ก ๆ ที่ช่วยฝึก ทดลอง และตัดสินใจได้เร็วขึ้น</p></header>
    <div className="content-grid">{groups.map(({ href, title, detail, icon: Icon }) => <Link className="hub-card" href={href} key={href}><Icon size={27} aria-hidden="true" /><h2>{title}</h2><p>{detail}</p></Link>)}</div>
  </div>;
}
