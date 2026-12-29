import { z } from "zod";
import { blockToPlainText, blockToSafeHtml } from "./blocks/registry";
import { contentBlockSchema } from "./blocks/schema";
import { createSlug } from "./slug";
import type { ContentBlock } from "./types";
import type { LearningBlock } from "./learning-blocks";
import { nativeLearningBlockType } from "./learning-blocks";

export { contentBlockSchema, structuredOutputSchema } from "./blocks/schema";

const storedDocumentSchema = z.object({
  version: z.literal(1),
  readerBlocks: z.array(contentBlockSchema),
  editorBlocks: z.array(z.unknown()).optional(),
});

export interface StoredContentDocument {
  version: 1;
  readerBlocks: ContentBlock[];
  editorBlocks?: unknown[];
}

export interface ContentHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

export interface ContentArtifacts {
  blocks: ContentBlock[];
  plainText: string;
  html: string;
  headings: ContentHeading[];
}

export function createStoredDocument(readerBlocks: ContentBlock[], editorBlocks?: unknown[]): StoredContentDocument {
  return { version: 1, readerBlocks, editorBlocks };
}

export function parseStoredDocument(value: unknown): StoredContentDocument {
  const stored = storedDocumentSchema.safeParse(value);
  if (stored.success) return stored.data;

  const legacyBlocks = z.array(contentBlockSchema).safeParse(value);
  return createStoredDocument(legacyBlocks.success ? legacyBlocks.data : []);
}

type EditorInline = { type?: string; text?: string };
type EditorTableCell = string | EditorInline[] | { type?: string; content?: EditorInline[] | string };
type EditorTableContent = { type: "tableContent"; headerRows?: number; headerCols?: number; columnWidths?: (number | undefined)[]; rows: { cells: EditorTableCell[] }[] };
type EditorBlock = { id?: string; type?: string; props?: Record<string, unknown>; content?: EditorInline[] | EditorTableContent | string; children?: EditorBlock[] };

const VALID_EDITOR_BLOCK_TYPES = new Set([
  "paragraph",
  "heading",
  "bulletListItem",
  "numberedListItem",
  "checkListItem",
  "toggleListItem",
  "codeBlock",
  "table",
  "divider",
  "file",
  "audio",
  "video",
  "executableCode",
  "formulaExample",
  "automationScript",
  "calloutBlock",
  "toggleBlock",
  "quoteBlock",
  "imageBlock",
  "embedBlock",
]);

function extractInlineText(content: EditorInline[] | string | undefined): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content)) return content.map((item) => item?.text ?? "").join("");
  return "";
}

function extractTableCellText(cell: EditorTableCell): string {
  if (typeof cell === "string") return cell;
  if (Array.isArray(cell)) return extractInlineText(cell);
  if (cell && typeof cell === "object" && "content" in cell) {
    return extractInlineText(cell.content);
  }
  return "";
}

function isTableContent(content: EditorBlock["content"]): content is EditorTableContent {
  return Boolean(content && typeof content === "object" && !Array.isArray(content) && content.type === "tableContent" && Array.isArray(content.rows));
}

function toBlockNoteTable(id: string, headers: string[], rows: string[][]): Record<string, unknown> {
  const colCount = Math.max(1, headers.length, ...rows.map((r) => r.length));
  const normalizeRow = (cells: string[]) => ({
    cells: Array.from({ length: colCount }, (_, idx) => [{ type: "text", text: cells[idx] ?? "", styles: {} }]),
  });
  return {
    id,
    type: "table",
    props: {},
    content: {
      type: "tableContent",
      headerRows: 1,
      rows: [normalizeRow(headers), ...rows.map(normalizeRow)],
    },
    children: [],
  };
}

function learningBlockFromEditor(block: EditorBlock): LearningBlock | null {
  if (block.type !== "executableCode" && block.type !== "formulaExample" && block.type !== "automationScript") return null;
  if (typeof block.props?.data !== "string") return null;
  try {
    const parsed = contentBlockSchema.safeParse(JSON.parse(block.props.data));
    if (parsed.success && (parsed.data.type === "executable-code" || parsed.data.type === "formula-example" || parsed.data.type === "automation-script")) return parsed.data;
  } catch {}
  return null;
}

export function learningBlocksFromEditorBlocks(value: unknown[]): LearningBlock[] {
  return value.flatMap((raw) => {
    const block = learningBlockFromEditor(raw as EditorBlock);
    return block ? [block] : [];
  });
}

