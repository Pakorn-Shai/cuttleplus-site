import Link from "next/link";
import { Randomizer } from "@/components/tools/randomizer";

export const metadata = { title: "Randomizer", alternates: { canonical: "/tools/randomizer" } };

export default function RandomizerPage() {
  return <div className="container hub-section">
    <header className="page-hero"><Link className="text-link" href="/tools">← Tools</Link><p className="eyebrow">SPREADSHEET · DRAW</p><h1>Randomizer</h1><p>สุ่มรายชื่อ ผู้โชคดี หรือรายการอาหารจากข้อความหรือ Excel โดยประมวลผลไฟล์ในเบราว์เซอร์</p></header>
    <Randomizer />
  </div>;
}
