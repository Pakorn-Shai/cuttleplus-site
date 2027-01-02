import type { Route } from "next";
import Link from "next/link";
import { Archive, CalendarClock, Copy, Eye, FileText, Globe2, LayoutGrid, LayoutList, ListOrdered, Pencil, Play, RotateCcw, Search, Trash2, X } from "lucide-react";
import { getContentViewCountsBySlug } from "@/core/analytics/service";
import { contentRepository } from "@/core/content/repository";
import { formatBangkokDateTime, nextPublishSlot, PUBLISH_SLOTS } from "@/core/content/schedule-slots";
import { isSchedulerSecretConfigured } from "@/core/content/scheduler";
import { parseAdminContentSort, sortAdminContents, type AdminContentSort } from "@/core/content/sort";
import { AdminSortHeader, AdminSortSelect } from "@/components/admin/admin-content-sort";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { prisma } from "@/lib/prisma";
import { bulkScheduleBySeriesAction, bulkUpdateContentAction, clearContentScheduleAction, deleteContentAction, duplicateContentAction, permanentlyDeleteContentAction, restoreDeletedContentAction, runScheduledPublishNowAction, setContentScheduleAction, updateContentStatusAction } from "./actions";

const sortLabels: Record<AdminContentSort, string> = {
  updated_desc: "อัปเดตล่าสุด (ใหม่ → เก่า)",
  updated_asc: "อัปเดตล่าสุด (เก่า → ใหม่)",
  views_desc: "ยอดวิว (มาก → น้อย)",
  views_asc: "ยอดวิว (น้อย → มาก)",
  title_asc: "หัวข้อ: น้อย → มาก",
  title_desc: "หัวข้อ: มาก → น้อย",
  scheduled_asc: "เวลาตั้งเผยแพร่ (เร็วสุดก่อน)",
};

const resultMessages: Record<string, { tone: "success" | "error"; text: string }> = {
  publish: { tone: "success", text: "เผยแพร่บทความแล้ว และตั้ง Visibility เป็น Public ให้อัตโนมัติหากเดิมเป็น Private" },
  draft: { tone: "success", text: "เปลี่ยนบทความกลับเป็น Draft แล้ว" },
  archive: { tone: "success", text: "เก็บบทความเข้าคลังแล้ว" },
  restore: { tone: "success", text: "กู้บทความจากคลังกลับมาเป็น Draft แล้ว" },
  restored_trash: { tone: "success", text: "กู้คืนบทความจากถังขยะกลับมาเป็น Draft (Private) เรียบร้อยแล้ว" },
  purged: { tone: "success", text: "ลบบทความออกจากฐานข้อมูลถาวรแล้ว" },
  scheduled: { tone: "success", text: "ตั้งเวลาเผยแพร่เรียบร้อย ระบบจะตรวจและปล่อยอัตโนมัติทุก 15 นาทีตามเวลาไทย" },
  bulk_scheduled: { tone: "success", text: "จัดคิวตั้งเวลาเผยแพร่เรียงตาม Series เรียบร้อย (รอบ 07:00 / 12:00 / 17:00 น. เวลาไทย)" },
  scheduler_ran: { tone: "success", text: "ตรวจสอบคิวตั้งเวลาเรียบร้อยแล้ว" },
  no_schedulable: { tone: "error", text: "ไม่มีบทความฉบับร่างที่พร้อมตั้งเวลาในรายการที่เลือก (ต้องเป็น Draft/Inbox/In Review และมีชื่อ slug กับเนื้อหา)" },
  unscheduled: { tone: "success", text: "ยกเลิกการตั้งเวลาเผยแพร่ และกลับเป็น Draft แล้ว" },
  deleted: { tone: "success", text: "ย้ายบทความไปที่ถังขยะแล้ว สามารถกู้คืนได้จากส่วนถังขยะด้านล่าง" },
  bulk_delete: { tone: "success", text: "ย้ายบทความที่เลือกไปที่ถังขยะแล้ว" },
  bulk_archive: { tone: "success", text: "เก็บบทความที่เลือกเข้าคลังแล้ว" },
  bulk_publish: { tone: "success", text: "เผยแพร่บทความที่เลือกแล้ว" },
  incomplete: { tone: "error", text: "ยังเผยแพร่/ตั้งเวลาไม่ได้: บทความต้องมีชื่อ slug และเนื้อหาอย่างน้อยหนึ่งย่อหน้า" },
  not_found: { tone: "error", text: "ไม่พบบทความที่ต้องการเปลี่ยนสถานะ" },
  invalid: { tone: "error", text: "คำขอเปลี่ยนสถานะหรือเวลาไม่ถูกต้อง" },
};

