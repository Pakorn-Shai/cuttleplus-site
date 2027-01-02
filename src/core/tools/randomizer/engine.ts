import type { RandomizerPreset, SheetData, TeamGroup } from "./types";

export const RANDOMIZER_PRESETS: RandomizerPreset[] = [
  {
    id: "food",
    label: "สุ่มเมนูอาหารกลางวัน",
    shortLabel: "เมนูอาหาร",
    items: [
      "กะเพราหมูกรอบไข่ดาว",
      "ข้าวมันไก่ต้ม+ทอด",
      "ก๋วยเตี๋ยวต้มยำโบราณ",
      "ราเมงทงคตสึ",
      "ส้มตำไทยไก่ย่าง",
      "ข้าวผัดปู",
      "ผัดไทยกุ้งสด",
      "แกงกะหรี่ญี่ปุ่น",
      "สุกี้น้ำรวมมิตร",
      "ข้าวหมูแดงหมูกรอบ",
    ],
  },
  {
    id: "names",
    label: "รายชื่อจับฉลาก",
    shortLabel: "รายชื่อ",
    items: [
      "สมชาย",
      "สมหญิง",
      "อนันต์",
      "พิมพ์ชนก",
      "กิตติ",
      "นภัสสร",
      "ธนพล",
      "ปวีณา",
      "ณัฐวุฒิ",
      "ชลธิชา",
    ],
  },
  {
    id: "icebreaker",
    label: "คำถาม Icebreaker",
    shortLabel: "Icebreaker",
    items: [
      "เมนูโปรดที่กินได้ทั้งสัปดาห์",
      "ทริปในฝันที่อยากไปปีนี้",
      "หนังหรือซีรีส์ที่ดูซ้ำได้ไม่เบื่อ",
      "ทักษะใหม่ที่อยากลองเรียน",
      "เพลงที่เปิดฟังตอนทำงานบ่อยที่สุด",
      "ของใช้ชิ้นเล็กที่คุ้มค่าที่สุดในปีนี้",
      "ถ้ามีวันหยุดเพิ่ม 1 วันจะทำอะไร",
      "เรื่องเล็กๆ ที่ทำให้ยิ้มได้ในสัปดาห์นี้",
    ],
  },
  {
    id: "numbers",
    label: "ตัวเลข 1–12",
    shortLabel: "เลข 1–12",
    items: Array.from({ length: 12 }, (_, i) => `หมายเลข ${i + 1}`),
  },
  {
    id: "decision",
    label: "ตัดสินใจเร็ว",
    shortLabel: "ตัดสินใจ",
    items: ["ลุยเลยตอนนี้", "พักก่อนค่อยคิด", "ทำแบบง่ายที่สุด", "ถามความเห็นเพื่อน", "ลองเปลี่ยนมุมดู", "เลือกข้อแรกที่คิดออก"],
  },
];

/**
 * Cryptographically uniform integer in [0, max) using rejection sampling
 * to eliminate modulo bias from crypto.getRandomValues().
 */
export function secureRandomInt(max: number): number {
  if (!Number.isFinite(max) || max <= 1) return 0;
  const upper = Math.floor(max);

  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.getRandomValues === "function") {
    const range = 0x100000000;
    const limit = Math.floor(range / upper) * upper;
    const buf = new Uint32Array(1);
    let value = 0;
    do {
      globalThis.crypto.getRandomValues(buf);
      value = buf[0];
    } while (value >= limit);
    return value % upper;
  }

  return Math.floor(Math.random() * upper);
}

/**
 * Unbiased Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

/**
 * Uniformly picks `count` distinct items from `pool`.
 */
export function pickMultiple<T>(pool: readonly T[], count: number): T[] {
  const safeCount = Math.max(0, Math.min(Math.floor(count), pool.length));
  if (safeCount === 0) return [];
  const copy = [...pool];
  const picked: T[] = [];
  for (let i = 0; i < safeCount; i++) {
    const j = i + secureRandomInt(copy.length - i);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
    picked.push(copy[i]);
  }
  return picked;
}

/**
 * Splits items randomly into balanced teams (sizes differ by at most 1).
 */
export function splitIntoTeams(items: readonly string[], teamCount: number): TeamGroup[] {
  if (items.length === 0) return [];
  const safeCount = Math.max(2, Math.min(Math.floor(teamCount), items.length, 24));
  const shuffled = shuffleArray(items);
  const groups: TeamGroup[] = Array.from({ length: safeCount }, (_, i) => ({
    index: i,
    name: `ทีม ${i + 1}`,
    members: [],
  }));

  shuffled.forEach((member, idx) => {
    groups[idx % safeCount].members.push(member);
  });

  return groups;
}

