"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { activateTheme, getActiveThemeId } from "@/core/site/settings";
import type { CustomThemeConfig } from "@/core/themes/contracts";
import {
  customThemeConfigSchema,
  deleteCustomThemeConfig,
  listAllThemeConfigs,
  resetBuiltInThemeConfig,
  saveThemeConfig,
} from "@/core/themes/service";
import { requireOwner } from "@/lib/auth";

const themeIdSchema = z.object({ themeId: z.string().min(1).max(80) });

export async function activateThemeAction(formData: FormData) {
  await requireOwner();
  const parsed = themeIdSchema.safeParse({ themeId: formData.get("themeId") });
  const all = await listAllThemeConfigs();
  const theme = parsed.success ? all.find((item) => item.id === parsed.data.themeId) : undefined;
  if (!theme) redirect("/admin/themes?result=invalid");
  await activateTheme(theme.id, "2.0.0");
  revalidatePath("/", "layout");
  revalidatePath("/admin/themes");
  redirect("/admin/themes?result=activated");
}

export async function saveThemeStudioAction(
  input: CustomThemeConfig,
  activateNow: boolean,
): Promise<{ ok: true; theme: CustomThemeConfig; activated: boolean } | { ok: false; error: string }> {
  await requireOwner();
  const parsed = customThemeConfigSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return { ok: false, error: firstIssue?.message ?? "ข้อมูลธีมไม่ถูกต้อง" };
  }
  try {
    const saved = await saveThemeConfig(parsed.data);
    if (activateNow) {
      await activateTheme(saved.id, "2.0.0");
    }
    revalidatePath("/", "layout");
    revalidatePath("/admin/themes");
    return { ok: true, theme: saved, activated: activateNow };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "ไม่สามารถบันทึกธีมได้" };
  }
}

export async function deleteThemeStudioAction(
  themeId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireOwner();
  const deleted = await deleteCustomThemeConfig(themeId);
  if (!deleted) {
    return { ok: false, error: "ไม่สามารถลบธีมมาตรฐานของระบบได้" };
  }
  const active = await getActiveThemeId();
  if (active === themeId) {
    await activateTheme("default", "2.1.0");
  }
  revalidatePath("/", "layout");
  revalidatePath("/admin/themes");
  return { ok: true };
}

export async function resetThemeStudioAction(
  themeId: string,
): Promise<{ ok: true; themes: CustomThemeConfig[] }> {
  await requireOwner();
  await resetBuiltInThemeConfig(themeId);
  revalidatePath("/", "layout");
  revalidatePath("/admin/themes");
  const themes = await listAllThemeConfigs();
  return { ok: true, themes };
}
