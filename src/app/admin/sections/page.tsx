import { SectionConfigForm } from "@/components/admin/section-config-form";
import { getPublicSections } from "@/core/site/sections";

export default async function SectionsPage({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const [sections, query] = await Promise.all([getPublicSections(), searchParams]);
  const labels = { learning: "Learning Hub", tools: "Web Tools", portfolio: "Portfolio" };
  return <main className="admin-content">
    <header className="admin-page-head"><div><h2>หมวดเว็บสาธารณะ</h2><p>ตั้ง published เป็น true เมื่อเนื้อหาได้รับอนุมัติแล้ว</p></div></header>
    {query.saved && <p className="admin-notice success" role="status">บันทึกหมวดเว็บแล้ว</p>}
    {Object.entries(sections).map(([section, value]) => <SectionConfigForm key={section} section={section} label={labels[section as keyof typeof labels]} config={JSON.stringify(value, null, 2)} />)}
  </main>;
}