export function learningBlockToEditorBlock(block: LearningBlock) {
  return { id: block.id, type: nativeLearningBlockType(block.type), props: { data: JSON.stringify(block) }, children: [] };
}

export function mergeLearningBlocksIntoEditorBlocks(editorBlocks: unknown[], readerBlocks: ContentBlock[]) {
  const learningBlocks = readerBlocks.filter((block): block is LearningBlock => block.type === "executable-code" || block.type === "formula-example" || block.type === "automation-script");
  const learningIds = new Set(learningBlocks.map((block) => block.id));
  const withoutLegacyRepresentations = editorBlocks.filter((raw) => {
    const block = raw as EditorBlock;
    return !learningBlockFromEditor(block) && (!block.id || !learningIds.has(block.id));
  });
  return [...withoutLegacyRepresentations, ...learningBlocks.map(learningBlockToEditorBlock)];
}

function editorText(block: EditorBlock): string {
  if (typeof block.content === "string") return block.content;
  if (Array.isArray(block.content)) return block.content.map((item) => item?.text ?? "").join("");
  return "";
}

// Recursively extract text from a block, walking nested children (e.g. tableCell → paragraph → text).
function deepText(block: EditorBlock): string {
  const parts: string[] = [];
  const own = editorText(block);
  if (own) parts.push(own);
  for (const child of block.children ?? []) parts.push(deepText(child as EditorBlock));
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

function extractLegacyTableRows(block: EditorBlock): { headers: string[]; rows: string[][] } {
  const headers: string[] = [];
  const rows: string[][] = [];
  const walkRows = (node: EditorBlock) => {
    for (const child of node.children ?? []) {
      const row = child as EditorBlock;
      if (row.type === "tableRow") {
        const cells = (row.children ?? []).map((cell) => deepText(cell as EditorBlock));
        if (headers.length === 0) headers.push(...cells);
        else rows.push(cells);
      } else {
        walkRows(row);
      }
    }
  };
  walkRows(block);
  return { headers, rows };
}

/**
 * Sanitize stored editorBlocks before passing them into BlockNote:
 * - Upgrades legacy `tableBlock` nodes to native BlockNote `table` (`tableContent`).
 * - Converts any unregistered block type safely into a `paragraph` so BlockNote never crashes.
 * - Deduplicates block IDs and guarantees at least one block.
 */
export function sanitizeEditorBlocks(value: unknown[]): unknown[] {
  const seenIds = new Set<string>();
  const uniqueId = (rawId: string | undefined, fallbackIndex: number): string => {
    const base = rawId && rawId.trim() ? rawId.trim() : `block-${fallbackIndex}`;
    let candidate = base;
    let suffix = 2;
    while (seenIds.has(candidate)) candidate = `${base}-${suffix++}`;
    seenIds.add(candidate);
    return candidate;
  };

  const sanitized: unknown[] = [];

  for (let i = 0; i < value.length; i++) {
    const raw = value[i];
    if (!raw || typeof raw !== "object") continue;
    const block = raw as EditorBlock;
    const id = uniqueId(block.id, i);

    if (block.type === "tableBlock") {
      const { headers, rows } = extractLegacyTableRows(block);
      if (headers.length > 0) {
        sanitized.push(toBlockNoteTable(id, headers, rows));
      }
      continue;
    }

    if (block.type === "table") {
      if (isTableContent(block.content)) {
        const normalizedRows = block.content.rows.map((row) => ({
          cells: (row.cells ?? []).map((cell) => [{ type: "text", text: extractTableCellText(cell), styles: {} }]),
        }));
        if (normalizedRows.length > 0 && normalizedRows[0].cells.length > 0) {
          sanitized.push({
            id,
            type: "table",
            props: {},
            content: {
              type: "tableContent",
              headerRows: block.content.headerRows ?? 1,
              rows: normalizedRows,
            },
            children: [],
          });
        }
      } else {
        const { headers, rows } = extractLegacyTableRows(block);
        if (headers.length > 0) sanitized.push(toBlockNoteTable(id, headers, rows));
      }
      continue;
    }

    if (!block.type || !VALID_EDITOR_BLOCK_TYPES.has(block.type)) {
      const fallback = deepText(block);
      if (fallback) {
        sanitized.push({
          id,
          type: "paragraph",
          content: [{ type: "text", text: fallback, styles: {} }],
          children: [],
        });
      }
      continue;
    }

    sanitized.push({ ...block, id });
  }

  return sanitized.length > 0
    ? sanitized
    : [{ id: "empty-0", type: "paragraph", content: [{ type: "text", text: "", styles: {} }], children: [] }];
}

export function editorBlocksToReaderBlocks(value: unknown[]): ContentBlock[] {
  const result: ContentBlock[] = [];
  const listItems: string[] = [];

  const flushList = () => {
    if (!listItems.length) return;
    result.push({ id: `list-${result.length}`, type: "list", items: listItems.splice(0) });
  };

  for (const raw of value) {
    const block = raw as EditorBlock;
    const learningBlock = learningBlockFromEditor(block);
    if (learningBlock) {
      flushList();
      result.push(learningBlock);
      continue;
    }
    const id = block.id ?? `block-${result.length}`;
    const text = editorText(block);

    if (block.type === "bulletListItem" || block.type === "numberedListItem" || block.type === "checkListItem") {
      if (text) listItems.push(text);
      continue;
    }

    flushList();

    // Table block: support native BlockNote v0.52 tableContent AND legacy nested tableRow/tableCell
    if (block.type === "tableBlock" || block.type === "table") {
      if (isTableContent(block.content)) {
        const allRows = block.content.rows.map((row) => (row.cells ?? []).map(extractTableCellText));
        if (allRows.length > 0 && allRows[0].length > 0) {
          result.push({ id, type: "table", headers: allRows[0], rows: allRows.slice(1) });
        }
      } else {
        const { headers, rows } = extractLegacyTableRows(block);
        if (headers.length > 0) {
          result.push({ id, type: "table", headers, rows });
        }
      }
      continue;
    }

    // Rich block round-trip: callout, toggle, quote
    if (block.type === "calloutBlock") {
      result.push({ id, type: "callout", tone: (block.props?.tone as "note" | "tip" | "warning") ?? "note", title: String(block.props?.title ?? ""), text });
    } else if (block.type === "toggleBlock") {
      result.push({ id, type: "toggle", title: String(block.props?.title ?? ""), text, open: Boolean(block.props?.open) });
    } else if (block.type === "quoteBlock") {
      const attribution = block.props?.attribution ? String(block.props.attribution) : undefined;
      result.push({ id, type: "quote", text, ...(attribution ? { attribution } : {}) });
    } else if (block.type === "imageBlock") {
      const src = String(block.props?.src ?? "");
      const alt = String(block.props?.alt ?? "");
      const caption = block.props?.caption ? String(block.props.caption) : undefined;
      const width = Number(block.props?.width) || undefined;
      const height = Number(block.props?.height) || undefined;
      if (src) result.push({ id, type: "image", src, alt, ...(caption ? { caption } : {}), ...(width ? { width } : {}), ...(height ? { height } : {}) });
    } else if (block.type === "embedBlock") {
      const url = String(block.props?.url ?? "");
      const embedType = (block.props?.embedType as "youtube" | "vimeo" | "other") ?? "other";
      const caption = block.props?.caption ? String(block.props.caption) : undefined;
      if (url) result.push({ id, type: "embed", url, embedType, ...(caption ? { caption } : {}) });
    } else if (block.type === "heading") {
      result.push({ id, type: "heading", level: block.props?.level === 3 ? 3 : 2, text });
    } else if (block.type === "codeBlock") {
      result.push({ id, type: "code", language: String(block.props?.language ?? "text"), code: text });
    } else if (text) {
      result.push({ id, type: "paragraph", text });
    }
  }

  flushList();
  return result;
}

export function blocksPlainText(blocks: ContentBlock[]): string {
  return blocks.map(blockToPlainText).join("\n");
}

export function buildContentArtifacts(blocks: ContentBlock[]): ContentArtifacts {
  const counts = new Map<string, number>();
  const normalized = blocks.map((block) => {
    if (block.type !== "heading") return block;
    const base = createSlug(block.text) || "section";
    const count = (counts.get(base) ?? 0) + 1;
    counts.set(base, count);
    return { ...block, id: count === 1 ? base : `${base}-${count}` };
  });
  return {
    blocks: normalized,
    plainText: blocksPlainText(normalized),
    html: blocksToSafeHtml(normalized),
    headings: normalized.flatMap((block) => block.type === "heading" ? [{ id: block.id, level: block.level, text: block.text }] : []),
  };
}

export function blocksToSafeHtml(blocks: ContentBlock[]): string {
  return blocks.map(blockToSafeHtml).join("\n");
}

export function readerBlocksToEditorBlocks(blocks: ContentBlock[]): unknown[] {
  return blocks.flatMap<unknown>((block) => {
    if (block.type === "heading") return [{ id: block.id, type: "heading", props: { level: block.level }, content: [{ type: "text", text: block.text, styles: {} }], children: [] }];
    if (block.type === "code") return [{ id: block.id, type: "codeBlock", props: { language: block.language }, content: [{ type: "text", text: block.code, styles: {} }], children: [] }];
    if (block.type === "list") return block.items.map((item, index) => ({ id: `${block.id}-${index}`, type: "bulletListItem", content: [{ type: "text", text: item, styles: {} }], children: [] }));
    if (block.type === "executable-code" || block.type === "formula-example" || block.type === "automation-script") return [learningBlockToEditorBlock(block)];
    // Rich block round-trip: preserve callout, toggle, quote, image, embed
    if (block.type === "callout") return [{ id: block.id, type: "calloutBlock", props: { tone: block.tone, title: block.title }, content: [{ type: "text", text: block.text, styles: {} }], children: [] }];
    if (block.type === "toggle") return [{ id: block.id, type: "toggleBlock", props: { title: block.title, open: block.open ?? false }, content: [{ type: "text", text: block.text, styles: {} }], children: [] }];
    if (block.type === "quote") return [{ id: block.id, type: "quoteBlock", props: { attribution: block.attribution ?? "" }, content: [{ type: "text", text: block.text, styles: {} }], children: [] }];
    if (block.type === "image") return [{ id: block.id, type: "imageBlock", props: { src: block.src, alt: block.alt, caption: block.caption ?? "", width: block.width ?? 0, height: block.height ?? 0 }, children: [] }];
    if (block.type === "embed") return [{ id: block.id, type: "embedBlock", props: { url: block.url, embedType: block.embedType, caption: block.caption ?? "" }, children: [] }];
    if (block.type === "table") {
      return [toBlockNoteTable(block.id, block.headers, block.rows)];
    }
    if (block.type === "query-example") {
      const blocksOut: unknown[] = [
        { id: `${block.id}-title`, type: "heading", props: { level: 3 }, content: [{ type: "text", text: block.title, styles: {} }], children: [] },
        { id: block.id, type: "codeBlock", props: { language: block.dialect === "mongodb" ? "javascript" : "sql" }, content: [{ type: "text", text: block.query, styles: {} }], children: [] },
      ];
      if (block.explanation) {
        blocksOut.push({ id: `${block.id}-exp`, type: "paragraph", content: [{ type: "text", text: block.explanation, styles: {} }], children: [] });
      }
      return blocksOut;
    }
    if (block.type === "faq") {
      return block.items.map((item, index) => ({
        id: `${block.id}-${index}`,
        type: "toggleBlock",
        props: { title: item.question, open: false },
        content: [{ type: "text", text: item.answer, styles: {} }],
        children: [],
      }));
    }
    if (block.type === "steps") {
      return block.items.map((item, index) => ({
        id: `${block.id}-${index}`,
        type: "numberedListItem",
        content: [{ type: "text", text: item.detail ? `${item.step} — ${item.detail}` : item.step, styles: {} }],
        children: [],
      }));
    }
    if (block.type === "takeaways" || block.type === "mistakes" || block.type === "limitations") {
      return block.items.map((item, index) => ({
        id: `${block.id}-${index}`,
        type: "bulletListItem",
        content: [{ type: "text", text: item, styles: {} }],
        children: [],
      }));
    }
    // Fallback for unknown block types: extract text-like content
    const fallbackText = "text" in block && typeof block.text === "string" ? block.text
      : "items" in block && Array.isArray(block.items) ? block.items.map((item: unknown) => typeof item === "string" ? item : (item as { step?: string; question?: string })?.step ?? (item as { question?: string })?.question ?? "").filter(Boolean).join(" ")
      : "code" in block && typeof block.code === "string" ? block.code
      : "query" in block && typeof block.query === "string" ? block.query
      : "expression" in block && typeof block.expression === "string" ? block.expression
      : "";
    return fallbackText ? [{ id: block.id, type: "paragraph", content: [{ type: "text", text: fallbackText, styles: {} }], children: [] }] : [];
  });
}