/**
 * Parse CSV / TSV / plain text lines without discarding row 0.
 * Users can toggle whether row 0 is treated as a header row.
 */
export function parseCsvText(text: string, sheetName = "CSV / Text"): SheetData {
  const cleaned = text.replace(/^\uFEFF/, "");
  const lines = cleaned.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (!lines.length) {
    return { name: sheetName, rawRows: [], maxCols: 0, hasHeaderDefault: false };
  }

  const firstLine = lines[0];
  const delimiter = firstLine.includes("\t") ? "\t" : firstLine.includes(",") ? "," : null;

  const parseLine = (line: string): string[] => {
    if (!delimiter) return [line.trim()];
    const cells: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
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
  const rawRows = matrix.map((r) => Array.from({ length: maxCols }, (_, i) => r[i] ?? ""));
  const hasHeaderDefault = maxCols > 1;

  return { name: sheetName, rawRows, maxCols, hasHeaderDefault };
}

/**
 * Pure browser-side .xlsx reader using built-in DecompressionStream
 * (zero server upload, zero external dependencies).
 */
export async function parseXlsxInBrowser(buffer: ArrayBuffer): Promise<SheetData[]> {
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
      let text = "";
      for (const child of Array.from(si.children)) {
        const localName = child.localName || child.nodeName;
        if (localName === "t") {
          text += child.textContent ?? "";
        } else if (localName === "r") {
          for (const runChild of Array.from(child.children)) {
            if ((runChild.localName || runChild.nodeName) === "t") {
              text += runChild.textContent ?? "";
            }
          }
        }
        // Intentionally ignore <rPh> (phonetic ruby runs)
      }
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
          const isEl = cell.querySelector("is");
          if (isEl) {
            for (const child of Array.from(isEl.children)) {
              const localName = child.localName || child.nodeName;
              if (localName === "t") {
                val += child.textContent ?? "";
              } else if (localName === "r") {
                for (const runChild of Array.from(child.children)) {
                  if ((runChild.localName || runChild.nodeName) === "t") {
                    val += runChild.textContent ?? "";
                  }
                }
              }
            }
          }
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
      const rawRows = matrix.map((r) => Array.from({ length: maxCols }, (_, i) => r[i] ?? ""));
      results.push({
        name: sheetNames[sheetIdx] || `Sheet ${sheetIdx + 1}`,
        rawRows,
        maxCols,
        hasHeaderDefault: rawRows.length > 1 && maxCols > 1,
      });
    }
  });

  if (!results.length) throw new Error("EMPTY_WORKBOOK");
  return results;
}

export function getSheetColumnLabels(sheet: SheetData, hasHeaderRow: boolean): string[] {
  const firstRow = sheet.rawRows[0] ?? [];
  return Array.from({ length: sheet.maxCols }, (_, i) => {
    const colLetter = indexToColumnLetter(i);
    if (hasHeaderRow && firstRow[i]?.trim()) {
      return `${colLetter}: ${firstRow[i].trim()}`;
    }
    const sample = firstRow[i]?.trim();
    return sample ? `คอลัมน์ ${colLetter} (${sample.slice(0, 18)})` : `คอลัมน์ ${colLetter}`;
  });
}

export function extractSheetColumn(sheet: SheetData, colIdx: number, hasHeaderRow: boolean): string[] {
  const rows = hasHeaderRow ? sheet.rawRows.slice(1) : sheet.rawRows;
  return rows.map((r) => (r[colIdx] ?? "").trim()).filter(Boolean);
}

function indexToColumnLetter(index: number): string {
  let n = index;
  let result = "";
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

/**
 * Generates an Excel-friendly UTF-8 CSV with BOM so Thai text renders accurately.
 */
export function buildCsvExport(headers: string[], rows: string[][]): string {
  const escapeCell = (val: string) => {
    if (/[",\r\n]/.test(val)) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const lines = [headers, ...rows].map((row) => row.map(escapeCell).join(","));
  return `\uFEFF${lines.join("\r\n")}`;
}

export function triggerTextDownload(filename: string, content: string, mime = "text/csv;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Zero-asset subtle Web Audio feedback (muted by default; only runs when user enables sound).
 */
class RandomizerSoundEngine {
  private ctx: AudioContext | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx || this.ctx.state === "closed") {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  playTick(pitchFactor = 1) {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(520 * pitchFactor, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.028);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.032);
    } catch {
      // Ignore audio hardware/policy errors so animation loop never breaks
    }
  }

  playWin() {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const now = ctx.currentTime;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.075;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.09, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.36);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.38);
      });
    } catch {
      // Ignore audio hardware/policy errors
    }
  }
}

export const randomizerSound = new RandomizerSoundEngine();
