"use client";

import { Check, Copy, Maximize2, Minimize2, Share2, ArrowUp, ChevronDown, ChevronUp, Columns2, Columns3 } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ContentBlock, StructuredOutput } from "@/core/content/types";
import { extractYouTubeId } from "@/core/media/youtube";
import { sanitizeHref } from "@/lib/safe-url";

const SETTINGS_KEY = "kh-reader-settings";
const SETTINGS_EVENT = "kh-reader-settings-change";

interface ReaderSettings {
  fontSize: number;
  focusReading: boolean;
  contentWidth: "narrow" | "normal" | "wide";
  lineHeight: "compact" | "normal" | "relaxed";
}

const DEFAULT_SETTINGS: ReaderSettings = {
  fontSize: 17,
  focusReading: false,
  contentWidth: "normal",
  lineHeight: "normal",
};
const DEFAULT_SETTINGS_RAW = JSON.stringify(DEFAULT_SETTINGS);

function subscribeSettings(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(SETTINGS_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(SETTINGS_EVENT, cb);
  };
}

function getSettingsRaw(): string {
  if (typeof window === "undefined") return DEFAULT_SETTINGS_RAW;
  try {
    return window.localStorage.getItem(SETTINGS_KEY) || DEFAULT_SETTINGS_RAW;
  } catch {
    return DEFAULT_SETTINGS_RAW;
  }
}

