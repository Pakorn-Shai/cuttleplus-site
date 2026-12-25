import type { PublicTheme, ThemeShellProps, ThemeTokens } from "@/core/themes/contracts";
import { tokensToCssVars } from "@/themes/default/theme";
import { EditorialFooter } from "./footer";
import { EditorialHeader } from "./header";
import { EditorialHero } from "./hero";

export const EDITORIAL_THEME_TOKENS: ThemeTokens = {
  surface: "#FAF7F1",
  surface2: "#F0E9DC",
  surfaceSoft: "#FFFDF9",
  ink: "#221E1A",
  muted: "#6B6359",
  line: "#DDD3C2",
  accent: "#8A3B2E",
  accentSoft: "#F4E5DD",
  displayFont: "var(--font-serif), Georgia, var(--font-thai), serif",
  bodyFont: "var(--font-thai), Georgia, serif",
  contentWidth: "740px",
  radius: "4px",
  motionPreset: "subtle",
};

function EditorialShell({ children, themeConfig }: ThemeShellProps) {
  const tokens = themeConfig?.tokens ?? EDITORIAL_THEME_TOKENS;
  const motion = tokens.motionPreset ?? "subtle";
  return (
    <div
      className="public-theme theme-editorial"
      data-theme-id={themeConfig?.id ?? "editorial"}
      data-motion={motion}
      style={tokensToCssVars(tokens)}
    >
      {children}
    </div>
  );
}

function EditorialAdminPreview() {
  return (
    <div className="theme-preview editorial" aria-hidden="true">
      <div className="theme-preview-ed-kicker" />
      <div className="theme-preview-ed-title" />
      <div className="theme-preview-ed-rule" />
      <div className="theme-preview-ed-columns">
        <span /><span /><span /><span />
      </div>
    </div>
  );
}

export const editorialTheme: PublicTheme = {
  manifest: {
    id: "editorial",
    name: "Editorial Journal",
    version: "2.0.0",
    author: "Ideorin Hub",
    description: "โครงหน้าแบบนิตยสารและสิ่งพิมพ์ — masthead กึ่งกลาง เส้นคั่นบางคมชัด โทนกระดาษงาช้างและแดงดินเผา",
    engineVersion: ">=2.0 <3.0",
    supportedFeatures: ["home", "library", "article", "series", "custom-css"],
    settingsSchemaVersion: 2,
  },
  tokens: EDITORIAL_THEME_TOKENS,
  components: {
    Shell: EditorialShell,
    Header: EditorialHeader,
    Footer: EditorialFooter,
    HomeHero: EditorialHero,
    AdminPreview: EditorialAdminPreview,
  },
};