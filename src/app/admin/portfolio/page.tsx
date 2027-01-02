import type { Route } from "next";
import Link from "next/link";
import { Briefcase, Pencil, Trash2 } from "lucide-react";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { getPortfolioProfile } from "@/core/portfolio/service";
import { prisma } from "@/lib/prisma";
import { deletePortfolioProjectAction, savePortfolioProfileAction, savePortfolioProjectAction } from "./actions";

const notices: Record<string, { tone: "success" | "error"; text: string }> = {
  profile_saved: { tone: "success", text: "บันทึกข้อมูลโปรไฟล์ เรซูเม่ และรูปพื้นหลัง Portfolio เรียบร้อยแล้ว" },
  project_saved: { tone: "success", text: "บันทึกผลงาน Portfolio เรียบร้อยแล้ว" },
  deleted: { tone: "success", text: "ลบผลงานแล้ว" },
  duplicate: { tone: "error", text: "Slug ผลงานนี้ถูกใช้งานแล้ว กรุณาระบุชื่อหรือ Slug อื่น" },
  invalid_json: { tone: "error", text: "รูปแบบ JSON ของประสบการณ์/ทักษะ/การศึกษาไม่ถูกต้อง กรุณาตรวจสอบเครื่องหมายคำพูดและ comma" },
  invalid: { tone: "error", text: "ข้อมูลไม่ถูกต้องหรือไม่ครบถ้วน" },
};

const PROJECT_CATEGORIES = [
  "BI & Data",
  "Business Automation",
  "Web Application",
  "Game Development",
  "3D & Animation",
  "Digital Art & Creative",
];

