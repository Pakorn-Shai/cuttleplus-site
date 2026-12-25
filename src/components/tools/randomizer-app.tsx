"use client";

import { FileSpreadsheet, RotateCcw, ShieldCheck, Shuffle, Sparkles, Upload } from "lucide-react";
import { useMemo, useState } from "react";

interface SheetData {
  name: string;
  headers: string[];
  rows: string[][];
}

const PRESETS: Record<string, { label: string; items: string[] }> = {
  food: {
    label: "สุ่มเมนูอาหารกลางวัน",
    items: ["กะเพราหมูกรอบไข่ดาว", "ข้าวมันไก่", "ก๋วยเตี๋ยวต้มยำ", "ราเมงทงคตสึ", "ส้มตำไก่ย่าง", "ข้าวผัดปู", "ผัดไทยกุ้งสด", "แกงกะหรี่ญี่ปุ่น", "สุกี้น้ำ"],
  },
  names: {
    label: "ตัวอย่างรายชื่อจับฉลาก",
    items: ["สมชาย", "สมหญิง", "อนันต์", "พิมพ์ชนก", "กิตติ", "นภัสสร", "ธนพล", "ปวีณา"],
  },
};

function parseCsvText(text: string): SheetData {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (!lines.length) return { name: "CSV", headers: [], rows: [] };

  const delimiter = lines[0].includes("\t") ? "\t" : ",";
  const parseLine = (line: string) => {
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === "\"") {
        if (inQuotes && line[i + 1] === "\"") {
          current += "\"";
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cells.push(current.trim());
        current = "";
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  };

  const matrix = lines.map(parseLine);
  const maxCols = Math.max(...matrix.map((r) => r.length), 1);
  const headers = Array.from({ length: maxCols }, (_, i) => matrix[0][i] || `Column ${i + 1}`);
  const rows = matrix.slice(1);
  return { name: "CSV / Text", headers, rows };
}

/**
 * Pure browser-side .xlsx reader using built-in DecompressionStream (no server upload, zero external packages).
 */
async function parseXlsxInBrowser(buffer: ArrayBuffer): Promise<SheetData[]> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const files = new Map<string, Uint8Array>();

  // Locate ZIP End of Central Directory
  let eocdOffset = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) throw new Error("INVALID_ZIP");

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const entryCount = view.getUint16(eocdOffset + 10, true);
  const decoder = new TextDecoder("utf-8");

  let cursor = cdOffset;
  for (let idx = 0; idx < entryCount; idx++) {
    if (view.getUint32(cursor, true) !== 0x02014b50) break;
    const method = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);
    const fileName = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
    cursor += 46 + nameLen + extraLen + commentLen;

    const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
    const rawSlice = bytes.subarray(dataStart, dataStart + compressedSize);

    if (method === 0) {
      files.set(fileName, rawSlice);
    } else if (method === 8 && typeof DecompressionStream !== "undefined") {
      const ds = new DecompressionStream("deflate-raw");
      const writer = ds.writable.getWriter();
      void writer.write(new Uint8Array(rawSlice));
      void writer.close();
      const out = await new Response(ds.readable).arrayBuffer();
      files.set(fileName, new Uint8Array(out));
    }
  }

  const domParser = new DOMParser();
  const sharedStrings: string[] = [];
  const ssBytes = files.get("xl/sharedStrings.xml");
  if (ssBytes) {
    const ssDoc = domParser.parseFromString(decoder.decode(ssBytes), "application/xml");
    ssDoc.querySelectorAll("si").forEach((si) => {
      const text = Array.from(si.querySelectorAll("t")).map((t) => t.textContent ?? "").join("");
      sharedStrings.push(text);
    });
  }

  const wbBytes = files.get("xl/workbook.xml");
  const sheetNames: string[] = [];
  if (wbBytes) {
    const wbDoc = domParser.parseFromString(decoder.decode(wbBytes), "application/xml");
    wbDoc.querySelectorAll("sheet").forEach((s) => {
      sheetNames.push(s.getAttribute("name") || `Sheet ${sheetNames.length + 1}`);
    });
  }

  const sheetFiles = Array.from(files.keys())
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  const colRefToIndex = (ref: string) => {
    const letters = ref.replace(/\d+/g, "").toUpperCase();
    let idx = 0;
    for (let i = 0; i < letters.length; i++) idx = idx * 26 + (letters.charCodeAt(i) - 64);
    return Math.max(0, idx - 1);
  };

  const results: SheetData[] = [];
  sheetFiles.forEach((key, sheetIdx) => {
    const xml = decoder.decode(files.get(key)!);
    const doc = domParser.parseFromString(xml, "application/xml");
    const matrix: string[][] = [];
    doc.querySelectorAll("sheetData > row").forEach((rowEl) => {
      const rowValues: string[] = [];
      rowEl.querySelectorAll("c").forEach((cell) => {
        const ref = cell.getAttribute("r") || "";
        const colIdx = ref ? colRefToIndex(ref) : rowValues.length;
        const type = cell.getAttribute("t");
        let val = "";
        if (type === "s") {
          const sIdx = Number(cell.querySelector("v")?.textContent ?? -1);
          val = sharedStrings[sIdx] ?? "";
        } else if (type === "inlineStr") {
          val = Array.from(cell.querySelectorAll("t")).map((t) => t.textContent ?? "").join("");
        } else {
          val = cell.querySelector("v")?.textContent ?? "";
        }
        rowValues[colIdx] = val.trim();
      });
      if (rowValues.some((v) => v && v.trim().length > 0)) {
        matrix.push(rowValues.map((v) => v ?? ""));
      }
    });

    if (matrix.length > 0) {
      const maxCols = Math.max(...matrix.map((r) => r.length), 1);
      const headers = Array.from({ length: maxCols }, (_, i) => matrix[0][i] || `Column ${i + 1}`);
      results.push({
        name: sheetNames[sheetIdx] || `Sheet ${sheetIdx + 1}`,
        headers,
        rows: matrix.slice(1).map((r) => Array.from({ length: maxCols }, (_, i) => r[i] ?? "")),
      });
    }
  });

  if (!results.length) throw new Error("EMPTY_WORKBOOK");
  return results;
}

