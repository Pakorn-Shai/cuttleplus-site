"use client";

import Link from "next/link";
import { useState } from "react";
import type { NotionImportResult } from "@/core/intake/notion";

type Report = { dryRun: boolean; articles: NotionImportResult[] };

export function NotionImportForm() {
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const form = new FormData(event.currentTarget, submitter);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/notion-import", { method: "POST", body: form });
      const result = await response.json() as Report & { error?: string };
      if (!response.ok) throw new Error(result.error || "นำเข้าไม่สำเร็จ");
      setReport(result);
    } catch (error) {
      setReport(undefined);
      setError(error instanceof Error ? error.message : "นำเข้าไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }

  return <section className="admin-panel notion-import-panel">
    <div className="panel-head"><h3>นำเข้าจาก Notion</h3></div>
    <div className="panel-body">
      <p>อัปโหลด Notion export แบบ Markdown &amp; CSV พร้อมไฟล์แนบ เลือกได้ครั้งละ 1–10 หน้า กดตรวจรายการและลิงก์ก่อนสร้างฉบับร่าง</p>
      <form className="import-markdown-form" onSubmit={submit} onChange={() => setReport(undefined)}>
        <label className="import-field">ไฟล์ ZIP<input type="file" name="archive" accept=".zip,application/zip" required /></label>
        <label className="import-field">หน้าที่เลือกในรูปแบบ JSON
          <textarea name="mapping" rows={7} required placeholder={'[\n  { "pageId": "Notion page ID", "categorySlug": "data", "existingSlug": "article-to-replace" }\n]'} />
        </label>
        <small>ระบุ existingSlug เฉพาะเมื่อยืนยันว่าตรงกับบทความเดิม ระบุ filePath เมื่อตัวส่งออกไม่ใส่ Page ID ในชื่อไฟล์</small>
        <div className="import-actions">
          <button className="secondary-button" name="mode" value="preview" disabled={busy}>ตรวจรายการ</button>
          <button className="primary-button" name="mode" value="import" disabled={busy || !report?.dryRun}>สร้างฉบับร่าง</button>
        </div>
      </form>
      {busy && <p role="status">กำลังอ่านไฟล์และตรวจบทความ</p>}
      {error && <p role="alert" className="admin-notice error">{error}</p>}
      {report && <div role="status">
        <h4>{report.dryRun ? "ผลตรวจรายการ" : "ผลนำเข้า"}</h4>
        <ul>{report.articles.map((item) => <li key={item.pageId}>
          <strong>{item.title}</strong> · <code>/knowledge/{item.finalSlug}</code> · {item.status}
          {item.id && <Link className="text-link" href={`/admin/content/${item.id}/edit`}> เปิดฉบับร่าง</Link>}
          {item.warnings.length > 0 && <ul>{item.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}
        </li>)}</ul>
      </div>}
    </div>
  </section>;
}