export default async function AdminPortfolioPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const [{ result }, profile, projects] = await Promise.all([
    searchParams,
    getPortfolioProfile(),
    prisma.portfolioProject.findMany({ orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }] }),
  ]);
  const notice = result ? notices[result] : undefined;

  return (
    <main className="admin-content">
      <header className="admin-page-head">
        <div>
          <h2><Briefcase size={20} style={{ verticalAlign: "middle", marginRight: 6 }} /> จัดการ Portfolio &amp; เรซูเม่</h2>
          <p>ตั้งค่าข้อมูลเรซูเม่ รูปภาพพื้นหลังขนาดใหญ่ที่เปลี่ยนตามการเลื่อนเมาส์ และเพิ่ม/แก้ไขผลงานคัดสรร</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="secondary-button" href={"/portfolio" as Route}>ดูหน้า Portfolio</Link>
          <Link className="secondary-button" href={"/resume" as Route}>ดูหน้า Resume</Link>
        </div>
      </header>

      {notice && <p className={`admin-notice ${notice.tone}`}>{notice.text}</p>}

      {/* Profile & Scroll Background Images */}
      <section className="admin-panel taxonomy-create">
        <div className="panel-head"><h3>ข้อมูลโปรไฟล์ &amp; ภาพพื้นหลังแต่ละช่วงการเลื่อน (Scrollytelling)</h3></div>
        <form action={savePortfolioProfileAction} className="taxonomy-form panel-body">
          <label>ชื่อที่แสดง<input name="fullName" defaultValue={profile.fullName} required maxLength={160} /></label>
          <label>ตำแหน่ง / Headline<input name="headline" defaultValue={profile.headline} maxLength={240} /></label>
          <label>ที่อยู่ (แบบกว้าง เช่น Bangkok, Thailand)<input name="location" defaultValue={profile.location} maxLength={120} /></label>
          <label>ลิงก์ไฟล์ Resume PDF (ถ้ามี)<input name="resumePdfUrl" defaultValue={profile.resumePdfUrl} placeholder="https://..." maxLength={2000} /></label>
          <label>Email ติดต่อสาธารณะ<input name="contactEmail" defaultValue={profile.contactEmail} placeholder="contact@..." maxLength={160} /></label>
          <label>GitHub URL<input name="githubUrl" defaultValue={profile.githubUrl} maxLength={500} /></label>
          <label>LinkedIn URL<input name="linkedinUrl" defaultValue={profile.linkedinUrl} maxLength={500} /></label>
          <label className="wide">สรุปแนะนำตัว (Summary)<textarea name="summary" rows={3} defaultValue={profile.summary} maxLength={1500} /></label>

          <label>ภาพพื้นหลังช่วงที่ 1 (Hero / รูปตัวเราใหญ่)<input name="bgHero" defaultValue={profile.sectionBackgrounds.hero} placeholder="URL รูปจาก Media Library หรือ https://..." /></label>
          <label>ภาพพื้นหลังช่วงที่ 2 (Work Experience)<input name="bgExperience" defaultValue={profile.sectionBackgrounds.experience} placeholder="URL รูปที่เปลี่ยนเมื่อเลื่อนถึงประสบการณ์" /></label>
          <label>ภาพพื้นหลังช่วงที่ 3 (Skills)<input name="bgSkills" defaultValue={profile.sectionBackgrounds.skills} placeholder="URL รูปที่เปลี่ยนเมื่อเลื่อนถึงทักษะ" /></label>
          <label>ภาพพื้นหลังช่วงที่ 4 (Projects)<input name="bgProjects" defaultValue={profile.sectionBackgrounds.projects} placeholder="URL รูปที่เปลี่ยนเมื่อเลื่อนถึงผลงาน" /></label>
          <label className="wide">ภาพพื้นหลังช่วงที่ 5 (Education &amp; Contact)<input name="bgEducation" defaultValue={profile.sectionBackgrounds.education} placeholder="URL รูปช่วงท้าย" /></label>

          <label className="wide">
            ประสบการณ์ทำงาน (JSON)
            <textarea name="experiencesJson" rows={6} defaultValue={JSON.stringify(profile.experiences, null, 2)} spellCheck={false} />
          </label>
          <label className="wide">
            กลุ่มทักษะ (JSON)
            <textarea name="skillGroupsJson" rows={5} defaultValue={JSON.stringify(profile.skillGroups, null, 2)} spellCheck={false} />
          </label>
          <label className="wide">
            การศึกษา (JSON)
            <textarea name="educationJson" rows={4} defaultValue={JSON.stringify(profile.education, null, 2)} spellCheck={false} />
          </label>
          <label className="wide">
            ใบรับรอง / Certificates (JSON)
            <textarea name="certificatesJson" rows={3} defaultValue={JSON.stringify(profile.certificates, null, 2)} spellCheck={false} />
          </label>

          <button className="primary-button" type="submit">บันทึกข้อมูล Portfolio</button>
        </form>
      </section>

      {/* Add Portfolio Project */}
      <section className="admin-panel taxonomy-create">
        <div className="panel-head"><h3>เพิ่มผลงานใน Portfolio</h3></div>
        <form action={savePortfolioProjectAction} className="taxonomy-form panel-body">
          <label>ชื่อโปรเจกต์<input name="title" required maxLength={180} placeholder="เช่น Smart Stock Management, Power BI Sales Suite" /></label>
          <label>Slug<input name="slug" placeholder="เว้นว่างเพื่อสร้างอัตโนมัติ" maxLength={180} /></label>
          <label>
            หมวดหมู่ผลงาน
            <select name="category" defaultValue="BI & Data">
              {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>บทบาท (Role)<input name="role" placeholder="เช่น Lead Builder, BI Developer" maxLength={140} /></label>
          <label>
            สถานะ
            <select name="status" defaultValue="COMPLETED">
              <option value="COMPLETED">เสร็จสมบูรณ์ (Completed)</option>
              <option value="IN_PROGRESS">กำลังพัฒนา (In Progress)</option>
              <option value="PROTOTYPE">Prototype</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </label>
          <label>การมองเห็น<select name="visibility" defaultValue="PUBLIC"><option value="PUBLIC">Public</option><option value="UNLISTED">Unlisted</option><option value="PRIVATE">Private</option></select></label>
          <label>ลำดับแสดงผล<input name="sortOrder" type="number" defaultValue={0} min={0} max={9999} /></label>
          <label className="wide">คำอธิบายสั้น (Summary)<textarea name="summary" required rows={2} maxLength={600} /></label>
          <label className="wide">โจทย์และเป้าหมาย (Problem / Objective)<textarea name="problem" rows={3} maxLength={2000} /></label>
          <label className="wide">ฟีเจอร์หลัก (บรรทัดละ 1 ข้อ)<textarea name="features" rows={3} placeholder={"Dashboard สรุปยอดขายแบบเรียลไทม์\nส่งแจ้งเตือนอัตโนมัติ"} /></label>
          <label className="wide">เทคโนโลยีที่ใช้ (คั่นด้วย comma)<input name="technologies" placeholder="Power BI, SQL Server, Python, Next.js" /></label>
          <label>รูปปก (Cover URL)<input name="coverUrl" placeholder="https://..." /></label>
          <label>วิดีโอเดโม (YouTube / URL)<input name="videoUrl" placeholder="https://www.youtube.com/watch?v=..." /></label>
          <label>Live Demo URL<input name="demoUrl" placeholder="https://..." /></label>
          <label>Source Code URL<input name="repoUrl" placeholder="https://github.com/..." /></label>
          <label className="checkbox-inline"><input type="checkbox" name="featured" /> ปักหมุดเป็นผลงานเด่น</label>
          <button className="primary-button" type="submit">เพิ่มผลงาน</button>
        </form>
      </section>

      {/* Existing Projects */}
      <section className="taxonomy-list">
        {projects.map((p) => (
          <details className="taxonomy-card" key={p.id}>
            <summary style={{ padding: 16 }}>
              <div style={{ flex: 1 }}>
                <strong>{p.title}</strong>{" "}
                <span className="pill">{p.category}</span>{" "}
                <span className="pill">{p.status}</span>{" "}
                <span className={`status-badge ${p.visibility.toLowerCase()}`}>{p.visibility.toLowerCase()}</span>
                {p.featured && <span className="pill" style={{ marginLeft: 6 }}>Featured</span>}
                <p className="muted" style={{ margin: "6px 0 0", fontSize: ".85rem" }}>{p.summary}</p>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span className="text-link" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Pencil size={13} /> แก้ไข
                </span>
                <Link className="secondary-button" href={`/portfolio/projects/${p.slug}` as Route}>เปิดดู</Link>
              </div>
            </summary>
            <div className="panel-body">
              <form action={savePortfolioProjectAction} className="taxonomy-form">
                <input type="hidden" name="id" value={p.id} />
                <label>ชื่อโปรเจกต์<input name="title" defaultValue={p.title} required maxLength={180} /></label>
                <label>Slug<input name="slug" defaultValue={p.slug} maxLength={180} /></label>
                <label>
                  หมวดหมู่ผลงาน
                  <select name="category" defaultValue={p.category}>
                    {!PROJECT_CATEGORIES.includes(p.category) && <option value={p.category}>{p.category}</option>}
                    {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label>บทบาท (Role)<input name="role" defaultValue={p.role ?? ""} maxLength={140} /></label>
                <label>
                  สถานะ
                  <select name="status" defaultValue={p.status}>
                    <option value="COMPLETED">เสร็จสมบูรณ์ (Completed)</option>
                    <option value="IN_PROGRESS">กำลังพัฒนา (In Progress)</option>
                    <option value="PROTOTYPE">Prototype</option>
                    <option value="ARCHIVED">Archived</option>
                  </select>
                </label>
                <label>
                  การมองเห็น
                  <select name="visibility" defaultValue={p.visibility}>
                    <option value="PUBLIC">Public</option>
                    <option value="UNLISTED">Unlisted</option>
                    <option value="PRIVATE">Private</option>
                  </select>
                </label>
                <label>ลำดับแสดงผล<input name="sortOrder" type="number" defaultValue={p.sortOrder} min={0} max={9999} /></label>
                <label className="wide">คำอธิบายสั้น (Summary)<textarea name="summary" defaultValue={p.summary} required rows={2} maxLength={600} /></label>
                <label className="wide">โจทย์และเป้าหมาย<textarea name="problem" defaultValue={p.problem ?? ""} rows={3} maxLength={2000} /></label>
                <label className="wide">ฟีเจอร์หลัก (บรรทัดละ 1 ข้อ)<textarea name="features" defaultValue={p.features.join("\n")} rows={3} /></label>
                <label className="wide">เทคโนโลยีที่ใช้ (คั่นด้วย comma)<input name="technologies" defaultValue={p.technologies.join(", ")} /></label>
                <label>รูปปก (Cover URL)<input name="coverUrl" defaultValue={p.coverUrl ?? ""} /></label>
                <label>วิดีโอเดโม (YouTube / URL)<input name="videoUrl" defaultValue={p.videoUrl ?? ""} /></label>
                <label>Live Demo URL<input name="demoUrl" defaultValue={p.demoUrl ?? ""} /></label>
                <label>Source Code URL<input name="repoUrl" defaultValue={p.repoUrl ?? ""} /></label>
                <label className="checkbox-inline"><input type="checkbox" name="featured" defaultChecked={p.featured} /> ปักหมุดเป็นผลงานเด่น</label>
                <button className="primary-button" type="submit">บันทึกการแก้ไขผลงาน</button>
              </form>
              <form action={deletePortfolioProjectAction} style={{ marginTop: 12 }}>
                <input type="hidden" name="id" value={p.id} />
                <ConfirmButton className="danger-button" type="submit" message={`ลบผลงาน "${p.title}"?`}>
                  <Trash2 size={14} /> ลบผลงานนี้
                </ConfirmButton>
              </form>
            </div>
          </details>
        ))}
      </section>
    </main>
  );
}
