import type { CSSProperties } from "react";
import type { PublicTheme, ThemeShellProps, ThemeTokens } from "@/core/themes/contracts";

export const DEFAULT_THEME_TOKENS: ThemeTokens = {
  surface: "#F7F5F0",
  surface2: "#E8DFD0",
  surfaceSoft: "#FBF9F5",
  ink: "#252525",
  muted: "#6E6A63",
  line: "#E2D9C8",
  accent: "#F28C38",
  accentSoft: "#FDEBD7",
  displayFont: "var(--font-serif), var(--font-thai), Georgia, serif",
  bodyFont: "var(--font-thai), var(--font-jakarta), system-ui, sans-serif",
  contentWidth: "760px",
  radius: "18px",
  motionPreset: "rich",
};

export function tokensToCssVars(tokens: ThemeTokens): CSSProperties {
  return {
    "--color-background": tokens.surface,
    "--color-paper": tokens.surface2,
    "--color-accent": tokens.accent,
    "--color-text": tokens.ink,
    "--color-secondary": tokens.muted,
    "--surface": tokens.surface,
    "--surface-2": tokens.surface2,
    "--surface-soft": tokens.surfaceSoft,
    "--ink": tokens.ink,
    "--muted": tokens.muted,
    "--line": tokens.line,
    "--accent": tokens.accent,
    "--accent-soft": tokens.accentSoft,
    "--display-font": tokens.displayFont,
    "--body-font": tokens.bodyFont,
    "--content-width": tokens.contentWidth,
    "--radius": tokens.radius,
  } as CSSProperties;
}

function DefaultShell({ children, themeConfig }: ThemeShellProps) {
  const tokens = themeConfig?.tokens ?? DEFAULT_THEME_TOKENS;
  const motion = tokens.motionPreset ?? "rich";
  return (
    <div
      className="public-theme theme-default"
      data-theme-id={themeConfig?.id ?? "default"}
      data-motion={motion}
      style={tokensToCssVars(tokens)}
    >
      {children}
    </div>
  );
}

function DefaultAdminPreview() {
  return (
    <div className="theme-preview clarity" aria-hidden="true">
      <div className="theme-preview-bar" />
      <div className="theme-preview-copy" />
    </div>
  );
}

export const defaultTheme: PublicTheme = {
  manifest: {
    id: "default",
    name: "Ideorin Sketch (Default)",
    version: "2.1.0",
    author: "Ideorin Hub",
    description: "โทนกระดาษอุ่นสบายตา (#F7F5F0 / #E8DFD0 / #F28C38) ผสานหัวข้อแบบ Editorial Serif และแอนิเมชันสมุดสเก็ตช์",
    engineVersion: ">=2.0 <3.0",
    supportedFeatures: ["home", "library", "article", "series", "custom-css"],
    settingsSchemaVersion: 2,
  },
  tokens: DEFAULT_THEME_TOKENS,
  components: { Shell: DefaultShell, AdminPreview: DefaultAdminPreview },
};
