"use client";

import { useRef, useState } from "react";
import { Shuffle } from "lucide-react";
import { randomIndex } from "@/core/tools/random";
import { columnName, openSpreadsheet, readSheet, spreadsheetLimit } from "@/core/tools/spreadsheet";

export function Randomizer() {
  const [text, setText] = useState("");
  const [book, setBook] = useState<ReturnType<typeof openSpreadsheet>>();
  const [sheet, setSheet] = useState(0);
  const [column, setColumn] = useState(0);
  const [table, setTable] = useState<ReturnType<typeof readSheet>>();
  const [skipHeader, setSkipHeader] = useState(true);
  const [unique, setUnique] = useState(true);
  const [withoutReplacement, setWithoutReplacement] = useState(false);
  const [winners, setWinners] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const latest = useRef(0);

  const candidates = (table ? table.rows.slice(skipHeader ? 1 : 0).map((row) => row[column] ?? "") : text.split(/\r?\n/u))
    .slice(0, 20000).map((value) => value.trim()).filter(Boolean);
  const list = unique || withoutReplacement ? [...new Set(candidates)] : candidates;
  const used = new Set(winners);
  const eligible = withoutReplacement ? list.filter((value) => !used.has(value)) : list;

  function selectSheet(source: ReturnType<typeof openSpreadsheet>, index: number) {
    setError("");
    setWinners([]);
    setSheet(index);
    try {
      const next = readSheet(source, index);
      setTable(next);
      setColumn(next.columns[0] ?? 0);
    } catch (error) {
      setTable({ rows: [], columns: [] });
      setError(error instanceof Error ? error.message : "อ่านชีตนี้ไม่ได้");
    }
  }

  async function load(file?: File) {
    const revision = ++latest.current;
    setBook(undefined);
    setTable(undefined);
    setWinners([]);
    setError("");
    setBusy(false);
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".xlsx") || file.size > spreadsheetLimit) {
      setError("เลือกไฟล์ .xlsx ขนาดไม่เกิน 8 MB");
      return;
    }
    setBusy(true);
    try {
      const bytes = await file.arrayBuffer();
      if (revision !== latest.current) return;
      const source = openSpreadsheet(bytes);
      setBook(source);
      selectSheet(source, 0);
    } catch {
      if (revision === latest.current) setError("เปิดไฟล์ไม่ได้ กรุณาเลือกไฟล์ .xlsx ที่สมบูรณ์และอยู่ในขนาดที่รองรับ");
    } finally {
      if (revision === latest.current) setBusy(false);
    }
  }

  function draw() {
    if (!eligible.length) return;
    const selected = eligible[randomIndex(eligible.length)];
    setWinners((current) => [...current, selected]);
  }

  return <div className="tool-workspace">
    <section className="tool-panel">
      <label className="tool-field">รายการที่ต้องการสุ่ม
        <textarea rows={8} value={text} onChange={(event) => { setText(event.target.value); setWinners([]); }} placeholder={"หนึ่งรายการต่อบรรทัด\nตัวอย่าง · ข้าวมันไก่\nก๋วยเตี๋ยว"} maxLength={500000} disabled={!!book} />
      </label>
      <label className="tool-field">หรือนำเข้าจาก Excel<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => { void load(event.target.files?.[0]); }} /></label>
      <small>ไฟล์และรายการประมวลผลในเบราว์เซอร์ · .xlsx สูงสุด 8 MB</small>
      {busy && <p role="status">กำลังอ่านไฟล์</p>}
      {error && <p className="tool-error" role="alert">{error}</p>}
      {book && <div className="tool-options">
        <label className="tool-field">ชีต<select value={sheet} onChange={(event) => selectSheet(book, Number(event.target.value))}>{book.sheets.map((item, index) => <option key={item.path} value={index}>{item.name}</option>)}</select></label>
        <label className="tool-field">คอลัมน์<select value={column} onChange={(event) => { setColumn(Number(event.target.value)); setWinners([]); }}>{table?.columns.map((index) => <option value={index} key={index}>{columnName(index)}{table.rows[0]?.[index] ? ` · ${table.rows[0][index].slice(0, 80)}` : ""}</option>)}</select></label>
        <label><input type="checkbox" checked={skipHeader} onChange={(event) => { setSkipHeader(event.target.checked); setWinners([]); }} /> ข้ามแถวแรก</label>
      </div>}
      <div className="tool-options">
        <label><input type="checkbox" checked={unique || withoutReplacement} disabled={withoutReplacement} onChange={(event) => { setUnique(event.target.checked); setWinners([]); }} /> ตัดรายการซ้ำ</label>
        <label><input type="checkbox" checked={withoutReplacement} onChange={(event) => { setWithoutReplacement(event.target.checked); setWinners([]); }} /> ตัดผู้ที่ถูกเลือกแล้ว</label>
      </div>
    </section>
    <section className="tool-panel tool-result" aria-label="ผลการสุ่ม">
      <span>{eligible.length.toLocaleString("th-TH")} รายการที่สุ่มได้</span>
      <div className="draw-result" role="status">{winners.at(-1) ?? "พร้อมสุ่มเมื่อมีรายการ"}</div>
      <button type="button" className="primary-button" disabled={busy || !eligible.length} onClick={draw}><Shuffle size={19} /> สุ่มหนึ่งรายการ</button>
      {winners.length > 0 && <button type="button" className="secondary-button" onClick={() => setWinners([])}>ล้างผลการสุ่ม</button>}
      {withoutReplacement && winners.length > 1 && <ol aria-label="รายการที่ถูกเลือกแล้ว">{winners.map((winner, index) => <li key={index}>{winner}</li>)}</ol>}
    </section>
  </div>;
}
