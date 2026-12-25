"use client";

import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Layout,
  Link2,
  Monitor,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sparkles,
  Tablet,
  Trash2,
  Type,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  THEME_FONT_OPTIONS,
  type CustomThemeConfig,
  type ThemeBaseLayout,
  type ThemeMotionPreset,
  type ThemeTokens,
} from "@/core/themes/contracts";
import {
  deleteThemeStudioAction,
  resetThemeStudioAction,
  saveThemeStudioAction,
} from "@/app/admin/themes/actions";

interface ThemeStudioProps {
  initialThemes: CustomThemeConfig[];
  initialActiveThemeId: string;
  siteName: string;
}

const LIGHT_PALETTE_PRESETS: { name: string; swatch: string[]; tokens: Partial<ThemeTokens> }[] = [
  {
    name: "Ideorin Warm Paper",
    swatch: ["#F7F5F0", "#E8DFD0", "#F28C38", "#252525"],
    tokens: {
      surface: "#F7F5F0",
      surface2: "#E8DFD0",
      surfaceSoft: "#FBF9F5",
      ink: "#252525",
      muted: "#6E6A63",
      line: "#E2D9C8",
      accent: "#F28C38",
      accentSoft: "#FDEBD7",
    },
  },
  {
    name: "Editorial Ivory",
    swatch: ["#FAF7F1", "#F0E9DC", "#8A3B2E", "#221E1A"],
    tokens: {
      surface: "#FAF7F1",
      surface2: "#F0E9DC",
      surfaceSoft: "#FFFDF9",
      ink: "#221E1A",
      muted: "#6B6359",
      line: "#DDD3C2",
      accent: "#8A3B2E",
      accentSoft: "#F4E5DD",
    },
  },
  {
    name: "Kyoto Matcha",
    swatch: ["#F4F8F6", "#E4EFEA", "#0B766E", "#1E2A26"],
    tokens: {
      surface: "#F4F8F6",
      surface2: "#E4EFEA",
      surfaceSoft: "#FFFFFF",
      ink: "#1E2A26",
      muted: "#5A6E67",
      line: "#D3E2DC",
      accent: "#0B766E",
      accentSoft: "#DFF4EF",
    },
  },
  {
    name: "Coastal Ceramic",
    swatch: ["#F6F8FB", "#E7EEF6", "#2B5FA6", "#1D2633"],
    tokens: {
      surface: "#F6F8FB",
      surface2: "#E7EEF6",
      surfaceSoft: "#FFFFFF",
      ink: "#1D2633",
      muted: "#5A6778",
      line: "#D5DFEC",
      accent: "#2B5FA6",
      accentSoft: "#E2ECFA",
    },
  },
  {
    name: "Botanical Linen",
    swatch: ["#F8F6F1", "#ECE7DA", "#4A6B3E", "#242821"],
    tokens: {
      surface: "#F8F6F1",
      surface2: "#ECE7DA",
      surfaceSoft: "#FDFCF9",
      ink: "#242821",
      muted: "#646B5E",
      line: "#DCD5C3",
      accent: "#4A6B3E",
      accentSoft: "#E5EFE0",
    },
  },
];

const CSS_SNIPPETS: { label: string; css: string }[] = [
  {
    label: "+ เฉพาะหน้าแรก (Home)",
    css: `\n/* ปรับแต่งเฉพาะหน้าแรก */\n.public-theme[data-page="home"] .sketch-hero {\n  background: radial-gradient(circle at 80% 20%, var(--accent-soft), transparent 55%);\n}\n`,
  },
  {
    label: "+ การ์ด Knowledge Base",
    css: `\n/* ปรับสไตล์การ์ดบทความ */\n.public-theme[data-page="knowledge"] .knowledge-card {\n  border-width: 1.5px;\n  box-shadow: 0 10px 28px color-mix(in srgb, var(--ink) 6%, transparent);\n}\n`,
  },
  {
    label: "+ ส่วน Header",
    css: `\n/* ปรับแถบเมนูด้านบน */\n.public-theme .public-header {\n  border-bottom-width: 2px;\n}\n`,
  },
  {
    label: "+ เฉพาะ Portfolio",
    css: `\n/* ปรับการ์ดเรซูเม่ในหน้า Portfolio */\n.public-theme[data-page="portfolio"] .portfolio-resume-glass {\n  border-color: var(--accent);\n}\n`,
  },
];

