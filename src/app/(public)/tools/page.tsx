import Link from "next/link";
import { Keyboard, Shuffle, Timer } from "lucide-react";
import { notFound } from "next/navigation";
import { getPublicSections } from "@/core/site/sections";

export const metadata = { title: "Web Tools", alternates: { canonical: "/tools" } };

const groups = [
  { href: "/tools/typing", title: "Typing Tools", detail: "ฝึกพิมพ์และทดสอบความเร็ว", icon: Keyboard },
  { href: "/tools/randomizer", title: "Randomizer", detail: "สุ่มรายชื่อหรือรายการจากข้อความและ Excel", icon: Shuffle },
  { href: "/tools/quiz-games", title: "Quiz & Games", detail: "ท้าทายตัวเองด้วย Category Quiz Challenge", icon: Timer },
] as const;

export default async function ToolsPage() {
  const { tools } = await getPublicSections();
  if (!tools.published) notFound();
  return <div className="container hub-section">
    <header className="page-hero"><h1>Web Tools</h1><p>เครื่องมือสำหรับฝึกพิมพ์ สุ่มรายการ และเล่นแบบทดสอบ</p></header>
    <div className="content-grid">{groups.map(({ href, title, detail, icon: Icon }) => <Link className="hub-card" href={href} key={href}><Icon size={27} aria-hidden="true" /><h2>{title}</h2><p>{detail}</p></Link>)}</div>
  </div>;
}
