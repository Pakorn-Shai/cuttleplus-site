import Link from "next/link";
import { notFound } from "next/navigation";
import { Randomizer } from "@/components/tools/randomizer";
import { getPublicSections } from "@/core/site/sections";

export const metadata = { title: "Randomizer", alternates: { canonical: "/tools/randomizer" } };

export default async function RandomizerPage() {
  const { tools } = await getPublicSections();
  if (!tools.published) notFound();
  return <div className="container hub-section">
    <header className="page-hero"><Link className="text-link" href="/tools">← Web Tools</Link><h1>Randomizer</h1><p>สุ่มรายชื่อ ผู้โชคดี หรือรายการอาหารจากข้อความหรือ Excel</p></header>
    <Randomizer />
  </div>;
}
