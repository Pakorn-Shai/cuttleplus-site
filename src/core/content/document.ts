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
type EditorBlock = { id?: string; type?: string; props?: Record<string, unknown>; content?: EditorInline[] | string | { type: "tableContent"; rows: { cells: (EditorInline[] | { content: EditorInline[] })[] }[] }; children?: EditorBlock[] };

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
  const replacements = new Map(learningBlocks.map((block) => [block.id, block]));
  const merged = editorBlocks.flatMap((raw) => {
    const block = raw as EditorBlock;
    const existing = learningBlockFromEditor(block);
    const id = existing?.id ?? block.id;
    const replacement = id && replacements.get(id);
    if (replacement) {
      replacements.delete(replacement.id);
      return [learningBlockToEditorBlock(replacement)];
    }
    return existing || (id && learningIds.has(id)) ? [] : [raw];
  });
  return [...merged, ...Array.from(replacements.values(), learningBlockToEditorBlock)];
}

function editorText(block: EditorBlock): string {
  if (typeof block.content === "string") return block.content;
  if (Array.isArray(block.content)) return block.content.map((item) => item.text ?? "").join("");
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

export function editorBlocksToReaderBlocks(value: unknown[]): ContentBlock[] {
  const result: ContentBlock[] = [];
  const listItems: string[] = [];
  let listOrdered = false;

  const flushList = () => {
    if (!listItems.length) return;
    result.push({ id: `list-${result.length}`, type: "list", items: listItems.splice(0), ordered: listOrdered });
  };

  for (const raw of value) {
    const block = raw as EditorBlock;
    if (!block || typeof block !== "object") continue;
    if (block.type === "structuredBlock") {
      flushList();
      const structured = parseStructuredEditorBlock(block.props?.data);
      if (structured) result.push({ ...structured, id: block.id ?? structured.id });
      continue;
    }
    const learningBlock = learningBlockFromEditor(block);
    if (learningBlock) {
      flushList();
      result.push(learningBlock);
      continue;
    }
    const id = block.id ?? `block-${result.length}`;
    const text = editorText(block);

    if (block.type === "bulletListItem" || block.type === "numberedListItem" || block.type === "checkListItem") {
      const ordered = block.type === "numberedListItem";
      if (listItems.length && listOrdered !== ordered) flushList();
      listOrdered = ordered;
      if (text) listItems.push(text);
      continue;
    }

    flushList();

    // Table block: flatten nested tableBlock/table → tableRow → tableCell
    if (block.type === "tableBlock" || block.type === "table") {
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
      if (block.content && !Array.isArray(block.content) && typeof block.content === "object" && block.content.type === "tableContent") {
        for (const row of block.content.rows) {
          const cells = row.cells.map((cell) => editorText({ content: Array.isArray(cell) ? cell : cell.content }));
          if (!headers.length) headers.push(...cells);
          else rows.push(cells);
        }
      } else {
        walkRows(block);
      }
      if (headers.length > 0) {
        result.push({ id, type: "table", headers, rows });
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
    if (block.type === "paragraph") return [{ id: block.id, type: "paragraph", content: block.text, children: [] }];
    if (block.type === "heading") return [{ id: block.id, type: "heading", props: { level: block.level }, content: [{ type: "text", text: block.text, styles: {} }], children: [] }];
    if (block.type === "code") return [{ id: block.id, type: "codeBlock", props: { language: block.language }, content: [{ type: "text", text: block.code, styles: {} }], children: [] }];
    if (block.type === "list") return block.items.map((item, index) => ({ id: `${block.id}-${index}`, type: block.ordered ? "numberedListItem" : "bulletListItem", content: [{ type: "text", text: item, styles: {} }], children: [] }));
    if (block.type === "executable-code" || block.type === "formula-example" || block.type === "automation-script") return [learningBlockToEditorBlock(block)];
    // Rich block round-trip: preserve callout, toggle, quote, image, embed
    if (block.type === "callout") return [{ id: block.id, type: "calloutBlock", props: { tone: block.tone, title: block.title }, content: [{ type: "text", text: block.text, styles: {} }], children: [] }];
    if (block.type === "toggle") return [{ id: block.id, type: "toggleBlock", props: { title: block.title, open: block.open ?? false }, content: [{ type: "text", text: block.text, styles: {} }], children: [] }];
    if (block.type === "quote") return [{ id: block.id, type: "quoteBlock", props: { attribution: block.attribution ?? "" }, content: [{ type: "text", text: block.text, styles: {} }], children: [] }];
    if (block.type === "image") return [{ id: block.id, type: "imageBlock", props: { src: block.src, alt: block.alt, caption: block.caption ?? "", width: block.width ?? 0, height: block.height ?? 0 }, children: [] }];
    if (block.type === "embed") return [{ id: block.id, type: "embedBlock", props: { url: block.url, embedType: block.embedType, caption: block.caption ?? "" }, children: [] }];
    if (block.type === "table") {
      const width = Math.max(block.headers.length, ...block.rows.map((row) => row.length));
      if (!width) return [];
      return [{ id: block.id, type: "table", content: {
        type: "tableContent",
        headerRows: 1,
        columnWidths: [],
        rows: [block.headers, ...block.rows].map((row) => ({
          cells: Array.from({ length: width }, (_, index) => ({
            type: "tableCell", props: {}, content: [{ type: "text", text: row[index] ?? "", styles: {} }],
          })),
        })),
      }, children: [] }];
    }
    return [{ id: block.id, type: "structuredBlock", props: { data: JSON.stringify(block) }, children: [] }];
  });
}

export function parseStructuredEditorBlock(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const block = contentBlockSchema.safeParse(JSON.parse(value));
    return block.success ? block.data : null;
  } catch {
    return null;
  }
}