function parseSettings(raw: string): ReaderSettings {
  try {
    const parsed = JSON.parse(raw) as Partial<ReaderSettings>;
    const cw = parsed.contentWidth;
    const lh = parsed.lineHeight;
    return {
      fontSize: typeof parsed.fontSize === "number" ? Math.min(Math.max(parsed.fontSize, 15), 21) : 17,
      focusReading: Boolean(parsed.focusReading),
      contentWidth: cw === "narrow" || cw === "wide" ? cw : "normal",
      lineHeight: lh === "compact" || lh === "relaxed" ? lh : "normal",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(settings: ReaderSettings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new Event(SETTINGS_EVENT));
  } catch {
    // Ignore storage errors
  }
}

function formatDateBangkok(iso: string): string {
  try {
    return new Date(iso).toLocaleString("th-TH", { timeZone: "Asia/Bangkok" });
  } catch {
    return iso;
  }
}

const CONTENT_WIDTH_MAP = { narrow: "680px", normal: "760px", wide: "960px" } as const;
const LINE_HEIGHT_MAP = { compact: "1.6", normal: "1.85", relaxed: "2.1" } as const;

export function ArticleReader({ blocks }: { blocks: ContentBlock[] }) {
  const settingsRaw = useSyncExternalStore(subscribeSettings, getSettingsRaw, () => DEFAULT_SETTINGS_RAW);
  const settings = parseSettings(settingsRaw);
  const { fontSize, focusReading, contentWidth, lineHeight } = settings;

  const [copied, setCopied] = useState<string | null>(null);
  const [allExpanded, setAllExpanded] = useState<boolean | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "shared">("idle");
  const copyTimerRef = useRef<number | null>(null);
  const shareTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const shell = document.querySelector<HTMLElement>(".article-shell, .admin-preview-paper");
    if (!shell) return;
    shell.classList.toggle("focus-reading", focusReading);
    shell.style.setProperty("--content-width", CONTENT_WIDTH_MAP[contentWidth]);
  }, [focusReading, contentWidth]);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 400);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (allExpanded !== null) {
      document.querySelectorAll(".toggle-block").forEach((el) => {
        if (el instanceof HTMLDetailsElement) el.open = allExpanded;
      });
    }
  }, [allExpanded]);

  function updateSettings(patch: Partial<ReaderSettings>) {
    saveSettings({ ...settings, ...patch });
  }

  async function copyCode(id: string, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(id);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopied(null), 1500);
    } catch {
      // Clipboard API unavailable or denied
    }
  }

  function toggleFocusReading() {
    updateSettings({ focusReading: !focusReading });
  }

  async function shareLink() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: document.title, url });
        setShareStatus("shared");
      } else {
        await navigator.clipboard.writeText(url);
        setShareStatus("copied");
      }
      if (shareTimerRef.current) window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = window.setTimeout(() => setShareStatus("idle"), 2000);
    } catch {
      // Cancelled or clipboard denied
    }
  }

  function scrollToTop() {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }

  function changeFontSize(delta: number) {
    updateSettings({ fontSize: Math.min(Math.max(fontSize + delta, 15), 21) });
  }

  return (
    <>
      <aside className="reader-controls" aria-label="ตั้งค่าการอ่าน">
        <button type="button" onClick={() => changeFontSize(1)} aria-label="เพิ่มขนาดตัวอักษร" title="เพิ่มขนาดตัวอักษร"><span aria-hidden="true">A+</span></button>
        <button type="button" onClick={() => changeFontSize(-1)} aria-label="ลดขนาดตัวอักษร" title="ลดขนาดตัวอักษร"><span aria-hidden="true">A−</span></button>
        <button type="button" className={focusReading ? "active" : undefined} onClick={toggleFocusReading} aria-label={focusReading ? "ออกจากโหมดโฟกัส" : "เปิดโหมดโฟกัส"} aria-pressed={focusReading} title={focusReading ? "ออกจากโหมดโฟกัส" : "เปิดโหมดโฟกัส"}>{focusReading ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}</button>
        <button type="button" onClick={() => updateSettings({ contentWidth: contentWidth === "narrow" ? "normal" : contentWidth === "normal" ? "wide" : "narrow" })} aria-label={`ความกว้างเนื้อหา: ${contentWidth}`} title={`ความกว้าง: ${contentWidth}`}>{contentWidth === "wide" ? <Columns3 size={16} aria-hidden="true" /> : <Columns2 size={16} aria-hidden="true" />}</button>
        <button type="button" onClick={() => updateSettings({ lineHeight: lineHeight === "compact" ? "normal" : lineHeight === "normal" ? "relaxed" : "compact" })} aria-label={`ระยะห่างบรรทัด: ${lineHeight}`} title={`ระยะห่าง: ${lineHeight}`}><span aria-hidden="true" style={{ fontSize: ".7rem", fontWeight: 800 }}>≡</span></button>
        <button type="button" onClick={() => setAllExpanded((prev) => prev === null ? false : !prev)} aria-label={allExpanded ? "ปิด Toggle ทั้งหมด" : "เปิด Toggle ทั้งหมด"} title={allExpanded ? "ปิด Toggle ทั้งหมด" : "เปิด Toggle ทั้งหมด"}>{allExpanded ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}</button>
        <button type="button" onClick={shareLink} aria-label="แชร์หรือคัดลอกลิงก์" title="แชร์หรือคัดลอกลิงก์">{shareStatus === "copied" ? <><Check size={16} aria-hidden="true" /><span className="sr-only">คัดลอกแล้ว</span></> : shareStatus === "shared" ? <><Check size={16} aria-hidden="true" /><span className="sr-only">แชร์แล้ว</span></> : <Share2 size={16} aria-hidden="true" />}</button>
      </aside>
      {showBackToTop && <button type="button" className="back-to-top" onClick={scrollToTop} aria-label="กลับด้านบน" title="กลับด้านบน"><ArrowUp size={18} aria-hidden="true" /></button>}
      <div className="article-body" style={{ "--reader-font-size": `${fontSize}px`, "--content-width": CONTENT_WIDTH_MAP[contentWidth], "--reader-line-height": LINE_HEIGHT_MAP[lineHeight], maxWidth: CONTENT_WIDTH_MAP[contentWidth] } as React.CSSProperties}>
        {blocks.map((block) => {
          if (block.type === "paragraph") return <p key={block.id}>{block.text}</p>;
          if (block.type === "heading") return block.level === 2 ? <h2 id={block.id} key={block.id}>{block.text}</h2> : <h3 id={block.id} key={block.id}>{block.text}</h3>;
          if (block.type === "list") return <ul key={block.id}>{block.items.map((item, idx) => <li key={`${block.id}-${idx}`}>{item}</li>)}</ul>;
          if (block.type === "callout") return <aside className={`callout ${block.tone}`} key={block.id}><span aria-hidden="true">{block.tone === "warning" ? "!" : "✦"}</span><div><strong>{block.title}</strong><p>{block.text}</p></div></aside>;
          if (block.type === "toggle") return <details className="toggle-block" open={block.open} key={block.id}><summary>{block.title}</summary><p>{block.text}</p></details>;
          if (block.type === "quote") return <blockquote className="article-quote" key={block.id}><p>{block.text}</p>{block.attribution && <cite>— {block.attribution}</cite>}</blockquote>;
          if (block.type === "image") {
            const safeSrc = sanitizeHref(block.src, { allowRelative: true });
            if (!safeSrc) return null;
            return (
              <figure className="article-figure" key={block.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={safeSrc} alt={block.alt} loading="lazy" />
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            );
          }
          if (block.type === "embed") {
            if (block.embedType === "youtube") {
              const videoId = extractYouTubeId(block.url);
              if (videoId) return <figure className="article-embed" key={block.id}><div className="embed-responsive"><iframe src={`https://www.youtube-nocookie.com/embed/${videoId}`} title="YouTube video player" allow="accelerometer; encrypted-media; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" /></div>{block.caption && <figcaption>{block.caption}</figcaption>}</figure>;
            }
            const safeUrl = sanitizeHref(block.url, { allowRelative: false });
            if (!safeUrl) return null;
            return <figure className="article-embed" key={block.id}><a href={safeUrl} target="_blank" rel="noopener noreferrer">{safeUrl}</a>{block.caption && <figcaption>{block.caption}</figcaption>}</figure>;
          }
          if (block.type === "summary") return <section className="aeo-summary" key={block.id}><h2>Summary</h2><p>{block.text}</p></section>;
          if (block.type === "direct-answer") return <section className="aeo-direct-answer" key={block.id}><p>{block.text}</p></section>;
          if (block.type === "takeaways") return <section className="aeo-takeaways" key={block.id}><h2>Key Takeaways</h2><ul>{block.items.map((item, idx) => <li key={`${block.id}-${idx}`}>{item}</li>)}</ul></section>;
          if (block.type === "definition") return <section className="aeo-definition" key={block.id}><dl><dt>{block.term}</dt><dd>{block.text}</dd></dl></section>;
          if (block.type === "steps") return <section className="aeo-steps" key={block.id}>{block.title && <h2>{block.title}</h2>}<ol>{block.items.map((item, i) => <li key={`${block.id}-${i}`}><strong>{item.step}</strong>{item.detail && <p>{item.detail}</p>}</li>)}</ol></section>;
          if (block.type === "faq") return <section className="aeo-faq" key={block.id}>{block.items.map((item, i) => <details key={`${block.id}-${i}`}><summary>{item.question}</summary><p>{item.answer}</p></details>)}</section>;
          if (block.type === "mistakes") return <section className="aeo-mistakes" key={block.id}><h2>{block.title || "Common Mistakes"}</h2><ul>{block.items.map((item, idx) => <li key={`${block.id}-${idx}`}>{item}</li>)}</ul></section>;
          if (block.type === "limitations") return <section className="aeo-limitations" key={block.id}><h2>{block.title || "Limitations"}</h2><ul>{block.items.map((item, idx) => <li key={`${block.id}-${idx}`}>{item}</li>)}</ul></section>;
          if (block.type === "bookmark") {
            const safeUrl = sanitizeHref(block.url, { allowRelative: false });
            const safeFavicon = sanitizeHref(block.favicon, { allowRelative: true });
            if (!safeUrl) return null;
            return (
              <a className="bookmark-card" href={safeUrl} target="_blank" rel="noopener noreferrer" key={block.id}>
                {safeFavicon && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={safeFavicon} alt="" width={16} height={16} loading="lazy" />
                )}
                <div><strong>{block.title}</strong>{block.description && <span>{block.description}</span>}</div>
              </a>
            );
          }
          if (block.type === "attachment") {
            const safeUrl = sanitizeHref(block.url, { allowRelative: true });
            if (!safeUrl) return null;
            return <a className="attachment-card" href={safeUrl} target="_blank" rel="noopener noreferrer" key={block.id}><strong>{block.fileName}</strong>{block.fileSize && <span>{block.fileSize < 1024 ? `${block.fileSize} B` : block.fileSize < 1048576 ? `${(block.fileSize / 1024).toFixed(1)} KB` : `${(block.fileSize / 1048576).toFixed(1)} MB`}</span>}{block.mimeType && <span>{block.mimeType}</span>}</a>;
          }
          if (block.type === "table") return <div className="article-table-wrap" key={block.id} role="region" aria-label="ตาราง" tabIndex={0}><table className="article-table"><thead><tr>{block.headers.map((header, i) => <th key={i} scope="col">{header}</th>)}</tr></thead><tbody>{block.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div>;
          if (block.type === "code-output") {
            const hasHtmlPreview = Boolean(block.previewHtml) || block.language === "html" || block.language === "html-css-js";
            const previewDoc = block.previewHtml ?? (hasHtmlPreview ? block.code : undefined);
            return (
              <section className="learning-example-block code-output-block" key={block.id}>
                <header>
                  <div>
                    <span className="pill">{block.language}</span>
                    <strong>{block.title || block.filename || "ตัวอย่างโค้ดและผลลัพธ์"}</strong>
                  </div>
                  <span className="learning-readonly">{hasHtmlPreview ? "Live Sandboxed Preview" : "Saved Output"}</span>
                </header>
                <div className="code-block">
                  <div className="code-head">
                    <span>{block.filename ?? block.language}</span>
                    <button type="button" className="copy-code" aria-live="polite" onClick={() => copyCode(block.id, block.code)}>
                      {copied === block.id ? <><Check size={13} aria-hidden="true" /> คัดลอกแล้ว</> : <><Copy size={13} aria-hidden="true" /> คัดลอก</>}
                    </button>
                  </div>
                  <pre><code>{block.code}</code></pre>
                </div>
                {previewDoc && (
                  <div className="code-live-preview">
                    <header>ผลลัพธ์การแสดงผล (Sandboxed HTML/CSS/JS)</header>
                    <iframe
                      title={block.title || "HTML/CSS/JS Preview"}
                      sandbox="allow-scripts"
                      srcDoc={previewDoc}
                      loading="lazy"
                    />
                  </div>
                )}
                {block.output && <StructuredOutputDisplay output={block.output} label="Output ผลลัพธ์การรัน" />}
                {block.explanation && <p className="block-explanation">{block.explanation}</p>}
              </section>
            );
          }
          if (block.type === "query-example") {
            return (
              <section className="learning-example-block query-example-block" key={block.id}>
                <header>
                  <div>
                    <span className="pill">{block.dialect.toUpperCase()}</span>
                    <strong>{block.title}</strong>
                  </div>
                  <span className="learning-readonly">Sample Data · เพื่อการศึกษา</span>
                </header>
                <div className="code-block">
                  <div className="code-head">
                    <span>{block.dialect}</span>
                    <button type="button" className="copy-code" aria-live="polite" onClick={() => copyCode(block.id, block.query)}>
                      {copied === block.id ? <><Check size={13} aria-hidden="true" /> คัดลอกแล้ว</> : <><Copy size={13} aria-hidden="true" /> คัดลอก</>}
                    </button>
                  </div>
                  <pre><code>{block.query}</code></pre>
                </div>
                {block.sampleInput && <StructuredOutputDisplay output={block.sampleInput} label="ตารางข้อมูลตัวอย่าง (Sample Input)" />}
                {block.expectedOutput && <StructuredOutputDisplay output={block.expectedOutput} label="ผลลัพธ์ที่ได้ (Expected Output)" />}
                {block.explanation && <p className="block-explanation">{block.explanation}</p>}
              </section>
            );
          }
          if (block.type === "math-formula") {
            return (
              <figure className="math-formula-block" key={block.id}>
                <div className="math-expression"><code>{block.expression}</code></div>
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            );
          }
          if (block.type === "diagram") {
            return (
              <figure className="diagram-block" key={block.id}>
                <div className="diagram-head">
                  <span>{block.title || "Diagram"} · {block.format}</span>
                  <button type="button" className="copy-code" onClick={() => copyCode(block.id, block.code)}>
                    {copied === block.id ? <><Check size={13} aria-hidden="true" /> คัดลอกแล้ว</> : <><Copy size={13} aria-hidden="true" /> คัดลอกโค้ด</>}
                  </button>
                </div>
                <pre className="diagram-code"><code>{block.code}</code></pre>
                {block.caption && <figcaption>{block.caption}</figcaption>}
              </figure>
            );
          }
          if (block.type === "chart") {
            return <StructuredChartBlock key={block.id} block={block} />;
          }
          if (block.type === "before-after") {
            return (
              <section className="before-after-block" key={block.id}>
                {block.title && <h3>{block.title}</h3>}
                <div className="before-after-grid">
                  <div className="ba-panel before">
                    <header>{block.beforeLabel}</header>
                    <pre><code>{block.beforeText}</code></pre>
                  </div>
                  <div className="ba-panel after">
                    <header>{block.afterLabel}</header>
                    <pre><code>{block.afterText}</code></pre>
                  </div>
                </div>
              </section>
            );
          }
          if (block.type === "executable-code" || block.type === "formula-example" || block.type === "automation-script") {
            const source = block.type === "formula-example" ? block.expression : block.code;
            const label = block.type === "formula-example" ? block.engine : block.type === "automation-script" ? block.platform : block.dialect ?? block.language;
            const title = block.type === "executable-code" ? "ตัวอย่างโค้ด" : block.title;
            const metadata = block.type === "formula-example" ? [
              block.artifactType && `Artifact: ${block.artifactType}`,
              block.locale && `Locale: ${block.locale}`,
              ...block.compatibility.map((item) => `Compatibility: ${item}`),
              ...block.prerequisites.map((item) => `Prerequisite: ${item}`),
              block.verifiedAt && `Verified: ${formatDateBangkok(block.verifiedAt)}`,
            ].filter(Boolean) as string[] : block.type === "automation-script" ? [
              block.entryPoint && `Entry point: ${block.entryPoint}`,
              ...block.hostRequirements.map((item) => `Host: ${item}`),
              ...(block.permissions ?? []).map((item) => `Permission: ${item}`),
              ...(block.triggers ?? []).map((item) => `Trigger: ${item}`),
              block.verifiedAt && `Verified: ${formatDateBangkok(block.verifiedAt)}`,
            ].filter(Boolean) as string[] : [
              block.datasetId && `Dataset: ${block.datasetId}`,
              block.datasetVersion && `Dataset version: ${block.datasetVersion}`,
              block.runtimeVersion && `Runtime: ${block.runtimeVersion}`,
              block.executedAt && `Executed: ${formatDateBangkok(block.executedAt)}`,
            ].filter(Boolean) as string[];
            return <section className="learning-example-block" key={block.id}>
              <header><div><span className="pill">{label}</span><strong>{title}</strong></div><span className="learning-readonly">Saved example · Read only</span></header>
              <div className="code-block"><div className="code-head"><span>{label}</span><button type="button" className="copy-code" aria-live="polite" onClick={() => copyCode(block.id, source)}>{copied === block.id ? <><Check size={13} aria-hidden="true" /> คัดลอกแล้ว</> : <><Copy size={13} aria-hidden="true" /> คัดลอก</>}</button></div><pre><code>{source}</code></pre></div>
              {metadata.length > 0 && <ul className="learning-example-meta">{metadata.map((item, idx) => <li key={`${block.id}-m-${idx}`}>{item}</li>)}</ul>}
              {(block.type === "formula-example" || block.type === "automation-script") && block.input && <StructuredOutputDisplay output={block.input} label="Input" />}
              {block.output && <StructuredOutputDisplay output={block.output} />}
            </section>;
          }
          return <div className="code-block" key={block.id}><div className="code-head"><span>{block.filename ?? block.language}</span><button type="button" className="copy-code" onClick={() => copyCode(block.id, block.code)}>{copied === block.id ? <><Check size={13} aria-hidden="true" /> คัดลอกแล้ว</> : <><Copy size={13} aria-hidden="true" /> คัดลอก</>}</button></div><pre><code>{block.code}</code></pre></div>;
        })}
      </div>
    </>
  );
}