const PREVIEW_PAGES = [
  { label: "หน้าแรก", path: "/" },
  { label: "Knowledge Base", path: "/knowledge" },
  { label: "Learning Hub", path: "/learning" },
  { label: "Web Tools", path: "/tools" },
  { label: "Portfolio", path: "/portfolio" },
] as const;

const COLOR_FIELDS: { key: keyof ThemeTokens; label: string; cssVar: string }[] = [
  { key: "surface", label: "พื้นหลังหลัก (Page BG)", cssVar: "--surface" },
  { key: "surface2", label: "พื้นหลังรอง (Paper Tint)", cssVar: "--surface-2" },
  { key: "surfaceSoft", label: "พื้นหลังการ์ด (Card BG)", cssVar: "--surface-soft" },
  { key: "ink", label: "สีตัวอักษรหลัก (Ink)", cssVar: "--ink" },
  { key: "muted", label: "สีตัวอักษรรอง (Muted)", cssVar: "--muted" },
  { key: "line", label: "สีเส้นขอบ (Border)", cssVar: "--line" },
  { key: "accent", label: "สีเน้นหลัก (Accent)", cssVar: "--accent" },
  { key: "accentSoft", label: "สีเน้นอ่อน (Accent Soft)", cssVar: "--accent-soft" },
];

function slugifyThemeId(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || `custom-theme-${Date.now().toString(36).slice(-4)}`;
}