export default async function AdminContentPage({ searchParams }: { searchParams: Promise<{ result?: string; count?: string; published?: string; q?: string; status?: string; visibility?: string; view?: string; sort?: string }> }) {
  const [rawContents, viewCountsBySlug, query, trashedContents] = await Promise.all([
    contentRepository.listAll(),
    getContentViewCountsBySlug(),
    searchParams,
    prisma.content.findMany({
      where: { deletedAt: { not: null } },
      select: { id: true, title: true, slug: true, deletedAt: true },
      orderBy: { deletedAt: "desc" },
      take: 50,
    }),
  ]);
  const contents = rawContents.map((item) => ({
    ...item,
    views: viewCountsBySlug.get(item.slug) ?? 0,
  }));
  const baseMessage = query.result ? resultMessages[query.result] : undefined;
  const message = baseMessage
    ? query.result === "bulk_scheduled" && query.count
      ? { ...baseMessage, text: `จัดคิวตั้งเวลาเผยแพร่ ${query.count} บทความเรียงตาม Series แล้ว (รอบ 07:00 / 12:00 / 17:00 น. เวลาไทย)` }
      : query.result === "scheduler_ran" && query.published !== undefined
        ? { ...baseMessage, text: Number(query.published) > 0 ? `เผยแพร่บทความที่ถึงกำหนดแล้ว ${query.published} รายการ` : "ยังไม่มีบทความที่ถึงเวลาเผยแพร่ในขณะนี้" }
        : baseMessage
    : undefined;
  const search = query.q?.trim().toLocaleLowerCase("th") ?? "";
  const allowedStatuses = new Set(["inbox", "draft", "in_review", "scheduled", "published", "archived"]);
  const allowedVisibilities = new Set(["private", "unlisted", "public"]);
  const status = query.status && allowedStatuses.has(query.status) ? query.status : "";
  const visibility = query.visibility && allowedVisibilities.has(query.visibility) ? query.visibility : "";
  const view = query.view === "card" ? "card" : "table";
  const sort = parseAdminContentSort(query.sort);
  const now = new Date();
  const nowMs = now.getTime();
  const scheduledItems = contents.filter((content) => content.status === "scheduled" && content.scheduledAt);
  const overdueCount = scheduledItems.filter((item) => new Date(item.scheduledAt!).getTime() <= nowMs).length;
  const schedulerConfigured = isSchedulerSecretConfigured();
  const occupiedSlots = new Set(scheduledItems.map((item) => new Date(item.scheduledAt!).getTime()));
  const nextSlot = nextPublishSlot(now, occupiedSlots);
  const filtered = sortAdminContents(
    contents.filter((content) => {
      if (status && content.status !== status) return false;
      if (visibility && content.visibility !== visibility) return false;
      if (!search) return true;
      return [content.title, content.slug, content.excerpt, content.category.name, content.series?.name ?? "", ...content.tags, JSON.stringify(content.blocks)].join(" ").toLocaleLowerCase("th").includes(search);
    }),
    sort,
  );

  /** Build a URL preserving current filters, view, and sort */
  function contentUrl(overrides: Record<string, string>) {
    const params = new URLSearchParams();
    if (query.q && !("q" in overrides)) params.set("q", query.q);
    if (status && !("status" in overrides)) params.set("status", status);
    if (visibility && !("visibility" in overrides)) params.set("visibility", visibility);
    if (view === "card" && !("view" in overrides)) params.set("view", "card");
    if (sort !== "updated_desc" && !("sort" in overrides)) params.set("sort", sort);
    for (const [k, v] of Object.entries(overrides)) {
      if (v && !(k === "view" && v === "table") && !(k === "sort" && v === "updated_desc")) {
        params.set(k, v);
      }
    }
    const qs = params.toString();
    return `/admin/content${qs ? `?${qs}` : ""}` as Route;
  }

  const titleDirection = sort === "title_asc" ? "ascending" : sort === "title_desc" ? "descending" : undefined;
  const viewsDirection = sort === "views_asc" ? "ascending" : sort === "views_desc" ? "descending" : undefined;
  const updatedDirection = sort === "updated_asc" ? "ascending" : sort === "updated_desc" ? "descending" : undefined;
  const nextTitleSort = sort === "title_asc" ? "title_desc" : "title_asc";
  const nextViewsSort = sort === "views_desc" ? "views_asc" : "views_desc";
  const nextUpdatedSort = sort === "updated_desc" ? "updated_asc" : "updated_desc";

  return <main className="admin-content">
    <header className="admin-page-head">
      <div>
        <h2>เนื้อหาทั้งหมด</h2>
        <p>ค้นหา กรอง และตั้งเวลาเผยแพร่อัตโนมัติได้ทุกวัน-เวลา (ตรวจคิวทุก 15 นาที เวลาไทย)</p>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        {scheduledItems.length > 0 && (
          <form action={runScheduledPublishNowAction}>
            <input type="hidden" name="returnTo" value="content" />
            <button className={overdueCount > 0 ? "primary-button" : "secondary-button"} type="submit" title="ตรวจสอบและเผยแพร่รายการที่เลยเวลาที่กำหนดแล้วตอนนี้">
              <Play size={14} /> {overdueCount > 0 ? `ปล่อยคิวที่เลยเวลา (${overdueCount}/${scheduledItems.length})` : `ปล่อยคิวที่ถึงเวลา (${scheduledItems.length})`}
            </button>
          </form>
        )}
        <div className="view-toggle" role="group" aria-label="รูปแบบการแสดงผล">
          <Link href={contentUrl({ view: "card" })} className={view === "card" ? "active" : ""} aria-label="มุมมองการ์ด" title="มุมมองการ์ด" aria-current={view === "card" ? "page" : undefined}><LayoutGrid size={16} /></Link>
          <Link href={contentUrl({ view: "table" })} className={view === "table" ? "active" : ""} aria-label="มุมมองตาราง" title="มุมมองตาราง" aria-current={view === "table" ? "page" : undefined}><LayoutList size={16} /></Link>
        </div>
        <Link className="secondary-button" href={"/admin/content/import" as Route}><FileText size={16} /> Import Markdown</Link>
        <Link className="primary-button" href="/admin/content/new">+ สร้างบทความ</Link>
      </div>
    </header>
    {message && <p className={`admin-notice ${message.tone}`} role={message.tone === "error" ? "alert" : "status"}>{message.text}</p>}
    {scheduledItems.length > 0 && !schedulerConfigured && (
      <p className="admin-notice error" role="alert">
        ยังไม่ได้ตั้งค่า <code>CRON_SECRET</code> (ความยาวอย่างน้อย 16 ตัวอักษร) ใน Environment Variables ของ Vercel — ระบบโพสต์อัตโนมัติจะไม่ได้รับสิทธิ์ (401) จนกว่าจะตั้งค่าและ redeploy
      </p>
    )}
    <form className="admin-filters" method="get">
      <input type="hidden" name="view" value={view} />
      <label className="search-box"><span className="sr-only">ค้นหาเนื้อหา</span><Search size={15} /><input className="admin-search" name="q" defaultValue={query.q} placeholder="ค้นหาชื่อ เนื้อหา Series หรือ tag..." /></label>
      <select className="filter-select" name="status" defaultValue={status} aria-label="กรองตามสถานะ"><option value="">ทุกสถานะ</option><option value="inbox">Inbox</option><option value="draft">Draft</option><option value="in_review">In Review</option><option value="scheduled">Scheduled</option><option value="published">Published</option><option value="archived">Archived</option></select>
      <select className="filter-select" name="visibility" defaultValue={visibility} aria-label="กรองตาม Visibility"><option value="">ทุก Visibility</option><option value="public">Public</option><option value="private">Private</option><option value="unlisted">Unlisted</option></select>
      <AdminSortSelect key={sort} currentSort={sort} />
      <button className="secondary-button" type="submit">กรอง</button>
      {(search || status || visibility || sort !== "updated_desc") && <Link className="text-link" href={contentUrl({ q: "", status: "", visibility: "", sort: "" })}>ล้าง</Link>}
    </form>
    <p className="admin-result-count">แสดง {filtered.length} จาก {contents.length} รายการ · เรียงตาม{sortLabels[sort]}{scheduledItems.length > 0 ? ` · รอเผยแพร่ ${scheduledItems.length} รายการ${overdueCount > 0 ? ` (เลยกำหนด ${overdueCount} รายการ)` : ""}` : ""}</p>
    <p className="sr-only" role="status">เรียงตาม{sortLabels[sort]} จำนวน {filtered.length} รายการ</p>

    {view === "card" ? <div className="admin-content-grid">{filtered.map((content) => {
      const isScheduled = content.status === "scheduled";
      const isOverdue = isScheduled && Boolean(content.scheduledAt && new Date(content.scheduledAt).getTime() <= nowMs);
      const lifecycleAction = content.status === "archived" ? "restore" : content.status === "published" ? "draft" : "publish";
      const lifecycleLabel = content.status === "archived" ? "กู้เป็น Draft" : content.status === "published" ? "กลับเป็น Draft" : "เผยแพร่";
      return <article className="admin-content-card" key={content.id}>
        <header className="admin-content-card-header">
          <span className={`status-badge ${content.status}`}>{content.status}</span>
          <span className={`status-badge ${content.visibility}`}>{content.visibility}</span>
          {isScheduled && content.scheduledAt && (
            <span className={`schedule-when${isOverdue ? " overdue" : ""}`}>
              <CalendarClock size={12} /> {formatBangkokDateTime(content.scheduledAt)}{isOverdue ? " · เลยกำหนด" : ""}
            </span>
          )}
        </header>
        <h3 className="admin-content-card-title">
          <Link href={`/admin/content/${content.id}/edit` as Route}>{content.title}</Link>
        </h3>
        <p className="admin-content-card-excerpt">{content.excerpt || "ไม่มีคำอธิบาย"}</p>
        <div className="admin-content-card-meta">
          <span className="admin-meta-chip">{content.type}</span>
          <span className="admin-meta-chip">{content.category.name}</span>
          {content.series && <span className="admin-meta-chip series">{content.series.name} #{content.series.position}</span>}
          <span className={`admin-meta-views${content.views === 0 ? " zero" : ""}`} title="ยอดวิวทั้งหมด">
            <Eye size={12} aria-hidden="true" /> {content.views.toLocaleString()}
          </span>
          <time className="admin-meta-date" dateTime={content.updatedAt}>{content.updatedAt}</time>
        </div>
        <footer className="admin-content-card-actions">
          <Link className="icon-button" href={`/admin/content/${content.id}/edit` as Route} aria-label="แก้ไข" title="แก้ไข"><Pencil size={14} /></Link>
          {isScheduled ? (
            <form action={clearContentScheduleAction}><input type="hidden" name="contentId" value={content.id} /><button className="status-action-button" type="submit"><X size={13} /> ยกเลิกตั้งเวลา</button></form>
          ) : (
            <form action={updateContentStatusAction}><input type="hidden" name="contentId" value={content.id} /><input type="hidden" name="action" value={lifecycleAction} /><button className="status-action-button" type="submit"><Globe2 size={13} /> {lifecycleLabel}</button></form>
          )}
          {content.status !== "archived" && <form action={updateContentStatusAction}><input type="hidden" name="contentId" value={content.id} /><input type="hidden" name="action" value="archive" /><button className="icon-button" type="submit" aria-label="เก็บถาวร" title="เก็บถาวร"><Archive size={14} /></button></form>}
          <form action={duplicateContentAction}><input type="hidden" name="contentId" value={content.id} /><button className="icon-button" type="submit" aria-label="ทำสำเนา" title="ทำสำเนา"><Copy size={14} /></button></form>
          <form action={deleteContentAction}><input type="hidden" name="contentId" value={content.id} /><ConfirmButton className="icon-button" type="submit" aria-label="ลบ" title="ลบ" message={`ลบ "${content.title}"? ข้อมูลจะถูก soft-delete และสามารถกู้คืนได้`}><Trash2 size={14} /></ConfirmButton></form>
        </footer>
      </article>;
    })}{!filtered.length && <div className="empty-state" style={{ gridColumn: "1 / -1" }}><Search size={28} /><h3>ไม่พบเนื้อหาที่ตรงกับตัวกรอง</h3><p>ลองเปลี่ยนคำค้น สถานะ หรือ Visibility</p></div>}</div>

    : <>
    <div className="admin-table-wrap" role="region" aria-labelledby="admin-content-table-caption" tabIndex={0}><table className="admin-table"><caption id="admin-content-table-caption" className="sr-only">รายการเนื้อหาทั้งหมด</caption><thead><tr><th scope="col" className="col-check"><span className="sr-only">เลือก</span></th><AdminSortHeader label="ชื่อ" direction={titleDirection} nextHref={contentUrl({ sort: nextTitleSort })} className="col-title" /><th scope="col" className="col-type">ประเภท</th><th scope="col" className="col-status">สถานะ</th><th scope="col" className="col-visibility">Visibility</th><th scope="col" className="col-category">หมวดหมู่</th><AdminSortHeader label="ยอดวิว" direction={viewsDirection} nextHref={contentUrl({ sort: nextViewsSort })} className="col-views" /><AdminSortHeader label="อัปเดต" direction={updatedDirection} nextHref={contentUrl({ sort: nextUpdatedSort })} className="col-date" /><th scope="col" className="col-actions">จัดการ</th></tr></thead><tbody>{filtered.map((content) => {
      const isScheduled = content.status === "scheduled";
      const isOverdue = isScheduled && Boolean(content.scheduledAt && new Date(content.scheduledAt).getTime() <= nowMs);
      const canSchedule = content.status === "draft" || content.status === "inbox" || content.status === "in_review";
      const lifecycleAction = content.status === "archived" ? "restore" : content.status === "published" ? "draft" : "publish";
      const lifecycleLabel = content.status === "archived" ? "กู้เป็น Draft" : content.status === "published" ? "กลับเป็น Draft" : "เผยแพร่";
      return <tr key={content.id}>
      <td className="col-check"><input type="checkbox" name="ids" value={content.id} form="bulk-form" aria-label={`เลือก ${content.title}`} style={{ width: 16, minHeight: 16 }} /></td>
      <td className="admin-table-title"><Link href={`/admin/content/${content.id}/edit` as Route}><strong>{content.title}</strong><span>/{content.slug}{content.series ? ` · Series: ${content.series.name} #${content.series.position}` : ""}</span></Link></td>
      <td className="admin-table-nowrap">{content.type}</td>
      <td><div className="admin-table-status"><span className={`status-badge ${content.status}`}>{content.status}</span>{isScheduled && content.scheduledAt && <span className={`schedule-when${isOverdue ? " overdue" : ""}`}><CalendarClock size={12} /> {formatBangkokDateTime(content.scheduledAt)}{isOverdue ? " · เลยกำหนด" : ""}</span>}</div></td>
      <td className="admin-table-nowrap"><span className={`status-badge ${content.visibility}`}>{content.visibility}</span></td>
      <td className="admin-table-nowrap">{content.category.name}</td>
      <td className="admin-table-views" data-value={content.views}><span className={`admin-views-pill${content.views === 0 ? " zero" : ""}`} title="ยอดวิวทั้งหมด"><Eye size={13} aria-hidden="true" /> {content.views.toLocaleString()}</span></td>
      <td className="admin-table-date" data-value={content.updatedAt}><time dateTime={content.updatedAt}>{content.updatedAt}</time></td>
      <td className="col-actions"><div className="table-actions">
        <Link className="icon-button" href={`/admin/content/${content.id}/edit` as Route} aria-label="แก้ไข" title="แก้ไข"><Pencil size={14} /></Link>
        {isScheduled ? <form action={clearContentScheduleAction}><input type="hidden" name="contentId" value={content.id} /><button className="status-action-button" type="submit"><X size={14} /> ยกเลิกตั้งเวลา</button></form> : <form action={updateContentStatusAction}><input type="hidden" name="contentId" value={content.id} /><input type="hidden" name="action" value={lifecycleAction} /><button className="status-action-button" type="submit"><Globe2 size={14} /> {lifecycleLabel}</button></form>}
        {canSchedule && <form className="schedule-form" action={setContentScheduleAction}><input type="hidden" name="contentId" value={content.id} /><input type="datetime-local" name="scheduledAt" required aria-label="วันและเวลาที่ต้องการเผยแพร่ (เวลาไทย)" /><button className="status-action-button" type="submit"><CalendarClock size={14} /> ตั้งเวลา</button></form>}
        {content.status !== "archived" && <form action={updateContentStatusAction}><input type="hidden" name="contentId" value={content.id} /><input type="hidden" name="action" value="archive" /><button className="icon-button" type="submit" aria-label="เก็บถาวร" title="เก็บถาวร"><Archive size={14} /></button></form>}
        <form action={duplicateContentAction}><input type="hidden" name="contentId" value={content.id} /><button className="icon-button" type="submit" aria-label="ทำสำเนา" title="ทำสำเนา"><Copy size={14} /></button></form>
        <form action={deleteContentAction}><input type="hidden" name="contentId" value={content.id} /><ConfirmButton className="icon-button" type="submit" aria-label="ลบ" title="ลบ" message={`ลบ "${content.title}"? ข้อมูลจะถูก soft-delete และสามารถกู้คืนได้`}><Trash2 size={14} /></ConfirmButton></form>
      </div></td>
    </tr>; })}</tbody></table>{!filtered.length && <div className="empty-state admin-table-empty"><Search size={28} /><h3>ไม่พบเนื้อหาที่ตรงกับตัวกรอง</h3><p>ลองเปลี่ยนคำค้น สถานะ หรือ Visibility</p></div>}</div>
    {filtered.length > 0 && <form id="bulk-form" action={bulkUpdateContentAction} className="bulk-actions-bar">
      <span style={{ fontSize: ".72rem", color: "#747580" }}>Bulk actions:</span>
      <button type="submit" name="bulkAction" value="publish" className="status-action-button"><Globe2 size={13} /> เผยแพร่ที่เลือก</button>
      <button type="submit" name="bulkAction" value="archive" className="status-action-button"><Archive size={13} /> เก็บถาวรที่เลือก</button>
      <span className="bulk-divider" aria-hidden="true" />
      <label className="bulk-slot-label">
        <span>เริ่มคิว</span>
        <input type="date" name="startDate" defaultValue={nextSlot.dateStr} aria-label="วันที่เริ่มจัดคิว" />
      </label>
      <select name="startSlot" defaultValue={nextSlot.slot} aria-label="รอบแรกที่เริ่มจัดคิว">
        {PUBLISH_SLOTS.map((slot) => <option key={slot} value={slot}>{slot} น.</option>)}
      </select>
      <button type="submit" formAction={bulkScheduleBySeriesAction} className="primary-button" style={{ minHeight: 34, padding: "0 12px", fontSize: ".74rem" }}>
        <ListOrdered size={13} /> ตั้งเวลาเรียงตาม Series (07:00 / 12:00 / 17:00)
      </button>
      <span className="bulk-divider" aria-hidden="true" />
      <ConfirmButton type="submit" name="bulkAction" value="delete" className="danger-button" message="ลบรายการที่เลือก?"><Trash2 size={13} /> ลบที่เลือก</ConfirmButton>
    </form>}
    </>}

    {trashedContents.length > 0 && (
      <details className="admin-panel" style={{ marginTop: 24 }}>
        <summary className="panel-head" style={{ cursor: "pointer" }}>
          <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
            <Trash2 size={15} /> ถังขยะ (Trash · {trashedContents.length} รายการ)
          </h3>
        </summary>
        <div className="panel-body">
          <p className="muted" style={{ fontSize: ".82rem", marginTop: 0 }}>
            รายการที่ลบแบบ soft-delete สามารถกู้คืนกลับมาเป็นฉบับร่าง (Private) หรือลบออกจากฐานข้อมูลถาวรได้
          </p>
          <ul className="scheduled-simple-list">
            {trashedContents.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.title}</strong>
                  <span className="muted"> · /{item.slug}</span>
                  {item.deletedAt && (
                    <span className="muted" style={{ fontSize: ".78rem", marginLeft: 8 }}>
                      ลบเมื่อ {formatBangkokDateTime(item.deletedAt.toISOString())}
                    </span>
                  )}
                </div>
                <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <form action={restoreDeletedContentAction}>
                    <input type="hidden" name="contentId" value={item.id} />
                    <button className="secondary-button" type="submit" style={{ fontSize: ".78rem", padding: "5px 10px" }}>
                      <RotateCcw size={13} /> กู้คืน
                    </button>
                  </form>
                  <form action={permanentlyDeleteContentAction}>
                    <input type="hidden" name="contentId" value={item.id} />
                    <ConfirmButton
                      className="danger-button"
                      type="submit"
                      message={`ลบ "${item.title}" ถาวรออกจากฐานข้อมูล? การกระทำนี้ไม่สามารถย้อนกลับได้`}
                    >
                      <Trash2 size={13} /> ลบถาวร
                    </ConfirmButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </details>
    )}

  </main>;
}