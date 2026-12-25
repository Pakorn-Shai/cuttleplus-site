import type { ComponentType, ReactNode } from "react";

export type ThemeFeature = "home" | "library" | "article" | "series" | "custom-css";

export type ThemeBaseLayout = "default" | "editorial" | "minimal";

export type ThemeMotionPreset = "rich" | "subtle" | "minimal";

export interface ThemeManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  engineVersion: string;
  supportedFeatures: ThemeFeature[];
  settingsSchemaVersion: number;
}

export interface ThemeTokens {
  surface: string;
  surface2: string;
  surfaceSoft: string;
  ink: string;
  muted: string;
  line: string;
  accent: string;
  accentSoft: string;
  displayFont: string;
  bodyFont: string;
  contentWidth: string;
  radius: string;
  motionPreset?: ThemeMotionPreset;
}

export interface CustomThemeConfig {
  id: string;
  name: string;
  description: string;
  baseLayout: ThemeBaseLayout;
  tokens: ThemeTokens;
  customCssUrl: string;
  customCss: string;
  isBuiltIn?: boolean;
  updatedAt?: string;
}

export const THEME_FONT_OPTIONS = [
  {
    id: "editorial-thai",
    label: "Editorial Serif + Noto Thai (แนะนำ)",
    display: "var(--font-serif), var(--font-thai), Georgia, serif",
    body: "var(--font-thai), var(--font-jakarta), system-ui, sans-serif",
  },
  {
    id: "modern-studio",
    label: "Plus Jakarta + Noto Thai (ทันสมัย)",
    display: "var(--font-jakarta), var(--font-thai), system-ui, sans-serif",
    body: "var(--font-thai), var(--font-jakarta), system-ui, sans-serif",
  },
  {
    id: "classic-serif",
    label: "Classic Serif + Noto Thai (สิ่งพิมพ์)",
    display: "var(--font-serif), Georgia, 'Times New Roman', var(--font-thai), serif",
    body: "var(--font-thai), Georgia, serif",
  },
  {
    id: "clean-thai",
    label: "Noto Sans Thai (เรียบคม)",
    display: "var(--font-thai), ui-sans-serif, system-ui, sans-serif",
    body: "var(--font-thai), ui-sans-serif, system-ui, sans-serif",
  },
  {
    id: "mono-tech",
    label: "JetBrains Mono + Noto Thai (สายเทค)",
    display: "var(--font-mono), var(--font-thai), monospace",
    body: "var(--font-thai), var(--font-jakarta), system-ui, sans-serif",
  },
] as const;

export interface ThemeShellProps {
  children: ReactNode;
  themeConfig?: CustomThemeConfig;
}

export interface ThemeNavItem {
  label: string;
  url: string;
  visible: boolean;
}

export interface ThemeHeaderProps {
  siteName: string;
  navigationItems: ThemeNavItem[];
}

export interface ThemeFooterProps {
  siteName: string;
  footerText: string;
}

export interface ThemeHeroCategory {
  name: string;
  slug: string;
  color: string;
  count: number;
}

export interface ThemeHomeHeroProps {
  siteName: string;
  siteDescription: string;
  categories: ThemeHeroCategory[];
  totalContents: number;
  recentTitles: string[];
}

export interface PublicTheme {
  manifest: ThemeManifest;
  tokens: ThemeTokens;
  components: {
    /** Root wrapper that provides theme CSS variables. Required. */
    Shell: ComponentType<ThemeShellProps>;
    /** Optional site header. Falls back to the core SiteHeader. */
    Header?: ComponentType<ThemeHeaderProps>;
    /** Optional site footer. Falls back to the core SiteFooter. */
    Footer?: ComponentType<ThemeFooterProps>;
    /** Optional homepage hero. Falls back to the core DefaultHomeHero. */
    HomeHero?: ComponentType<ThemeHomeHeroProps>;
    /** Small visual sample rendered on the admin Theme Manager card. */
    AdminPreview?: ComponentType;
  };
}