import "server-only";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getActiveThemeId } from "@/core/site/settings";
import { getTheme, listThemes } from "@/themes/registry";
import type { CustomThemeConfig, PublicTheme, ThemeBaseLayout } from "./contracts";

const CUSTOM_THEMES_KEY = "ideorin_custom_themes_v1";

const hexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, "สีต้องอยู่ในรูปแบบ #RRGGBB");

export const customThemeConfigSchema = z.object({
  id: z.string().trim().min(2).max(64).regex(/^[a-z0-9-]+$/, "ID ต้องเป็นตัวพิมพ์เล็ก a-z, ตัวเลข และขีดกลางเท่านั้น"),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).default(""),
  baseLayout: z.enum(["default", "editorial", "minimal"]).default("default"),
  tokens: z.object({
    surface: hexColorSchema,
    surface2: hexColorSchema,
    surfaceSoft: hexColorSchema,
    ink: hexColorSchema,
    muted: hexColorSchema,
    line: hexColorSchema,
    accent: hexColorSchema,
    accentSoft: hexColorSchema,
    displayFont: z.string().trim().min(1).max(200),
    bodyFont: z.string().trim().min(1).max(200),
    contentWidth: z.string().trim().regex(/^\d{3,4}px$/, "ความกว้างต้องเป็น px เช่น 760px"),
    radius: z.string().trim().regex(/^\d{1,2}px$/, "ความโค้งมนต้องเป็น px เช่น 18px"),
    motionPreset: z.enum(["rich", "subtle", "minimal"]).default("rich"),
  }),
  customCssUrl: z.string().trim().max(500).default(""),
  customCss: z.string().max(32000).default(""),
  isBuiltIn: z.boolean().optional(),
  updatedAt: z.string().optional(),
});

export function validateThemeCssUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("..")) return null;
    if (!/^\/[a-zA-Z0-9/_\-.?=&%]+$/.test(trimmed)) return null;
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function sanitizeThemeCustomCss(css: string): string {
  return css
    .replace(/<\/style/gi, "/* blocked */")
    .replace(/<script/gi, "/* blocked */")
    .replace(/javascript\s*:/gi, "/* blocked */")
    .replace(/expression\s*\(/gi, "/* blocked */(")
    .slice(0, 32000);
}

function builtInThemeConfigs(): CustomThemeConfig[] {
  return listThemes().map((theme) => ({
    id: theme.manifest.id,
    name: theme.manifest.name,
    description: theme.manifest.description,
    baseLayout: theme.manifest.id as ThemeBaseLayout,
    tokens: {
      ...theme.tokens,
      motionPreset: theme.tokens.motionPreset ?? "rich",
    },
    customCssUrl: "",
    customCss: "",
    isBuiltIn: true,
  }));
}

async function readStoredThemes(): Promise<CustomThemeConfig[]> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: CUSTOM_THEMES_KEY } });
    if (!row) return [];
    const raw = typeof row.valueJson === "string" ? JSON.parse(row.valueJson) : row.valueJson;
    if (!Array.isArray(raw)) return [];
    const validated: CustomThemeConfig[] = [];
    for (const item of raw) {
      const parsed = customThemeConfigSchema.safeParse(item);
      if (parsed.success) {
        const safeUrl = validateThemeCssUrl(parsed.data.customCssUrl) ?? "";
        validated.push({
          ...parsed.data,
          customCssUrl: safeUrl,
          customCss: sanitizeThemeCustomCss(parsed.data.customCss),
        });
      }
    }
    return validated;
  } catch {
    return [];
  }
}

async function writeStoredThemes(themes: CustomThemeConfig[]) {
  await prisma.siteSetting.upsert({
    where: { key: CUSTOM_THEMES_KEY },
    update: { valueJson: JSON.stringify(themes) },
    create: { key: CUSTOM_THEMES_KEY, valueJson: JSON.stringify(themes) },
  });
}

export async function listAllThemeConfigs(): Promise<CustomThemeConfig[]> {
  const builtIns = builtInThemeConfigs();
  const stored = await readStoredThemes();
  const storedMap = new Map(stored.map((item) => [item.id, item]));

  const merged: CustomThemeConfig[] = builtIns.map((base) => {
    const override = storedMap.get(base.id);
    if (!override) return base;
    return {
      ...base,
      ...override,
      id: base.id,
      baseLayout: base.baseLayout,
      isBuiltIn: true,
    };
  });

  const builtInIds = new Set(builtIns.map((b) => b.id));
  for (const item of stored) {
    if (!builtInIds.has(item.id)) {
      merged.push({ ...item, isBuiltIn: false });
    }
  }

  return merged;
}

export async function hasAnyTheme(id: string): Promise<boolean> {
  const all = await listAllThemeConfigs();
  return all.some((item) => item.id === id);
}

export async function getResolvedTheme(overrideThemeId?: string | null): Promise<{
  theme: PublicTheme;
  config: CustomThemeConfig;
  activeThemeId: string;
}> {
  const [activeThemeId, allConfigs] = await Promise.all([
    getActiveThemeId(),
    listAllThemeConfigs(),
  ]);
  const targetId = overrideThemeId || activeThemeId || "default";
  const config = allConfigs.find((c) => c.id === targetId)
    ?? allConfigs.find((c) => c.id === "default")
    ?? builtInThemeConfigs()[0];
  const theme = getTheme(config.baseLayout);
  return { theme, config, activeThemeId };
}

export async function saveThemeConfig(input: CustomThemeConfig): Promise<CustomThemeConfig> {
  const parsed = customThemeConfigSchema.parse(input);
  const safeCssUrl = validateThemeCssUrl(parsed.customCssUrl);
  if (safeCssUrl === null) {
    throw new Error("ลิงค์ CSS ไม่ถูกต้อง (ต้องขึ้นต้นด้วย https:// หรือ / เช่น /themes/my-theme.css)");
  }
  const builtInIds = new Set(["default", "editorial", "minimal"]);
  const nextConfig: CustomThemeConfig = {
    ...parsed,
    baseLayout: builtInIds.has(parsed.id) ? (parsed.id as ThemeBaseLayout) : parsed.baseLayout,
    customCssUrl: safeCssUrl,
    customCss: sanitizeThemeCustomCss(parsed.customCss),
    isBuiltIn: builtInIds.has(parsed.id),
    updatedAt: new Date().toISOString(),
  };

  const stored = await readStoredThemes();
  const idx = stored.findIndex((item) => item.id === nextConfig.id);
  if (idx >= 0) {
    stored[idx] = nextConfig;
  } else {
    stored.push(nextConfig);
  }
  await writeStoredThemes(stored);
  return nextConfig;
}

export async function resetBuiltInThemeConfig(id: string): Promise<void> {
  const stored = await readStoredThemes();
  const filtered = stored.filter((item) => item.id !== id);
  await writeStoredThemes(filtered);
}

export async function deleteCustomThemeConfig(id: string): Promise<boolean> {
  if (id === "default" || id === "editorial" || id === "minimal") {
    return false;
  }
  const stored = await readStoredThemes();
  const filtered = stored.filter((item) => item.id !== id);
  await writeStoredThemes(filtered);
  return true;
}