function StructuredChartBlock({ block }: { block: Extract<ContentBlock, { type: "chart" }> }) {
  const maxVal = Math.max(...block.data.map((d) => Math.abs(d.value)), 1);
  return (
    <figure className="chart-block">
      <div className="chart-head">
        <strong>{block.title}</strong>
        {block.unit && <span className="pill">{block.unit}</span>}
      </div>
      <div className="chart-bars" role="img" aria-label={block.title}>
        {block.data.map((item, idx) => {
          const pct = Math.max(4, Math.round((Math.abs(item.value) / maxVal) * 100));
          return (
            <div className="chart-row" key={`${item.label}-${idx}`}>
              <span className="chart-label">{item.label}</span>
              <div className="chart-track">
                <div className="chart-fill" style={{ width: `${pct}%`, background: item.color || "var(--accent)" }} />
              </div>
              <span className="chart-val">{item.value.toLocaleString("th-TH")}{block.unit ? ` ${block.unit}` : ""}</span>
            </div>
          );
        })}
      </div>
      {block.caption && <figcaption>{block.caption}</figcaption>}
    </figure>
  );
}

function StructuredOutputDisplay({ output, label = "Saved output" }: { output: StructuredOutput; label?: string }) {
  if (output.type !== "table") return <div className={`learning-output ${output.type}`}><header>{label}</header><pre>{output.value}</pre></div>;
  return <div className="learning-output table"><header>{label}</header><div className="learning-output-table" role="region" aria-label={`${label} แบบตาราง`} tabIndex={0}><table><thead><tr>{output.columns.map((column, i) => <th scope="col" key={`${column}-${i}`}>{column}</th>)}</tr></thead><tbody>{output.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((value, columnIndex) => <td key={columnIndex}>{value === null ? <span className="muted">NULL</span> : String(value)}</td>)}</tr>)}</tbody></table></div>{output.truncated && <small>ผลลัพธ์ถูกจำกัดจำนวนแถว</small>}</div>;
}