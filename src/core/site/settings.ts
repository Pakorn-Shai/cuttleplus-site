import "server-only";

import { prisma } from "@/lib/prisma";

export interface NavigationItem {
  id: string;
  label: string;
  url: string;
  type: "page" | "category" | "series" | "collection" | "external" | "custom";
  position: number;
  visible: boolean;
}

export interface SiteSettings {
  siteName: string;
  siteDescription: string;
  footerText: string;
  // Section 11: SEO defaults
  defaultMetaTitle: string;
  defaultMetaDescription: string;
  ogImageUrl: string;
  // Section 11: Footer & social links
  socialLinks: string; // JSON string of { label, url }[]
  // Section 11: Site logo
  logoUrl: string;
  faviconUrl: string;
  // Section 11: Localization
  defaultLanguage: string;
  timezone: string;
  // Section 11: Analytics
  analyticsId: string;
  // Section 11: Navigation
  navigationItems: string; // JSON string of NavigationItem[]
  // Section 12: AI Settings
  aiModel: string;
  aiMaxTokens: number;
  aiTimeoutMs: number;
  aiMonthlyBudgetUsd: number;
  aiUsageThisMonthUsd: number;
  // Section 16: Security review document
  securityReviewNotes: string;
  // Section 11: Upload limits & feature flags
  maxUploadBytes: number;
  featureFlags: string; // JSON string of { [key: string]: boolean }
}

const defaultNavigationItems: NavigationItem[] = [
  { id: "nav-knowledge", label: "Knowledge Base", url: "/knowledge", type: "page", position: 1, visible: true },
  { id: "nav-learning", label: "Learning Hub", url: "/learning", type: "page", position: 2, visible: true },
  { id: "nav-tools", label: "Web Tools", url: "/tools", type: "page", position: 3, visible: true },
  { id: "nav-portfolio", label: "Portfolio", url: "/portfolio", type: "page", position: 4, visible: true },
];

const legacyDefaultNavUrls = ["/knowledge", "/categories", "/tags", "/series", "/about"];

const legacyBrandNames = new Set([
  "Knowledge Hub",
  "Knowledge & Creation Hub",
  "CuttlePlus",
  "CuttlePlus Hub",
]);

export const defaultSiteSettings: SiteSettings = {
  siteName: "Ideorin Hub",
  siteDescription: "พื้นที่รวมคลังความรู้ บทเรียนวิดีโอ เครื่องมือเว็บ และพอร์ตโฟลิโอ — From Sketch to Reality",
  footerText: "Every idea begins with a blank page.",
  defaultMetaTitle: "Ideorin Hub",
  defaultMetaDescription: "คลังความรู้ บทเรียนวิดีโอ เครื่องมือเว็บ และพอร์ตโฟลิโอ — Ideorin Hub",
  ogImageUrl: "",
  socialLinks: "[]",
  logoUrl: "",
  faviconUrl: "",
  defaultLanguage: "th",
  timezone: "Asia/Bangkok",
  analyticsId: "",
  navigationItems: JSON.stringify(defaultNavigationItems),
  aiModel: "",
  aiMaxTokens: 4096,
  aiTimeoutMs: 60000,
  aiMonthlyBudgetUsd: 0,
  aiUsageThisMonthUsd: 0,
  securityReviewNotes: "",
  maxUploadBytes: 5 * 1024 * 1024, // 5 MiB default
  featureFlags: "{}",
};

const settingKeys = Object.keys(defaultSiteSettings) as (keyof SiteSettings)[];

const REQUIRED_NON_EMPTY_KEYS = new Set<keyof SiteSettings>([
  "siteName",
  "defaultMetaTitle",
  "defaultLanguage",
  "timezone",
  "navigationItems",
  "socialLinks",
  "featureFlags",
]);

export async function getSiteSettings(): Promise<SiteSettings> {
  let rows: { key: string; valueJson: unknown }[] = [];
  try {
    rows = await prisma.siteSetting.findMany({ where: { key: { in: settingKeys } } });
  } catch {
    return { ...defaultSiteSettings };
  }

  const values = new Map(rows.map((row) => [row.key, row.valueJson]));
  const resolved = Object.fromEntries(settingKeys.map((key) => {
    const value = values.get(key);
    const fallback = defaultSiteSettings[key];

    if (typeof fallback === "number") {
      if (typeof value === "number" && Number.isFinite(value)) return [key, value];
      if (typeof value === "string" && value.trim() !== "") {
        const parsed = Number(value);
        if (Number.isFinite(parsed)) return [key, parsed];
      }
      return [key, fallback];
    }

    if (typeof value === "string") {
      if (REQUIRED_NON_EMPTY_KEYS.has(key)) {
        return [key, value.trim() ? value : fallback];
      }
      return [key, value];
    }

    return [key, fallback];
  })) as unknown as SiteSettings;

  // Automatically upgrade untouched legacy default brand names to Ideorin Hub
  if (legacyBrandNames.has(resolved.siteName.trim())) {
    resolved.siteName = defaultSiteSettings.siteName;
  }
  if (legacyBrandNames.has(resolved.defaultMetaTitle.trim())) {
    resolved.defaultMetaTitle = defaultSiteSettings.defaultMetaTitle;
  }

  // Automatically upgrade untouched Phase I default navigation to the 4-section Phase II navigation
  try {
    const parsedNav = JSON.parse(resolved.navigationItems) as NavigationItem[];
    if (
      Array.isArray(parsedNav)
      && parsedNav.length === legacyDefaultNavUrls.length
      && parsedNav.every((item, idx) => item.url === legacyDefaultNavUrls[idx])
    ) {
      resolved.navigationItems = JSON.stringify(defaultNavigationItems);
    }
  } catch {
    resolved.navigationItems = JSON.stringify(defaultNavigationItems);
  }

  return resolved;
}

export async function saveSiteSettings(settings: SiteSettings) {
  await prisma.$transaction(settingKeys.map((key) => prisma.siteSetting.upsert({
    where: { key },
    update: { valueJson: settings[key] },
    create: { key, valueJson: settings[key] },
  })));
}

export async function getActiveThemeId() {
  return (await prisma.themeActivation.findUnique({ where: { id: "active-theme" } }))?.themeId ?? "default";
}

export async function activateTheme(themeId: string, themeVersion: string) {
  await prisma.themeActivation.upsert({
    where: { id: "active-theme" },
    update: { themeId, themeVersion, settingsJson: {}, activatedAt: new Date() },
    create: { id: "active-theme", themeId, themeVersion, settingsJson: {} },
  });
}