export function ThemeStudio({ initialThemes, initialActiveThemeId, siteName }: ThemeStudioProps) {
  const [themes, setThemes] = useState<CustomThemeConfig[]>(initialThemes);
  const [activeThemeId, setActiveThemeId] = useState<string>(initialActiveThemeId);
  const [selectedId, setSelectedId] = useState<string>(initialActiveThemeId || "default");
  const [draft, setDraft] = useState<CustomThemeConfig>(
    () => initialThemes.find((t) => t.id === initialActiveThemeId) ?? initialThemes[0],
  );
  const [editorTab, setEditorTab] = useState<"colors" | "typography" | "css">("colors");
  const [previewMode, setPreviewMode] = useState<"component" | "live-iframe">("component");
  const [previewPath, setPreviewPath] = useState<string>("/");
  const [viewport, setViewport] = useState<"desktop" | "tablet" | "mobile">("desktop");
  const [statusMessage, setStatusMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const selectTheme = (theme: CustomThemeConfig) => {
    setSelectedId(theme.id);
    setDraft(structuredClone(theme));
    setStatusMessage(null);
  };

  const pushPreviewToIframe = useCallback((config: CustomThemeConfig) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ type: "IDEORIN_THEME_PREVIEW", config }, window.location.origin);
  }, []);

  // Push live edits into iframe immediately
  useEffect(() => {
    if (previewMode === "live-iframe") {
      pushPreviewToIframe(draft);
    }
  }, [draft, previewMode, pushPreviewToIframe]);

  // Listen for iframe ready handshake
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const data = event.data as { type?: string } | null;
      if (data?.type === "IDEORIN_PREVIEW_READY") {
        pushPreviewToIframe(draft);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [draft, pushPreviewToIframe]);

  const updateToken = <K extends keyof ThemeTokens>(key: K, value: ThemeTokens[K]) => {
    setDraft((prev) => ({ ...prev, tokens: { ...prev.tokens, [key]: value } }));
  };

  const createNewTheme = (fromTheme?: CustomThemeConfig) => {
    const base = fromTheme ?? draft;
    const suffix = Date.now().toString(36).slice(-4);
    const nextId = slugifyThemeId(fromTheme ? `${base.id}-copy-${suffix}` : `ideorin-theme-${suffix}`);
    const created: CustomThemeConfig = {
      id: nextId,
      name: fromTheme ? `${base.name} (Copy)` : "My Custom Theme",
      description: fromTheme ? base.description : "ธีมที่ออกแบบเองสำหรับ Ideorin Hub",
      baseLayout: base.baseLayout,
      tokens: { ...base.tokens },
      customCssUrl: base.customCssUrl,
      customCss: base.customCss,
      isBuiltIn: false,
    };
    setThemes((prev) => [...prev, created]);
    setSelectedId(created.id);
    setDraft(created);
    setStatusMessage({ tone: "success", text: "สร้างร่างธีมใหม่แล้ว ปรับสี/CSS แล้วกดบันทึกเพื่อเก็บลงฐานข้อมูล" });
  };

  const handleSave = (activateNow: boolean) => {
    setStatusMessage(null);
    startTransition(async () => {
      const res = await saveThemeStudioAction(draft, activateNow);
      if (!res.ok) {
        setStatusMessage({ tone: "error", text: res.error });
        return;
      }
      setThemes((prev) => {
        const exists = prev.some((item) => item.id === res.theme.id);
        return exists
          ? prev.map((item) => (item.id === res.theme.id ? res.theme : item))
          : [...prev, res.theme];
      });
      setSelectedId(res.theme.id);
      setDraft(res.theme);
      if (res.activated) {
        setActiveThemeId(res.theme.id);
        setStatusMessage({ tone: "success", text: `บันทึกและเปิดใช้งานธีม "${res.theme.name}" บนหน้าบ้านแล้ว` });
      } else {
        setStatusMessage({ tone: "success", text: `บันทึกธีม "${res.theme.name}" เรียบร้อยแล้ว` });
      }
    });
  };

  const handleDelete = () => {
    if (draft.isBuiltIn) return;
    if (!window.confirm(`ยืนยันการลบธีม "${draft.name}"?`)) return;
    startTransition(async () => {
      const res = await deleteThemeStudioAction(draft.id);
      if (!res.ok) {
        setStatusMessage({ tone: "error", text: res.error });
        return;
      }
      const nextList = themes.filter((t) => t.id !== draft.id);
      setThemes(nextList);
      if (activeThemeId === draft.id) setActiveThemeId("default");
      const fallback = nextList[0];
      if (fallback) selectTheme(fallback);
      setStatusMessage({ tone: "success", text: "ลบธีมเรียบร้อยแล้ว" });
    });
  };

  const handleResetBuiltIn = () => {
    if (!draft.isBuiltIn) return;
    startTransition(async () => {
      const res = await resetThemeStudioAction(draft.id);
      setThemes(res.themes);
      const resetItem = res.themes.find((item) => item.id === draft.id);
      if (resetItem) setDraft(resetItem);
      setStatusMessage({ tone: "success", text: "รีเซ็ตธีมกลับเป็นค่าเริ่มต้นเรียบร้อยแล้ว" });
    });
  };

  const exportThemeCss = () => {
    const t = draft.tokens;
    const css = [
      `/* Ideorin Hub Theme Export: ${draft.name} (${draft.id}) */`,
      `.public-theme {`,
      `  --surface: ${t.surface};`,
      `  --surface-2: ${t.surface2};`,
      `  --surface-soft: ${t.surfaceSoft};`,
      `  --ink: ${t.ink};`,
      `  --muted: ${t.muted};`,
      `  --line: ${t.line};`,
      `  --accent: ${t.accent};`,
      `  --accent-soft: ${t.accentSoft};`,
      `  --display-font: ${t.displayFont};`,
      `  --body-font: ${t.bodyFont};`,
      `  --content-width: ${t.contentWidth};`,
      `  --radius: ${t.radius};`,
      `}`,
      "",
      draft.customCss.trim(),
    ].join("\n");
    const blob = new Blob([css], { type: "text/css;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${draft.id}.css`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const previewInlineStyle = useMemo(() => {
    const t = draft.tokens;
    return {
      "--surface": t.surface,
      "--surface-2": t.surface2,
      "--surface-soft": t.surfaceSoft,
      "--ink": t.ink,
      "--muted": t.muted,
      "--line": t.line,
      "--accent": t.accent,
      "--accent-soft": t.accentSoft,
      "--display-font": t.displayFont,
      "--body-font": t.bodyFont,
      "--content-width": t.contentWidth,
      "--radius": t.radius,
    } as React.CSSProperties;
  }, [draft.tokens]);

  const radiusNum = parseInt(draft.tokens.radius, 10) || 16;
  const widthNum = parseInt(draft.tokens.contentWidth, 10) || 760;

  return (
    <div className="theme-studio">
      {/* Top Status Notice */}
      {statusMessage && (
        <p
          className={`admin-notice ${statusMessage.tone}`}
          role={statusMessage.tone === "error" ? "alert" : "status"}
        >
          {statusMessage.text}
        </p>
      )}

      {/* Theme Selector Strip */}
      <section className="admin-panel">
        <div className="panel-head">
          <h3><Palette size={15} /> คลังธีมของ {siteName} ({themes.length})</h3>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" className="secondary-button" onClick={() => createNewTheme(draft)}>
              <Copy size={13} /> ทำสำเนาธีมนี้
            </button>
            <button type="button" className="primary-button" onClick={() => createNewTheme()}>
              <Plus size={14} /> สร้างธีมใหม่
            </button>
          </div>
        </div>
        <div className="panel-body">
          <div className="theme-picker-strip">
            {themes.map((theme) => {
              const isSelected = theme.id === selectedId;
              const isActive = theme.id === activeThemeId;
              return (
                <button
                  key={theme.id}
                  type="button"
                  className={`theme-chip-card ${isSelected ? "is-selected" : ""}`}
                  onClick={() => selectTheme(theme)}
                >
                  <div className="theme-swatches" aria-hidden="true">
                    <span style={{ background: theme.tokens.surface }} />
                    <span style={{ background: theme.tokens.surface2 }} />
                    <span style={{ background: theme.tokens.accent }} />
                    <span style={{ background: theme.tokens.ink }} />
                  </div>
                  <div className="theme-chip-info">
                    <strong>{theme.name}</strong>
                    <small>{theme.isBuiltIn ? "ธีมมาตรฐาน" : "ธีมที่สร้างเอง"} · {theme.baseLayout}</small>
                  </div>
                  {isActive && <span className="status-badge published"><Check size={11} /> ใช้งานอยู่</span>}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Split Workspace: Controls Left, Live Preview Right */}
      <div className="theme-studio-workspace">
        {/* Left: Theme Editor */}
        <section className="admin-panel theme-editor-panel">
          <div className="panel-head">
            <h3>ปรับแต่ง: {draft.name}</h3>
            <span className="pill" style={{ fontSize: ".72rem" }}>{draft.id}</span>
          </div>

          <div className="panel-body" style={{ display: "grid", gap: 16 }}>
            {/* Theme Identity */}
            <div className="theme-meta-fields">
              <label>
                ชื่อธีม
                <input
                  value={draft.name}
                  maxLength={80}
                  onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="เช่น Warm Paper, Matcha Studio"
                />
              </label>
              <label>
                Theme ID (slug)
                <input
                  value={draft.id}
                  disabled={Boolean(draft.isBuiltIn)}
                  maxLength={64}
                  onChange={(e) => setDraft((prev) => ({ ...prev, id: slugifyThemeId(e.target.value) }))}
                  placeholder="my-custom-theme"
                />
              </label>
              <label style={{ gridColumn: "1 / -1" }}>
                คำอธิบายธีม
                <input
                  value={draft.description}
                  maxLength={300}
                  onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="อธิบายโทนสีหรือสไตล์ของธีมนี้..."
                />
              </label>
            </div>

            {/* Editor Tabs */}
            <div className="studio-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={editorTab === "colors"}
                className={editorTab === "colors" ? "active" : ""}
                onClick={() => setEditorTab("colors")}
              >
                <Palette size={14} /> สีและโทน
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={editorTab === "typography"}
                className={editorTab === "typography" ? "active" : ""}
                onClick={() => setEditorTab("typography")}
              >
                <Type size={14} /> ฟอนต์ &amp; โครงสร้าง
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={editorTab === "css"}
                className={editorTab === "css" ? "active" : ""}
                onClick={() => setEditorTab("css")}
              >
                <Link2 size={14} /> ลิงค์ CSS &amp; Custom CSS
              </button>
            </div>

            {/* Tab 1: Colors & Presets */}
            {editorTab === "colors" && (
              <div style={{ display: "grid", gap: 16 }}>
                <div>
                  <p className="studio-field-label">ชุดสีสำเร็จรูป (โทนสว่างสบายตา · ไม่มี Dark Mode)</p>
                  <div className="palette-preset-row">
                    {LIGHT_PALETTE_PRESETS.map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        className="palette-preset-btn"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            tokens: { ...prev.tokens, ...preset.tokens },
                          }))
                        }
                      >
                        <span className="theme-swatches" aria-hidden="true">
                          {preset.swatch.map((c) => <span key={c} style={{ background: c }} />)}
                        </span>
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="color-token-grid">
                  {COLOR_FIELDS.map(({ key, label, cssVar }) => {
                    const val = String(draft.tokens[key] ?? "#F7F5F0");
                    return (
                      <label className="color-token-item" key={key}>
                        <span>
                          <strong>{label}</strong>
                          <code>{cssVar}</code>
                        </span>
                        <div className="color-input-pair">
                          <input
                            type="color"
                            value={/^#[0-9a-fA-F]{6}$/.test(val) ? val : "#F28C38"}
                            onChange={(e) => updateToken(key, e.target.value as never)}
                            aria-label={label}
                          />
                          <input
                            type="text"
                            value={val}
                            maxLength={7}
                            onChange={(e) => updateToken(key, e.target.value as never)}
                          />
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Tab 2: Typography & Layout */}
            {editorTab === "typography" && (
              <div style={{ display: "grid", gap: 16 }}>
                <label className="studio-stack-field">
                  <span className="studio-field-label"><Layout size={13} /> โครงสร้างหลัก (Base Layout)</span>
                  <select
                    value={draft.baseLayout}
                    disabled={Boolean(draft.isBuiltIn)}
                    onChange={(e) => setDraft((prev) => ({ ...prev, baseLayout: e.target.value as ThemeBaseLayout }))}
                  >
                    <option value="default">Ideorin Modern Studio (Header มาตรฐาน + การ์ดโค้งมน)</option>
                    <option value="editorial">Editorial Journal (หัวเว็บ Masthead แบบนิตยสาร)</option>
                    <option value="minimal">Mint Atelier (เรียบสะอาดเน้นการอ่าน)</option>
                  </select>
                </label>

                <div>
                  <p className="studio-field-label">ชุดจับคู่ฟอนต์ (Display + Body)</p>
                  <div className="font-preset-list">
                    {THEME_FONT_OPTIONS.map((opt) => {
                      const active = draft.tokens.displayFont === opt.display && draft.tokens.bodyFont === opt.body;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`font-preset-btn ${active ? "active" : ""}`}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              tokens: { ...prev.tokens, displayFont: opt.display, bodyFont: opt.body },
                            }))
                          }
                        >
                          <strong style={{ fontFamily: opt.display }}>{opt.label}</strong>
                          <small style={{ fontFamily: opt.body }}>ตัวอย่างข้อความภาษาไทยและ English Typography 123</small>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="studio-slider-grid">
                  <label className="studio-stack-field">
                    <span className="studio-field-label">ความโค้งมนของการ์ด (--radius): <strong>{radiusNum}px</strong></span>
                    <input
                      type="range"
                      min={2}
                      max={28}
                      value={radiusNum}
                      onChange={(e) => updateToken("radius", `${e.target.value}px`)}
                    />
                  </label>

                  <label className="studio-stack-field">
                    <span className="studio-field-label">ความกว้างคอลัมน์บทความ (--content-width): <strong>{widthNum}px</strong></span>
                    <input
                      type="range"
                      min={660}
                      max={920}
                      step={20}
                      value={widthNum}
                      onChange={(e) => updateToken("contentWidth", `${e.target.value}px`)}
                    />
                  </label>
                </div>

                <label className="studio-stack-field">
                  <span className="studio-field-label"><Sparkles size={13} /> ระดับ Animation ของเว็บไซต์</span>
                  <select
                    value={draft.tokens.motionPreset ?? "rich"}
                    onChange={(e) => updateToken("motionPreset", e.target.value as ThemeMotionPreset)}
                  >
                    <option value="rich">Rich Storytelling (จัดเต็ม: Scroll-driven + Parallax + Sketch draw)</option>
                    <option value="subtle">Subtle Editorial (นุ่มนวล เรียบหรู)</option>
                    <option value="minimal">Minimal (เคลื่อนไหวน้อยที่สุด)</option>
                  </select>
                </label>
              </div>
            )}

            {/* Tab 3: External CSS Link & Custom CSS */}
            {editorTab === "css" && (
              <div style={{ display: "grid", gap: 16 }}>
                <div className="studio-css-link-box">
                  <label className="studio-stack-field">
                    <span className="studio-field-label"><Link2 size={13} /> ลิงค์ไฟล์ CSS ภายนอกหรือในโปรเจกต์ (External / Local CSS Link)</span>
                    <input
                      type="text"
                      value={draft.customCssUrl}
                      onChange={(e) => setDraft((prev) => ({ ...prev, customCssUrl: e.target.value }))}
                      placeholder="/themes/custom-starter.css หรือ https://example.com/my-theme.css"
                    />
                  </label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
                    <button
                      type="button"
                      className="secondary-button"
                      style={{ fontSize: ".76rem", padding: "6px 10px" }}
                      onClick={() => setDraft((prev) => ({ ...prev, customCssUrl: "/themes/custom-starter.css" }))}
                    >
                      ใช้ไฟล์ตัวอย่าง /themes/custom-starter.css
                    </button>
                    {draft.customCssUrl && (
                      <button
                        type="button"
                        className="secondary-button"
                        style={{ fontSize: ".76rem", padding: "6px 10px" }}
                        onClick={() => setDraft((prev) => ({ ...prev, customCssUrl: "" }))}
                      >
                        ล้างลิงค์ CSS
                      </button>
                    )}
                  </div>
                  <p className="muted" style={{ margin: "8px 0 0", fontSize: ".74rem", lineHeight: 1.55 }}>
                    รองรับไฟล์ CSS ใน <code>public/themes/*.css</code> หรือ URL ที่ขึ้นต้นด้วย <code>https://</code> เพื่อให้ในอนาคตสามารถสร้างไฟล์ CSS แยกมาลิงค์ปรับเปลี่ยนหน้าเพจได้ทันที
                  </p>
                </div>

                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                    <span className="studio-field-label" style={{ margin: 0 }}><Code2 size={13} /> Custom CSS Override (มีผลกับพรีวิวทันที)</span>
                    <button
                      type="button"
                      className="secondary-button"
                      style={{ fontSize: ".74rem", padding: "5px 10px" }}
                      onClick={exportThemeCss}
                    >
                      <Download size={12} /> ดาวน์โหลดเป็นไฟล์ .css
                    </button>
                  </div>
                  <div className="css-snippet-chips">
                    {CSS_SNIPPETS.map((s) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, customCss: `${prev.customCss}${s.css}` }))}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <textarea
                    className="studio-css-textarea"
                    rows={10}
                    value={draft.customCss}
                    onChange={(e) => setDraft((prev) => ({ ...prev, customCss: e.target.value }))}
                    placeholder={`/* เขียน CSS เพิ่มเติมได้ที่นี่ เช่น */\n.public-theme[data-page="home"] .sketch-hero h1 {\n  letter-spacing: -0.04em;\n}`}
                  />
                  <p className="muted" style={{ margin: "6px 0 0", fontSize: ".72rem" }}>
                    Page Hooks พร้อมใช้: <code>[data-page=&quot;home&quot;]</code>, <code>[data-page=&quot;knowledge&quot;]</code>, <code>[data-page=&quot;article&quot;]</code>, <code>[data-page=&quot;learning&quot;]</code>, <code>[data-page=&quot;tools&quot;]</code>, <code>[data-page=&quot;portfolio&quot;]</code>
                  </p>
                </div>
              </div>
            )}

            {/* Save / Activate / Reset / Delete Bar */}
            <div className="studio-action-bar">
              <button
                type="button"
                className="primary-button"
                disabled={isPending}
                onClick={() => handleSave(true)}
              >
                <Check size={15} /> {isPending ? "กำลังบันทึก..." : "บันทึกและเปิดใช้งาน"}
              </button>
              <button
                type="button"
                className="secondary-button"
                disabled={isPending}
                onClick={() => handleSave(false)}
              >
                <Save size={14} /> บันทึกเก็บไว้ก่อน
              </button>
              {draft.isBuiltIn ? (
                <button
                  type="button"
                  className="secondary-button"
                  disabled={isPending}
                  onClick={handleResetBuiltIn}
                >
                  <RotateCcw size={14} /> รีเซ็ตค่าเดิม
                </button>
              ) : (
                <button
                  type="button"
                  className="secondary-button"
                  disabled={isPending}
                  style={{ color: "#a33434" }}
                  onClick={handleDelete}
                >
                  <Trash2 size={14} /> ลบธีมนี้
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right: Live Preview Stage */}
        <section className="admin-panel theme-preview-stage">
          <div className="panel-head">
            <h3><Eye size={15} /> ตัวอย่างแบบเรียลไทม์ (Live Preview)</h3>
            <div className="studio-preview-switches">
              <button
                type="button"
                className={previewMode === "component" ? "active" : ""}
                onClick={() => setPreviewMode("component")}
              >
                ตัวอย่างองค์ประกอบ
              </button>
              <button
                type="button"
                className={previewMode === "live-iframe" ? "active" : ""}
                onClick={() => setPreviewMode("live-iframe")}
              >
                หน้าเว็บจริง (Live)
              </button>
            </div>
          </div>

          <div className="panel-body" style={{ display: "grid", gap: 14 }}>
            {previewMode === "live-iframe" ? (
              <>
                <div className="studio-iframe-bar">
                  <div className="studio-page-pills">
                    {PREVIEW_PAGES.map((p) => (
                      <button
                        key={p.path}
                        type="button"
                        className={previewPath === p.path ? "active" : ""}
                        onClick={() => setPreviewPath(p.path)}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <div className="studio-viewport-btns" aria-label="ขนาดหน้าจอ">
                    <button type="button" className={viewport === "desktop" ? "active" : ""} onClick={() => setViewport("desktop")} title="Desktop"><Monitor size={14} /></button>
                    <button type="button" className={viewport === "tablet" ? "active" : ""} onClick={() => setViewport("tablet")} title="Tablet"><Tablet size={14} /></button>
                    <button type="button" className={viewport === "mobile" ? "active" : ""} onClick={() => setViewport("mobile")} title="Mobile"><Smartphone size={14} /></button>
                  </div>
                </div>
                <div className={`studio-iframe-frame viewport-${viewport}`}>
                  <iframe
                    ref={iframeRef}
                    key={previewPath}
                    src={previewPath}
                    title={`Live preview ${previewPath}`}
                    onLoad={() => pushPreviewToIframe(draft)}
                  />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
                  <small className="muted">แสดงหน้าจริงพร้อมสี ฟอนต์ และ Custom CSS ที่กำลังปรับ (ยังไม่กระทบผู้ชมจนกว่าจะกดเปิดใช้งาน)</small>
                  <a
                    href={`/api/theme-preview?theme=${encodeURIComponent(draft.id)}&path=${encodeURIComponent(previewPath)}`}
                    target="_blank"
                    rel="noopener"
                    className="secondary-button"
                    style={{ fontSize: ".74rem", padding: "6px 12px" }}
                  >
                    เปิดดูเต็มจอ <ExternalLink size={12} />
                  </a>
                </div>
              </>
            ) : (
              <div className="studio-live-canvas-wrap">
                {draft.customCss.trim() && (
                  <style
                    dangerouslySetInnerHTML={{
                      __html: draft.customCss
                        .replace(/<\/style/gi, "/* blocked */")
                        .replace(/\.public-theme/g, ".studio-live-canvas"),
                    }}
                  />
                )}
                <div
                  className={`studio-live-canvas theme-${draft.baseLayout}`}
                  data-page="home"
                  style={previewInlineStyle}
                >
                  {/* Mini Header */}
                  <div className="slc-header">
                    <div className="slc-brand">
                      <span className="slc-mark">I</span>
                      <strong>{siteName}</strong>
                    </div>
                    <div className="slc-nav">
                      <span>Knowledge</span>
                      <span>Learning</span>
                      <span>Tools</span>
                      <span>Portfolio</span>
                    </div>
                  </div>

                  {/* Mini Hero */}
                  <div className="slc-hero">
                    <span className="slc-eyebrow">FROM SKETCH TO REALITY</span>
                    <h4>Every idea begins with a <em>blank page.</em></h4>
                    <p>พื้นที่รวมคลังความรู้ บทเรียนวิดีโอ เครื่องมือเว็บ และพอร์ตโฟลิโอในโทนสีที่คุณกำหนดเอง</p>
                    <div className="slc-actions">
                      <span className="slc-btn-primary">เปิด Knowledge Base →</span>
                      <span className="slc-btn-secondary">ดู Portfolio</span>
                    </div>
                  </div>

                  {/* Mini Cards Grid */}
                  <div className="slc-grid">
                    <article className="slc-card">
                      <span className="slc-badge">SQL · Series ตอนที่ 1</span>
                      <h5>ออกแบบดัชนีใน MS-SQL ให้ค้นเร็วขึ้น 10 เท่า</h5>
                      <p>ตัวอย่าง Query พร้อมผลลัพธ์และแผนผัง Execution Plan ที่เข้าใจง่าย</p>
                      <div className="slc-tags">
                        <span>#SQL</span>
                        <span>#Performance</span>
                      </div>
                    </article>

                    <article className="slc-card">
                      <span className="slc-badge">Learning Hub · ทักษะทำงาน</span>
                      <h5>XLOOKUP &amp; Dynamic Array สำหรับ Excel</h5>
                      <p>บทเรียนวิดีโอคู่สูตรตัวอย่างที่พร้อมคัดลอกไปใช้กับงานจริง</p>
                      <div className="slc-code">
                        <code>=XLOOKUP(A2, Data!A:A, Data!C:C)</code>
                      </div>
                    </article>
                  </div>
                </div>
                <p className="muted" style={{ margin: "10px 0 0", fontSize: ".74rem" }}>
                  สลับไปแท็บ <strong>&quot;หน้าเว็บจริง (Live)&quot;</strong> ด้านบนเพื่อดูพรีวิวเต็มหน้าของทุกหมวด (หน้าแรก / Knowledge / Learning / Tools / Portfolio)
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
