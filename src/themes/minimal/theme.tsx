import type { PublicTheme, ThemeShellProps, ThemeTokens } from "@/core/themes/contracts";
import { tokensToCssVars } from "@/themes/default/theme";

export const MINIMAL_THEME_TOKENS: ThemeTokens = {
  surface: "#F4F8F6",
  surface2: "#E4EFEA",
  surfaceSoft: "#FFFFFF",
  ink: "#1E2A26",
  muted: "#5A6E67",
  line: "#D3E2DC",
  accent: "#0B766E",
  accentSoft: "#DFF4EF",
  displayFont: "var(--font-jakarta), var(--font-thai), system-ui, sans-serif",
  bodyFont: "var(--font-thai), var(--font-jakarta), system-ui, sans-serif",
  contentWidth: "740px",
  radius: "12px",
  motionPreset: "subtle",
};

function MinimalShell({ children, themeConfig }: ThemeShellProps) {
  const tokens = themeConfig?.tokens ?? MINIMAL_THEME_TOKENS;
  const motion = tokens.motionPreset ?? "subtle";
  return (
    <div
      className="public-theme theme-minimal"
      data-theme-id={themeConfig?.id ?? "minimal"}
      data-motion={motion}
      style={tokensToCssVars(tokens)}
    >
      {children}
    </div>
  );
}

function MinimalAdminPreview() {
  return (
    <div className="theme-preview minimal" aria-hidden="true">
      <div className="theme-preview-bar" />
      <div className="theme-preview-copy" />
    </div>
  );
}

export const minimalTheme: PublicTheme = {
  manifest: {
    id: "minimal",
    name: "Mint Atelier",
    version: "2.0.0",
    author: "Ideorin Hub",
    description: "โทนเขียวมิ้นต์สงบ สะอาดตา เหมาะกับการอ่านบทความเทคนิคและบทเรียนยาว ๆ",
    engineVersion: ">=2.0 <3.0",
    supportedFeatures: ["home", "library", "article", "series", "custom-css"],
    settingsSchemaVersion: 2,
  },
  tokens: MINIMAL_THEME_TOKENS,
  components: { Shell: MinimalShell, AdminPreview: MinimalAdminPreview },
};
