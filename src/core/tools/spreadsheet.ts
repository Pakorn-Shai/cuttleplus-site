import { unzipSync } from "fflate";

export const spreadsheetLimit = 8 * 1024 * 1024;
const expandedLimit = 24 * 1024 * 1024;
const rowLimit = 20_000;
const columnLimit = 256;
const translations = { invalid: "เปิดไฟล์ Excel ไม่ได้ กรุณาเลือกไฟล์ .xlsx ที่ถูกต้อง", large: "ไฟล์หรือตารางเกินขนาดที่รองรับ" };
type SheetRef = { name: string; path: string };
type Spreadsheet = { sheets: SheetRef[]; files: Record<string, Uint8Array>; shared: string[] };

function xmlParser(bytes?: Uint8Array) {
  if (!bytes) throw new Error(translations.invalid);
  const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new Error(translations.invalid);
  const document = new DOMParser().parseFromString(source, "application/xml");
  if (document.getElementsByTagName("parsererror").length) throw new Error(translations.invalid);
  return document;
}

function elements(root: Document | Element, name: string) {
  return Array.from(root.getElementsByTagNameNS("*", name));
}

export function openSpreadsheet(buffer: ArrayBuffer): Spreadsheet {
  if (buffer.byteLength < 4 || buffer.byteLength > spreadsheetLimit) throw new Error(translations.large);
  let expanded = 0;
  let entries = 0;
  const paths = new Set<string>();
  const files = unzipSync(new Uint8Array(buffer), { filter: (file) => {
    entries += 1;
    if (entries > 3000 || paths.has(file.name)) throw new Error(translations.invalid);
    paths.add(file.name);
    if (!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[A-Za-z0-9_.-]+\.xml)$/.test(file.name)) return false;
    expanded += file.originalSize;
    if (expanded > expandedLimit) throw new Error(translations.large);
    return true;
  } });
  const workbook = xmlParser(files["xl/workbook.xml"]);
  const relationships = xmlParser(files["xl/_rels/workbook.xml.rels"]);
  const targets = new Map(elements(relationships, "Relationship").flatMap((item) => {
    const target = item.getAttribute("Target")?.replace(/^\/?xl\//, "");
    const id = item.getAttribute("Id");
    return id && target && /^worksheets\/[A-Za-z0-9_.-]+\.xml$/.test(target) && item.getAttribute("TargetMode") !== "External"
      ? [[id, `xl/${target}`] as const] : [];
  }));
  const sheets = elements(workbook, "sheet").flatMap((sheet) => {
    const id = sheet.getAttribute("r:id") ?? sheet.getAttributeNS("http://purl.oclc.org/ooxml/officeDocument/relationships", "id");
    const path = id ? targets.get(id) : undefined;
    return path && files[path] ? [{ name: sheet.getAttribute("name") || path, path }] : [];
  });
  if (!sheets.length) throw new Error(translations.invalid);
  const shared = files["xl/sharedStrings.xml"] ? elements(xmlParser(files["xl/sharedStrings.xml"]), "si").map((item) =>
    elements(item, "t").map((node) => node.textContent ?? "").join("")) : [];
  return { sheets, files, shared };
}

function columnIndex(ref: string) {
  const letters = /^([A-Z]+)[1-9][0-9]*$/.exec(ref)?.[1];
  if (!letters || letters.length > 3) return -1;
  return [...letters].reduce((index, letter) => index * 26 + letter.charCodeAt(0) - 64, 0) - 1;
}

export function columnName(index: number) {
  let letters = "";
  for (let value = index + 1; value > 0; value = Math.floor((value - 1) / 26)) {
    letters = String.fromCharCode(65 + (value - 1) % 26) + letters;
  }
  return letters;
}

export function readSheet(book: Spreadsheet, index: number) {
  const sheet = book.sheets[index];
  if (!sheet) return { rows: [], columns: [] };
  const document = xmlParser(book.files[sheet.path]);
  const rows = elements(document, "row");
  if (rows.length > rowLimit) throw new Error(translations.large);
  const columns = new Set<number>();
  const table = rows.map((row) => {
    const cells: string[] = [];
    for (const cell of elements(row, "c")) {
      const index = columnIndex(cell.getAttribute("r") ?? "");
      if (index < 0) continue;
      if (index >= columnLimit) throw new Error(translations.large);
      const type = cell.getAttribute("t");
      const value = elements(cell, "v")[0]?.textContent ?? "";
      if (type === "e") continue;
      const text = type === "inlineStr" ? elements(cell, "t").map((entry) => entry.textContent ?? "").join("") :
        type === "s" ? book.shared[Number(value)] ?? "" : type === "b" ? (value === "1" ? "TRUE" : "FALSE") : value;
      if (text.trim()) {
        columns.add(index);
        cells[index] = text.trim().slice(0, 500);
      }
    }
    return cells;
  });
  return { rows: table, columns: [...columns].sort((a, b) => a - b) };
}
