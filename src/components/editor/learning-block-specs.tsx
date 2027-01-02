"use client";

import { defaultBlockSpecs } from "@blocknote/core";
import { createReactBlockSpec } from "@blocknote/react";
import { contentBlockSchema } from "@/core/content/document";
import { sanitizeHref } from "@/lib/safe-url";

const learningPropSchema = { data: { default: "" } } as const;

function LearningBlockPreview({ data, kind }: { data: string; kind: string }) {
  let title = kind;
  let detail = "Legacy learning block";
  try {
    const parsed = contentBlockSchema.safeParse(JSON.parse(data));
    if (parsed.success) {
      const block = parsed.data;
      if (block.type === "executable-code") { title = `Executable SQL · ${block.dialect ?? block.language}`; detail = block.code.split("\n")[0] || detail; }
      if (block.type === "formula-example") { title = `Formula · ${block.engine}`; detail = block.title; }
      if (block.type === "automation-script") { title = `Automation · ${block.platform}`; detail = block.title; }
    }
  } catch {}
  return (
    <div className="native-learning-block" contentEditable={false}>
      <strong>{title}</strong>
      <span>{detail}</span>
      <small>Legacy block (read-only) — สามารถลบออกแล้วใช้ Code / Table block แทนได้</small>
    </div>
  );
}

const executableCodeSpec = createReactBlockSpec(
  { type: "executableCode", propSchema: learningPropSchema, content: "none" },
  { render: ({ block }) => <LearningBlockPreview data={block.props.data} kind="Executable Code" /> },
)();

const formulaExampleSpec = createReactBlockSpec(
  { type: "formulaExample", propSchema: learningPropSchema, content: "none" },
  { render: ({ block }) => <LearningBlockPreview data={block.props.data} kind="Formula Example" /> },
)();

const automationScriptSpec = createReactBlockSpec(
  { type: "automationScript", propSchema: learningPropSchema, content: "none" },
  { render: ({ block }) => <LearningBlockPreview data={block.props.data} kind="Automation Script" /> },
)();

// Rich block specs — callout, toggle, quote, image, embed
// Attach contentRef strictly to the inner editable body element so ProseMirror manages inline content cleanly.

const calloutPropSchema = {
  tone: { default: "note" as "note" | "tip" | "warning" },
  title: { default: "" },
} as const;

const calloutSpec = createReactBlockSpec(
  { type: "calloutBlock", propSchema: calloutPropSchema, content: "inline" },
  {
    render: ({ block, editor, contentRef }) => (
      <div className={`bn-callout bn-callout-${block.props.tone}`}>
        <div className="bn-rich-controls" contentEditable={false} style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "6px" }}>
          <select
            aria-label="ประเภทกล่องข้อความ"
            value={block.props.tone}
            onChange={(e) => editor.updateBlock(block, { props: { tone: e.target.value as "note" | "tip" | "warning" } })}
            style={{ fontSize: "0.75rem", padding: "2px 6px", borderRadius: "6px", border: "1px solid #d4d4d8" }}
          >
            <option value="note">Note</option>
            <option value="tip">Tip</option>
            <option value="warning">Warning</option>
          </select>
          <input
            type="text"
            aria-label="หัวข้อกล่องข้อความ"
            value={block.props.title}
            placeholder="หัวข้อ (เช่น หมายเหตุ / เคล็ดลับ)"
            onChange={(e) => editor.updateBlock(block, { props: { title: e.target.value } })}
            style={{ flex: 1, fontSize: "0.82rem", fontWeight: 700, padding: "2px 8px", borderRadius: "6px", border: "1px solid #d4d4d8" }}
          />
        </div>
        <div className="bn-callout-body" ref={contentRef} />
      </div>
    ),
  },
)();

const togglePropSchema = {
  title: { default: "" },
  open: { default: false },
} as const;

const toggleSpec = createReactBlockSpec(
  { type: "toggleBlock", propSchema: togglePropSchema, content: "inline" },
  {
    render: ({ block, editor, contentRef }) => (
      <div className="bn-toggle">
        <div className="bn-toggle-summary" contentEditable={false} style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "6px" }}>
          <span aria-hidden="true">▸</span>
          <input
            type="text"
            aria-label="หัวข้อ Toggle"
            value={block.props.title}
            placeholder="ชื่อหัวข้อสำหรับคลิกเปิด-ปิด"
            onChange={(e) => editor.updateBlock(block, { props: { title: e.target.value } })}
            style={{ flex: 1, fontSize: "0.85rem", fontWeight: 600, padding: "2px 8px", borderRadius: "6px", border: "1px solid #d4d4d8" }}
          />
        </div>
        <div className="bn-toggle-body" ref={contentRef} />
      </div>
    ),
  },
)();

const quotePropSchema = {
  attribution: { default: "" },
} as const;

const quoteSpec = createReactBlockSpec(
  { type: "quoteBlock", propSchema: quotePropSchema, content: "inline" },
  {
    render: ({ block, editor, contentRef }) => (
      <blockquote className="bn-quote">
        <div className="bn-quote-body" ref={contentRef} />
        <div className="bn-quote-cite" contentEditable={false} style={{ marginTop: "6px" }}>
          <input
            type="text"
            aria-label="ผู้กล่าว / แหล่งอ้างอิง"
            value={block.props.attribution}
            placeholder="— แหล่งอ้างอิง (ไม่บังคับ)"
            onChange={(e) => editor.updateBlock(block, { props: { attribution: e.target.value } })}
            style={{ width: "100%", fontSize: "0.78rem", padding: "2px 8px", borderRadius: "6px", border: "1px solid #d4d4d8" }}
          />
        </div>
      </blockquote>
    ),
  },
)();