export function RandomizerApp() {
  const [rawText, setRawText] = useState(PRESETS.food.items.join("\n"));
  const [deduplicate, setDeduplicate] = useState(true);
  const [excludeWinners, setExcludeWinners] = useState(true);
  const [winners, setWinners] = useState<string[]>([]);
  const [currentWinner, setCurrentWinner] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);

  // Excel / CSV client import state
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [colIdx, setColIdx] = useState(0);
  const [fileError, setFileError] = useState("");
  const [loadedFileName, setLoadedFileName] = useState("");

  const allItems = useMemo(() => {
    const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return deduplicate ? [...new Set(lines)] : lines;
  }, [rawText, deduplicate]);

  const availablePool = useMemo(() => {
    if (!excludeWinners) return allItems;
    const picked = new Set(winners);
    return allItems.filter((item) => !picked.has(item));
  }, [allItems, winners, excludeWinners]);

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setFileError("");
    if (file.size > 10 * 1024 * 1024) {
      setFileError("ไฟล์มีขนาดใหญ่เกิน 10 MB กรุณาเลือกไฟล์ขนาดเล็กลง");
      return;
    }

    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith(".csv") || lower.endsWith(".tsv") || lower.endsWith(".txt")) {
        const text = await file.text();
        const parsed = parseCsvText(text);
        if (!parsed.headers.length) throw new Error("EMPTY");
        setSheets([parsed]);
        setSheetIdx(0);
        setColIdx(0);
        setLoadedFileName(file.name);
        applySheetColumn(parsed, 0);
      } else if (lower.endsWith(".xlsx")) {
        const parsedSheets = await parseXlsxInBrowser(await file.arrayBuffer());
        setSheets(parsedSheets);
        setSheetIdx(0);
        setColIdx(0);
        setLoadedFileName(file.name);
        applySheetColumn(parsedSheets[0], 0);
      } else {
        setFileError("รองรับเฉพาะไฟล์ .xlsx, .csv, .tsv และ .txt เท่านั้น");
      }
    } catch {
      setFileError("ไม่สามารถอ่านไฟล์นี้ได้ กรุณาตรวจสอบว่าเป็นไฟล์ .xlsx หรือ .csv ที่ไม่เสียหายและไม่ใส่รหัสผ่าน");
    }
  }

  function applySheetColumn(sheet: SheetData, column: number) {
    const values = sheet.rows.map((r) => (r[column] ?? "").trim()).filter(Boolean);
    setRawText(values.join("\n"));
    setWinners([]);
    setCurrentWinner(null);
  }

  function pickRandom() {
    if (!availablePool.length || spinning) return;
    setSpinning(true);
    let ticks = 0;
    const totalTicks = 12;
    const timer = window.setInterval(() => {
      const preview = availablePool[Math.floor(Math.random() * availablePool.length)];
      setCurrentWinner(preview);
      ticks++;
      if (ticks >= totalTicks) {
        window.clearInterval(timer);
        const randomBuffer = new Uint32Array(1);
        window.crypto.getRandomValues(randomBuffer);
        const chosen = availablePool[randomBuffer[0] % availablePool.length];
        setCurrentWinner(chosen);
        setWinners((prev) => [chosen, ...prev]);
        setSpinning(false);
      }
    }, 65);
  }

  return (
    <div className="tool-workspace">
      <div className="tool-privacy-banner" style={{ marginTop: 0 }}>
        <ShieldCheck size={18} />
        <div>
          <strong>ประมวลผลในเบราว์เซอร์ 100%</strong>
          <p>ไฟล์ Excel/CSV และรายชื่อของคุณจะไม่อัปโหลดไปยังเซิร์ฟเวอร์ ไม่บันทึกถาวร และหายทันทีเมื่อปิดหน้าเว็บ</p>
        </div>
      </div>

      <div className="randomizer-grid">
        <section className="randomizer-input-panel">
          <div className="randomizer-presets">
            {Object.entries(PRESETS).map(([key, preset]) => (
              <button
                key={key}
                type="button"
                className="secondary-button"
                onClick={() => {
                  setRawText(preset.items.join("\n"));
                  setWinners([]);
                  setCurrentWinner(null);
                  setSheets([]);
                  setLoadedFileName("");
                }}
              >
                {preset.label}
              </button>
            ))}
            <label className="secondary-button file-upload-btn">
              <Upload size={14} /> นำเข้า Excel (.xlsx) / CSV
              <input type="file" accept=".xlsx,.csv,.tsv,.txt" onChange={(e) => void handleFileUpload(e)} hidden />
            </label>
          </div>

          {fileError && <p className="upload-error" role="alert">{fileError}</p>}

          {sheets.length > 0 && (
            <div className="excel-picker-bar">
              <span><FileSpreadsheet size={15} /> {loadedFileName}</span>
              <select
                aria-label="เลือกชีต"
                value={sheetIdx}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setSheetIdx(next);
                  setColIdx(0);
                  applySheetColumn(sheets[next], 0);
                }}
              >
                {sheets.map((s, i) => <option key={s.name} value={i}>Sheet: {s.name}</option>)}
              </select>
              <select
                aria-label="เลือกคอลัมน์"
                value={colIdx}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setColIdx(next);
                  applySheetColumn(sheets[sheetIdx], next);
                }}
              >
                {sheets[sheetIdx].headers.map((h, i) => <option key={`${h}-${i}`} value={i}>คอลัมน์: {h}</option>)}
              </select>
            </div>
          )}

          <label className="meta-field" style={{ marginTop: 12 }}>
            <span>รายการที่จะสุ่ม (1 บรรทัดต่อ 1 รายการ · เหลือสุ่มได้ {availablePool.length}/{allItems.length})</span>
            <textarea
              rows={10}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="พิมพ์รายชื่อหรือเมนูที่ต้องการสุ่ม บรรทัดละ 1 รายการ..."
            />
          </label>

          <div className="randomizer-options">
            <label className="checkbox-inline">
              <input type="checkbox" checked={deduplicate} onChange={(e) => setDeduplicate(e.target.checked)} />
              ตัดรายการซ้ำอัตโนมัติ
            </label>
            <label className="checkbox-inline">
              <input type="checkbox" checked={excludeWinners} onChange={(e) => setExcludeWinners(e.target.checked)} />
              ไม่สุ่มซ้ำผู้ที่ได้รางวัลแล้ว
            </label>
          </div>
        </section>

        <section className="randomizer-stage-panel">
          <div className={`randomizer-result-box${spinning ? " is-spinning" : ""}`} aria-live="polite">
            <span className="eyebrow">ผลการสุ่ม</span>
            <h2>{currentWinner ?? "พร้อมสุ่มแล้ว!"}</h2>
            <p className="muted">
              {availablePool.length === 0 && allItems.length > 0
                ? "สุ่มครบทุกรายการแล้ว กดล้างประวัติเพื่อสุ่มใหม่"
                : `ตัวเลือกที่เหลือในรอบนี้: ${availablePool.length} รายการ`}
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginTop: 18 }}>
              <button
                type="button"
                className="primary-button"
                disabled={availablePool.length === 0 || spinning}
                onClick={pickRandom}
              >
                <Shuffle size={16} /> {spinning ? "กำลังสุ่ม..." : "สุ่มเลย!"}
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setWinners([]);
                  setCurrentWinner(null);
                }}
              >
                <RotateCcw size={15} /> ล้างประวัติ
              </button>
            </div>
          </div>

          {winners.length > 0 && (
            <div className="randomizer-history">
              <h3><Sparkles size={15} /> ลำดับผู้ที่ถูกสุ่มแล้ว ({winners.length})</h3>
              <ol>
                {winners.map((w, idx) => (
                  <li key={`${w}-${idx}`}>
                    <span>#{winners.length - idx}</span>
                    <strong>{w}</strong>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
