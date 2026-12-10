import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getPublicSections } from "@/core/site/sections";

export const metadata = { title: "Typing Tools", alternates: { canonical: "/tools/typing" } };

export default async function TypingPage() {
  const { tools } = await getPublicSections();
  const configuredTools = tools.published;
  const items = [
    { title: "Thai Typing Lab", description: "ฝึกพิมพ์ภาษาไทยและอังกฤษ ทดสอบความเร็วและความแม่นยำ", url: configuredTools ? tools.thaiTypingUrl : undefined },
    { title: "Cantonese Typing Trainer", description: "ฝึกพิมพ์ภาษากวางตุ้ง", url: configuredTools ? tools.cantoneseTypingUrl : undefined },
  ];

  return <div className="container hub-section">
    <header className="page-hero"><Link className="text-link" href="/tools">← Tools</Link><p className="eyebrow">TYPING TOOLS</p><h1>Typing Tools</h1><p>ฝึกพิมพ์ภาษาและพัฒนาความแม่นยำผ่านเครื่องมือที่เชื่อมต่อไว้</p></header>
    <div className="content-grid">{items.map((item) => <article className="hub-card" key={item.title}>
      <h2>{item.title}</h2><p>{item.description}</p>
      {item.url ? <a className="text-link" href={item.url}>เปิดเครื่องมือ <ArrowUpRight size={16} /></a> : <span>รอเปิดใช้งาน</span>}
    </article>)}</div>
  </div>;
}
