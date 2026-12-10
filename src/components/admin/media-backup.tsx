"use client";

import { useState } from "react";

type Report = { dryRun: boolean; files: number; legacy: number };

export function MediaBackup() {
  const [file, setFile] = useState<File>();
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(mode: "preview" | "restore") {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/backup/media", { method: "POST", body: file, headers: { "x-restore-mode": mode } });
      const result = await response.json() as Report & { error?: string };
      if (!response.ok) throw new Error(result.error || "ดำเนินการไม่สำเร็จ");
      setReport(result);
    } catch (error) {
      setReport(undefined);
      setError(error instanceof Error ? error.message : "ดำเนินการไม่สำเร็จ");
    } finally { setBusy(false); }
  }

  return <section className="admin-panel notion-import-panel">
    <div className="panel-head"><h3>สำรองและกู้ไฟล์สื่อ</h3></div>
    <div className="panel-body">
      <p>เก็บ Media ZIP ควบคู่กับ Database JSON ในช่วงที่หยุดแก้ไขชั่วคราว กู้ฐานข้อมูลที่ตรงกันก่อนกู้ Media ZIP</p>
      <div className="editor-actions">
        <a className="secondary-button" href="/api/admin/backup">ดาวน์โหลด Database JSON</a>
        <a className="secondary-button" href="/api/admin/backup/media">ดาวน์โหลด Media ZIP</a>
      </div>
      <label className="import-field">Media ZIP<input type="file" accept=".zip,application/zip" disabled={busy} onChange={(event) => { setFile(event.target.files?.[0]); setReport(undefined); setError(""); }} /></label>
      <div className="editor-actions">
        <button className="secondary-button" type="button" disabled={!file || busy} onClick={() => void run("preview")}>ตรวจความครบถ้วน</button>
        <button className="primary-button" type="button" disabled={!report?.dryRun || busy} onClick={() => void run("restore")}>ยืนยันกู้ไฟล์</button>
      </div>
      {busy && <p role="status">กำลังตรวจไฟล์</p>}
      {report && <p role="status">{report.dryRun ? "ตรวจผ่าน" : "กู้ไฟล์สำเร็จ"} · {report.files} ไฟล์ · สื่อจากระบบเดิม {report.legacy} ไฟล์</p>}
      {error && <p className="admin-notice error" role="alert">{error}</p>}
    </div>
  </section>;
}
