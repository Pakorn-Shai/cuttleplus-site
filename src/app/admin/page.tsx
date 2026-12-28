import { AnalyticsDashboard } from "@/components/admin/analytics-dashboard";
import { KnowledgeAssistant } from "@/components/admin/knowledge-assistant";
import { LearningPathsPanel } from "@/components/admin/learning-paths-panel";
import { SeoAuditPanel } from "@/components/admin/seo-audit-panel";
import Link from "next/link";
import { BookOpenCheck, Bot, Briefcase, FileClock, FileText, Globe2, GraduationCap, Inbox, LockKeyhole, Palette, Sparkles } from "lucide-react";
import { contentRepository } from "@/core/content/repository";
import { prisma } from "@/lib/prisma";
import { quickCaptureAction } from "./actions";

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ capture?: string }> }) {
  const [contents, pendingSuggestions, uncategorized, untagged, unusedMedia, lessonCount, projectCount, query] = await Promise.all([
    contentRepository.listAll(),
    prisma.aISuggestion.count({ where: { status: "PENDING" } }),
    prisma.content.count({ where: { categoryId: null, deletedAt: null, status: { not: "DELETED" } } }),
    prisma.content.count({ where: { tags: { none: {} }, deletedAt: null, status: { not: "DELETED" } } }),
    prisma.media.count({ where: { coverFor: { none: {} } } }),
    prisma.learningLesson.count().catch(() => 0),
    prisma.portfolioProject.count().catch(() => 0),
    searchParams,
  ]);
  const publicCount = contents.filter((item) => item.visibility === "public" && item.status === "published").length;
  const privateCount = contents.filter((item) => item.visibility === "private").length;
  const draftCount = contents.filter((item) => item.status === "draft").length;
  const reviewCount = contents.filter((item) => item.status === "in_review").length;
  const inboxCount = contents.filter((item) => item.status === "inbox").length;
  const missingExcerpt = contents.filter((item) => !item.excerpt && item.status === "published").length;

  return <main className="admin-content">
    <header className="admin-page-head">
      <div><h2>สวัสดี, Ideorin Hub Studio 👋</h2><p>ภาพรวมคลังความรู้ บทเรียน ผลงาน คิวตรวจบทความ และธีมเว็บไซต์</p></div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Link className="secondary-button" href="/admin/themes"><Palette size={14} /> ปรับแต่งธีม</Link>
        <Link className="secondary-button" href="/">ดูหน้าบ้าน</Link>
      </div>
    </header>
    {query.capture === "invalid" && <p className="admin-notice error" role="alert">กรอกข้อความ Quick Capture และตรวจ URL ให้ถูกต้อง</p>}
    {query.capture === "rate_limited" && <p className="admin-notice error" role="alert">บันทึกถี่เกินไป กรุณารอสักครู่แล้วลองใหม่</p>}
    <section className="stat-grid">
      <article className="stat-card"><div className="stat-card-top"><span>บทความทั้งหมด</span><FileText size={17} /></div><strong>{contents.length}</strong><small>เผยแพร่ {publicCount} · ส่วนตัว {privateCount}</small></article>
      <article className="stat-card"><div className="stat-card-top"><span>คิวรอตรวจ (Agent)</span><Bot size={17} /></div><strong>{reviewCount}</strong><small>ฉบับร่าง {draftCount} · Inbox {inboxCount}</small></article>
      <article className="stat-card"><div className="stat-card-top"><span>Learning Hub</span><GraduationCap size={17} /></div><strong>{lessonCount}</strong><small>บทเรียนวิดีโอ ป.1–ม.6 &amp; ทักษะทำงาน</small></article>
      <article className="stat-card"><div className="stat-card-top"><span>Portfolio ผลงาน</span><Briefcase size={17} /></div><strong>{projectCount}</strong><small>ผลงานที่จัดการในระบบ</small></article>
    </section>
    <section className="admin-grid">
      <article className="admin-panel"><div className="panel-head"><h3>แก้ไขล่าสุด</h3><Link className="text-link" href="/admin/content">ดูทั้งหมด</Link></div><div className="panel-body">{contents.slice(0, 4).map((content, index) => <Link className="activity-item" href={`/admin/content/${content.id}/edit`} key={content.id}><span className="activity-icon">{index === 0 ? <BookOpenCheck size={16} /> : <FileText size={16} />}</span><div><strong>{content.title}</strong><span>{content.category.name} · {content.status}</span></div><span>{content.updatedAt}</span></Link>)}</div></article>
      <article className="admin-panel quick-capture"><div className="panel-head"><h3>Quick Capture</h3><Inbox size={16} /></div><form action={quickCaptureAction} className="panel-body quick-capture-form"><input name="title" maxLength={240} placeholder="ชื่อชั่วคราว (ไม่บังคับ)" /><div className="quick-capture-row"><select name="contentType" defaultValue="note"><option value="note">บันทึก</option><option value="code">Code</option><option value="link">Link</option></select><input name="sourceUrl" type="url" placeholder="Source URL (ไม่บังคับ)" /></div><textarea name="text" required maxLength={20000} placeholder="วางไอเดีย ลิงก์ หรือ code สั้น ๆ ที่นี่..." aria-label="Quick capture" /><div className="quick-row"><span className="muted">บันทึกเข้า Inbox แบบ Private</span><button className="primary-button" type="submit">บันทึก</button></div></form></article>
    </section>
    <section className="admin-grid"><article className="admin-panel"><div className="panel-head"><h3>สิ่งที่ควรตรวจ</h3></div><div className="panel-body">
      {reviewCount > 0 && <Link className="activity-item" href="/admin/agent"><span className="activity-icon"><Bot size={16} /></span><div><strong>{reviewCount} บทความรอตรวจอนุมัติในคิว Agent</strong><span>ตรวจความถูกต้อง SEO/GEO และตั้งเวลาเผยแพร่ (07:00 / 12:00 / 17:00 น.)</span></div><span>เปิด →</span></Link>}
      <Link className="activity-item" href="/admin/ai"><span className="activity-icon"><Sparkles size={16} /></span><div><strong>{pendingSuggestions} AI suggestions รอการตรวจ</strong><span>AI จะไม่เขียนทับต้นฉบับโดยตรง</span></div><span>เปิด →</span></Link>
      <Link className="activity-item" href="/admin/content"><span className="activity-icon"><Inbox size={16} /></span><div><strong>{uncategorized} เนื้อหายังไม่มี Category</strong><span>จัดระเบียบเพื่อให้ค้นหาได้ง่ายขึ้น</span></div><span>เปิด →</span></Link>
      {untagged > 0 && <Link className="activity-item" href="/admin/content"><span className="activity-icon"><Inbox size={16} /></span><div><strong>{untagged} เนื้อหายังไม่มี Tag</strong><span>เพิ่ม Tag เพื่อให้ค้นพบได้มากขึ้น</span></div><span>เปิด →</span></Link>}
      {missingExcerpt > 0 && <Link className="activity-item" href="/admin/content?status=published"><span className="activity-icon"><FileClock size={16} /></span><div><strong>{missingExcerpt} บทความที่เผยแพร่แล้วไม่มี excerpt</strong><span>เพิ่มคำอธิบายเพื่อ SEO และ Library</span></div><span>เปิด →</span></Link>}
      {unusedMedia > 0 && <Link className="activity-item" href="/admin/media"><span className="activity-icon"><LockKeyhole size={16} /></span><div><strong>{unusedMedia} สื่อที่ไม่ได้ถูกใช้งาน</strong><span>รูปที่ไม่ได้เป็นภาพปกของเนื้อหาใด</span></div><span>เปิด →</span></Link>}
      <Link className="activity-item" href="/admin/themes"><span className="activity-icon"><Globe2 size={16} /></span><div><strong>Theme Studio · ปรับสี ฟอนต์ และ CSS ลิงค์ภายนอก</strong><span>สร้างและพรีวิวธีมใหม่ของ Ideorin Hub ได้แบบเรียลไทม์</span></div><span>เปิด →</span></Link>
    </div></article></section>
    <section className="admin-grid" style={{ marginTop: "2rem" }}>
      <article className="admin-panel" style={{ gridColumn: "1 / -1" }}>
        <AnalyticsDashboard />
      </article>
    </section>
    <section className="admin-grid" style={{ marginTop: "2rem" }}>
      <article className="admin-panel" style={{ gridColumn: "1 / -1" }}>
        <SeoAuditPanel />
      </article>
    </section>
    <section className="admin-grid" style={{ marginTop: "2rem" }}>
      <article className="admin-panel" style={{ gridColumn: "1 / -1" }}>
        <LearningPathsPanel />
      </article>
    </section>
    <section className="admin-grid" style={{ marginTop: "2rem" }}>
      <article className="admin-panel" style={{ gridColumn: "1 / -1" }}>
        <KnowledgeAssistant />
      </article>
    </section>
  </main>;
}