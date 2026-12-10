import type { Node, Parent } from "unist";
import type { Definition, Root } from "mdast";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { safeContentUrl } from "@/core/content/safe-url";
import type { ContentBlock } from "@/core/content/types";

const parser = unified().use(remarkParse).use(remarkGfm);
type Span = Extract<ContentBlock, { type: "rich-paragraph" }>["spans"][number];
type ResolvedLink = { url: string; media?: { mimeType: string; name: string; size: number } };
type Resolve = (url: string, label: string, image: boolean) => Promise<ResolvedLink | undefined>;

type MarkdownNode = Node & Partial<Parent> & {
  value?: string; depth?: number; lang?: string; ordered?: boolean | null;
  alt?: string | null; url?: string; identifier?: string;
};

function childNodes(node: MarkdownNode) { return (node.children ?? []) as MarkdownNode[]; }

function text(node: MarkdownNode): string {
  return node.value ?? node.alt ?? (node.type === "break" ? "\n" : childNodes(node).map(text).join(""));
}

export function notionMarkdownTitle(markdown: string, fallback: string) {
  const first = (parser.parse(markdown) as Root).children[0];
  return first?.type === "heading" && first.depth === 1 ? text(first).trim() : fallback;
}

export async function convertNotionMarkdown(markdown: string, resolve: Resolve, warn: (message: string) => void) {
  const root = parser.parse(markdown) as Root;
  const definitions = new Map(root.children.filter((node): node is Definition => node.type === "definition").map((node) => [node.identifier, node.url]));
  let nextId = 0;
  const id = () => `notion-${++nextId}`;
  const blocks: ContentBlock[] = [];

  async function paragraph(node: MarkdownNode) {
    let spans: Span[] = [];
    function flush() {
      for (let i = 0; i < spans.length; i += 200) {
        const group = spans.slice(i, i + 200);
        if (group.every((span) => !span.url && !span.style)) blocks.push({ id: id(), type: "paragraph", text: group.map((span) => span.text).join("") });
        else blocks.push({ id: id(), type: "rich-paragraph", spans: group });
      }
      spans = [];
    }
    function add(value: string, style?: Span["style"], url?: string) {
      for (let start = 0; start < value.length; start += 8000) spans.push({ text: value.slice(start, start + 8000), style, url });
    }
    async function visit(item: MarkdownNode, style?: Span["style"]) {
      const url = item.url ?? (item.identifier ? definitions.get(item.identifier) : undefined);
      if (item.type === "image" || item.type === "imageReference") {
        const alt = text(item).trim();
        const file = url && await resolve(url, alt, true);
        flush();
        if (file) blocks.push({ id: id(), type: "image", src: file.url, alt: alt || file.media?.name || "รูปประกอบ" });
        else add(alt || "[รูปประกอบ]");
      } else if (item.type === "link" || item.type === "linkReference") {
        const label = text(item);
        const target = url && await resolve(url, label, false);
        if (target && target.media) {
          flush();
          blocks.push({ id: id(), type: "attachment", url: target.url, fileName: label || target.media.name, fileSize: target.media.size, mimeType: target.media.mimeType });
        } else {
          add(label, style, target ? target.url : undefined);
        }
      } else if (item.type === "inlineCode") {
        add(item.value ?? "", "code");
      } else if (item.type === "html") {
        warn("พบ HTML ในย่อหน้า ระบบเก็บเป็นข้อความ");
        add(item.value ?? "", "code");
      } else if (item.children?.length) {
        const nextStyle = item.type === "strong" ? "bold" : item.type === "emphasis" ? "italic" : item.type === "delete" ? "strike" : style;
        for (const child of childNodes(item)) await visit(child, nextStyle);
      } else {
        add(text(item), style);
      }
    }
    for (const item of childNodes(node)) await visit(item);
    flush();
  }

  async function warnFlattenedLinks(node: MarkdownNode, label: string) {
    if (["image", "imageReference", "link", "linkReference"].includes(node.type)) warn(`ระบบเก็บลิงก์หรือรูปใน${label}เป็นข้อความ กรุณาตรวจและเพิ่มลิงก์จากต้นฉบับ`);
    for (const item of childNodes(node)) await warnFlattenedLinks(item, label);
  }

  for (const [index, node] of (root.children as MarkdownNode[]).entries()) {
    switch (node.type) {
      case "definition": break;
      case "heading":
        if (index === 0 && node.depth === 1) break;
        await warnFlattenedLinks(node, "หัวข้อ");
        if ((node.depth ?? 0) > 3) warn("ปรับหัวข้อย่อยระดับ 4–6 เป็นระดับ 3");
        blocks.push({ id: id(), type: "heading", level: (node.depth ?? 2) > 2 ? 3 : 2, text: text(node) });
        break;
      case "paragraph":
        await paragraph(node);
        break;
      case "code":
        blocks.push({ id: id(), type: "code", language: node.lang ?? "text", code: node.value ?? "" });
        break;
      case "list":
        await warnFlattenedLinks(node, "รายการ");
        if (childNodes(node).some((item) => childNodes(item).some((child) => child.type === "list"))) warn("ปรับรายการซ้อนเป็นข้อความในรายการเดียวกัน");
        blocks.push({ id: id(), type: "list", ordered: !!node.ordered, items: childNodes(node).map(text) });
        break;
      case "blockquote":
        await warnFlattenedLinks(node, "ข้อความอ้างอิง");
        blocks.push({ id: id(), type: "quote", text: childNodes(node).map(text).join("\n") });
        break;
      case "table": {
        await warnFlattenedLinks(node, "ตาราง");
        const [headers = [], ...rows] = childNodes(node).map((row) => childNodes(row).map(text));
        blocks.push({ id: id(), type: "table", headers, rows });
        break;
      }
      case "thematicBreak": break;
      default:
        warn(`เก็บบล็อก ${node.type} เป็นข้อความ กรุณาตรวจต้นฉบับ`);
        if (text(node)) blocks.push({ id: id(), type: "paragraph", text: text(node) });
    }
  }
  return blocks;
}

export async function readArticleMarkdown(markdown: string) {
  const warnings = new Set<string>();
  const blocks = await convertNotionMarkdown(markdown, async (value, _label, image) => {
    const url = safeContentUrl(value);
    if (!url) {
      warnings.add("พบลิงก์หรือรูปที่ใช้ URL ไม่รองรับ");
      return;
    }
    if (image || !/\.pdf(?:[?#]|$)/i.test(url)) return { url };
    return { url, media: { mimeType: "application/pdf", name: url.split("/").at(-1) ?? "PDF", size: 0 } };
  }, (message) => warnings.add(message));
  return { blocks, warnings: [...warnings] };
}