const imagePropSchema = {
  src: { default: "" },
  alt: { default: "" },
  caption: { default: "" },
  width: { default: 0 },
  height: { default: 0 },
} as const;

const imageSpec = createReactBlockSpec(
  { type: "imageBlock", propSchema: imagePropSchema, content: "none" },
  {
    render: ({ block, editor }) => {
      const safeSrc = sanitizeHref(block.props.src, { allowRelative: true });
      return (
        <figure className="bn-image-figure" contentEditable={false} style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #e4e4e7", borderRadius: "10px", background: "#fafafa" }}>
          <div style={{ display: "grid", gap: "6px" }}>
            <input
              type="url"
              aria-label="URL รูปภาพ"
              value={block.props.src}
              placeholder="วาง URL รูปภาพ (https://... หรือ /uploads/...)"
              onChange={(e) => editor.updateBlock(block, { props: { src: e.target.value } })}
              style={{ width: "100%", fontSize: "0.82rem", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d4d4d8" }}
            />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
              <input
                type="text"
                aria-label="Alt text"
                value={block.props.alt}
                placeholder="คำอธิบายรูป (alt text)"
                onChange={(e) => editor.updateBlock(block, { props: { alt: e.target.value } })}
                style={{ fontSize: "0.78rem", padding: "5px 8px", borderRadius: "6px", border: "1px solid #d4d4d8" }}
              />
              <input
                type="text"
                aria-label="คำบรรยายใต้ภาพ"
                value={block.props.caption}
                placeholder="คำบรรยายใต้ภาพ (ไม่บังคับ)"
                onChange={(e) => editor.updateBlock(block, { props: { caption: e.target.value } })}
                style={{ fontSize: "0.78rem", padding: "5px 8px", borderRadius: "6px", border: "1px solid #d4d4d8" }}
              />
            </div>
          </div>
          {safeSrc ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={safeSrc} alt={block.props.alt || "ภาพประกอบ"} loading="lazy" style={{ maxHeight: "320px", objectFit: "contain", borderRadius: "8px" }} />
              {block.props.caption && <figcaption>{block.props.caption}</figcaption>}
            </>
          ) : (
            <div className="bn-image-placeholder">วาง URL รูปภาพด้านบนเพื่อแสดงตัวอย่าง</div>
          )}
        </figure>
      );
    },
  },
)();

const embedPropSchema = {
  url: { default: "" },
  embedType: { default: "youtube" as "youtube" | "vimeo" | "other" },
  caption: { default: "" },
} as const;

const embedSpec = createReactBlockSpec(
  { type: "embedBlock", propSchema: embedPropSchema, content: "none" },
  {
    render: ({ block, editor }) => {
      const safeUrl = sanitizeHref(block.props.url, { allowRelative: false });
      return (
        <figure className="bn-embed-figure" contentEditable={false} style={{ display: "grid", gap: "8px", padding: "12px", border: "1px solid #e4e4e7", borderRadius: "10px", background: "#fafafa" }}>
          <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "6px" }}>
            <select
              aria-label="ประเภท Embed"
              value={block.props.embedType}
              onChange={(e) => editor.updateBlock(block, { props: { embedType: e.target.value as "youtube" | "vimeo" | "other" } })}
              style={{ fontSize: "0.78rem", padding: "6px 8px", borderRadius: "6px", border: "1px solid #d4d4d8" }}
            >
              <option value="youtube">YouTube</option>
              <option value="vimeo">Vimeo</option>
              <option value="other">ลิงก์อื่น</option>
            </select>
            <input
              type="url"
              aria-label="URL วิดีโอหรือลิงก์"
              value={block.props.url}
              placeholder="วาง URL เช่น https://www.youtube.com/watch?v=..."
              onChange={(e) => editor.updateBlock(block, { props: { url: e.target.value } })}
              style={{ fontSize: "0.82rem", padding: "6px 10px", borderRadius: "6px", border: "1px solid #d4d4d8" }}
            />
          </div>
          <input
            type="text"
            aria-label="คำอธิบาย Embed"
            value={block.props.caption}
            placeholder="คำบรรยายใต้ Embed (ไม่บังคับ)"
            onChange={(e) => editor.updateBlock(block, { props: { caption: e.target.value } })}
            style={{ fontSize: "0.78rem", padding: "5px 8px", borderRadius: "6px", border: "1px solid #d4d4d8" }}
          />
          {safeUrl ? (
            <div className="bn-embed-preview">
              <span className="pill">{block.props.embedType}</span>
              <a href={safeUrl} target="_blank" rel="noopener noreferrer">{safeUrl}</a>
            </div>
          ) : (
            <div className="bn-embed-placeholder">วาง URL ด้านบนเพื่อฝังวิดีโอหรือลิงก์</div>
          )}
        </figure>
      );
    },
  },
)();

const baseBlockSpecs = Object.fromEntries(
  Object.entries(defaultBlockSpecs).filter(([key]) => key !== "quote" && key !== "image"),
) as Omit<typeof defaultBlockSpecs, "quote" | "image">;

export const knowledgeEditorBlockSpecs = {
  ...baseBlockSpecs,
  executableCode: executableCodeSpec,
  formulaExample: formulaExampleSpec,
  automationScript: automationScriptSpec,
  calloutBlock: calloutSpec,
  toggleBlock: toggleSpec,
  quoteBlock: quoteSpec,
  imageBlock: imageSpec,
  embedBlock: embedSpec,
};
