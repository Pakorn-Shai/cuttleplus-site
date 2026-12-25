import type { Route } from "next";
import Link from "next/link";
import { Bot, CalendarClock, CheckCircle2, Eye, Globe2, KeyRound, Pencil, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";
import { AgentKeyCreator } from "@/components/admin/agent-key-creator";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { parseStoredDocument } from "@/core/content/document";
import { prisma } from "@/lib/prisma";
import { approveAndScheduleMorningAction, reviewAction, revokeAgentKeyAction } from "./actions";

const messages: Record<string, { tone: "success" | "error"; text: string }> = {
  approved_scheduled: { tone: "success", text: "อนุมัติและตั้งเวลาเผยแพร่แล้ว ระบบจะปล่อยบทความอัตโนมัติตามกำหนด (ค่าเริ่มต้น 07:00 น. เวลาไทย)" },
  publish_now: { tone: "success", text: "อนุมัติและเผยแพร่บทความทันทีเรียบร้อยแล้ว" },
  reject_to_draft: { tone: "success", text: "ส่งบทความกลับไปสถานะ Draft แล้ว" },
  revoked: { tone: "success", text: "เพิกถอน Agent API Key แล้ว" },
  incomplete: { tone: "error", text: "บทความยังขาดชื่อ slug หรือเนื้อหา" },
  not_found: { tone: "error", text: "ไม่พบรายการที่ระบุ" },
  invalid: { tone: "error", text: "คำขอไม่ถูกต้อง" },
};

function formatBangkok(date: Date) {
  return date.toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Bangkok" });
}

export default async function AdminAgentPage({ searchParams }: { searchParams: Promise<{ result?: string }> }) {
  const [{ result }, reviewQueue, scheduledItems, apiKeys, agentLogs] = await Promise.all([
    searchParams,
    prisma.content.findMany({
      where: { deletedAt: null, status: "IN_REVIEW" },
      include: { category: true, agentKey: { select: { name: true } }, sources: { select: { id: true } }, seriesItems: { include: { series: { select: { name: true } } } } },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.content.findMany({
      where: { deletedAt: null, status: "SCHEDULED" },
      include: { category: true },
      orderBy: { scheduledAt: "asc" },
      take: 20,
    }),
    prisma.agentApiKey.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.auditLog.findMany({
      where: { action: { startsWith: "AGENT_" } },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const notice = result ? messages[result] : undefined;

  return (
    <main className="admin-content">
      <header className="admin-page-head">
        <div>
          <h2><Bot size={20} style={{ verticalAlign: "middle", marginRight: 6 }} /> คิวตรวจบทความ &amp; External AI Agent API</h2>
          <p>ตรวจบทความที่ AI Agent ส่งมาจาก Notion ตอนเย็น แล้วกดอนุมัติตั้งเวลาเผยแพร่เช้าวันถัดไป (07:00 น.) ในคลิกเดียว</p>
        </div>
      </header>

      {notice && <p className={`admin-notice ${notice.tone}`} role={notice.tone === "error" ? "alert" : "status"}>{notice.text}</p>}

      {/* Review Queue */}
      <section className="admin-panel">
        <div className="panel-head">
          <h3>คิวรอตรวจ (In Review · {reviewQueue.length})</h3>
          <span className="pill">Draft-first · Agent ไม่มีสิทธิ์เผยแพร่เอง</span>
        </div>
        <div className="panel-body">
          {reviewQueue.length === 0 ? (
            <div className="empty-state">
              <CheckCircle2 size={28} />
              <h3>ไม่มีบทความค้างรอตรวจ</h3>
              <p>เมื่อ AI Agent ส่งแพ็กเกจบทความเข้ามาที่ <code>POST /api/agent/v1/drafts</code> รายการจะมาแสดงที่นี่พร้อมปุ่ม Preview และตั้งเวลาเผยแพร่ตอนเช้า</p>
            </div>
          ) : (
            <div className="review-queue-list">
              {reviewQueue.map((item) => {
                const doc = parseStoredDocument(item.contentJson);
                const blocks = doc.readerBlocks;
                const hasSummaryOrAnswer = blocks.some((b) => b.type === "summary" || b.type === "direct-answer");
                const hasHeadings = blocks.some((b) => b.type === "heading");
                const hasSeo = Boolean(item.seoTitle || item.seoDescription);
                return (
                  <article className="review-queue-card" key={item.id}>
                    <div className="review-queue-head">
                      <div>
                        <div className="review-badges">
                          <span className="status-badge in_review">In Review</span>
                          <span className={`status-badge ${item.visibility.toLowerCase()}`}>{item.visibility.toLowerCase()}</span>
                          {item.category && <span className="pill">{item.category.name}</span>}
                          {item.seriesItems[0] && <span className="pill">Series: {item.seriesItems[0].series.name}</span>}
                          {item.agentKey && <span className="pill">Agent: {item.agentKey.name}</span>}
                        </div>
                        <h3>{item.title}</h3>
                        {item.subtitle && <p className="muted">{item.subtitle}</p>}
                        <p>{item.excerpt || "ยังไม่มีคำอธิบายย่อ"}</p>
                      </div>
                      <small className="muted">อัปเดต {formatBangkok(item.updatedAt)}</small>
                    </div>

                    <div className="review-seo-checks">
                      <span className={hasSeo ? "check-ok" : "check-warn"}>{hasSeo ? "✓" : "!"} SEO Meta</span>
                      <span className={hasHeadings ? "check-ok" : "check-warn"}>{hasHeadings ? "✓" : "!"} Headings</span>
                      <span className={hasSummaryOrAnswer ? "check-ok" : "check-warn"}>{hasSummaryOrAnswer ? "✓" : "!"} AEO Summary/Answer</span>
                      <span className={item.sources.length > 0 ? "check-ok" : "check-warn"}>{item.sources.length > 0 ? "✓" : "!"} Sources ({item.sources.length})</span>
                    </div>

                    <div className="review-queue-actions">
                      <Link className="secondary-button" href={`/admin/content/${item.id}/preview` as Route}><Eye size={14} /> Preview ตัวอย่าง</Link>
                      <Link className="secondary-button" href={`/admin/content/${item.id}/edit` as Route}><Pencil size={14} /> แก้ไข</Link>
                      <form action={approveAndScheduleMorningAction}>
                        <input type="hidden" name="contentId" value={item.id} />
                        <button className="primary-button" type="submit"><CalendarClock size={14} /> อนุมัติ &amp; ตั้งเวลาพรุ่งนี้ 07:00 น.</button>
                      </form>
                      <form action={reviewAction}>
                        <input type="hidden" name="contentId" value={item.id} />
                        <input type="hidden" name="decision" value="publish_now" />
                        <button className="status-action-button" type="submit"><Globe2 size={14} /> เผยแพร่ทันที</button>
                      </form>
                      <form action={reviewAction}>
                        <input type="hidden" name="contentId" value={item.id} />
                        <input type="hidden" name="decision" value="reject_to_draft" />
                        <button className="status-action-button" type="submit"><RotateCcw size={14} /> ส่งกลับ Draft</button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Scheduled Morning Publish Queue */}
      <section className="admin-panel">
        <div className="panel-head">
          <h3><CalendarClock size={16} style={{ verticalAlign: "middle", marginRight: 6 }} /> คิวรอเผยแพร่อัตโนมัติ (Scheduled · {scheduledItems.length})</h3>
          <span className="pill">Vercel Schedule · 07:00 น. Asia/Bangkok</span>
        </div>
        <div className="panel-body">
          {scheduledItems.length === 0 ? (
            <p className="muted">ยังไม่มีบทความที่ตั้งเวลาไว้</p>
          ) : (
            <ul className="scheduled-simple-list">
              {scheduledItems.map((item) => (
                <li key={item.id}>
                  <div>
                    <Link href={`/admin/content/${item.id}/edit` as Route}><strong>{item.title}</strong></Link>
                    <span className="muted"> · {item.category?.name ?? "ยังไม่จัดหมวด"}</span>
                  </div>
                  <span className="pill">{item.scheduledAt ? formatBangkok(item.scheduledAt) : "-"}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Agent API Keys */}
      <section className="admin-panel">
        <div className="panel-head">
          <h3><KeyRound size={16} style={{ verticalAlign: "middle", marginRight: 6 }} /> Scoped Agent API Keys</h3>
          <span className="pill"><ShieldCheck size={13} /> เก็บเฉพาะ SHA-256 Hash</span>
        </div>
        <AgentKeyCreator />
        <div className="panel-body">
          {apiKeys.length === 0 ? (
            <p className="muted">ยังไม่มี Agent API Key — สร้างคีย์ด้านบนเพื่อเชื่อมต่อ AI Agent หรือ Daily Pipeline</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr><th>ชื่อ</th><th>Prefix</th><th>Scopes</th><th>สถานะ</th><th>ใช้ล่าสุด</th><th>จัดการ</th></tr>
                </thead>
                <tbody>
                  {apiKeys.map((key) => (
                    <tr key={key.id}>
                      <td><strong>{key.name}</strong></td>
                      <td><code>{key.keyPrefix}…</code></td>
                      <td>{key.scopes.map((s) => <span className="tag" key={s} style={{ marginRight: 4 }}>{s}</span>)}</td>
                      <td><span className={`status-badge ${key.active ? "published" : "archived"}`}>{key.active ? "Active" : "Revoked"}</span></td>
                      <td>{key.lastUsedAt ? formatBangkok(key.lastUsedAt) : "ยังไม่เคยใช้"}</td>
                      <td>
                        {key.active && (
                          <form action={revokeAgentKeyAction}>
                            <input type="hidden" name="keyId" value={key.id} />
                            <ConfirmButton className="danger-button" type="submit" message={`เพิกถอน API Key "${key.name}"? Agent ที่ใช้คีย์นี้จะส่งข้อมูลไม่ได้ทันที`}>
                              <Trash2 size={13} /> เพิกถอน
                            </ConfirmButton>
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* API Quick Reference & Audit Log */}
      <section className="admin-panel">
        <div className="panel-head"><h3>Agent API Endpoints &amp; บันทึกกิจกรรมล่าสุด</h3></div>
        <div className="panel-body">
          <div className="agent-endpoints-ref">
            <p><code>POST /api/agent/v1/drafts</code> — ส่งแพ็กเกจบทความ (<code>schemaVersion: 1</code>, รองรับ <code>requestId</code> กันซ้ำ, สถานะ <code>DRAFT</code>/<code>IN_REVIEW</code> เท่านั้น)</p>
            <p><code>PATCH /api/agent/v1/drafts/[id]</code> — อัปเดต Draft เดิม (ไม่อนุญาตให้แก้บทความที่ Published แล้ว)</p>
            <p><code>POST /api/agent/v1/media</code> — อัปโหลดรูปภาพ / SVG (sanitized) / PDF พร้อม alt text และ provenance</p>
            <p><code>GET /api/admin/scheduled-publish</code> — Cron เผยแพร่บทความตามกำหนด (ตั้งเวลาใน <code>vercel.json</code> ทุกวัน 07:00 น.)</p>
          </div>
          {agentLogs.length > 0 && (
            <ul className="scheduled-simple-list" style={{ marginTop: 16 }}>
              {agentLogs.map((log) => (
                <li key={log.id}>
                  <span><code>{log.action}</code> · {log.entityType} {log.entityId ? `(${log.entityId.slice(0, 10)}…)` : ""}</span>
                  <span className="muted">{formatBangkok(log.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
