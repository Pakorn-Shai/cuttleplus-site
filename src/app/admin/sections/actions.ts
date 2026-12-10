"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { sectionSchemas } from "@/core/site/sections-schema";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function saveSectionAction(_state: { message: string }, formData: FormData) {
  const owner = await requireOwner();
  const section = z.enum(["learning", "portfolio", "tools"]).safeParse(formData.get("section"));
  const value = formData.get("config");
  if (!section.success || typeof value !== "string" || value.length > 600000) return { message: "ข้อมูลไม่ถูกต้องหรือมีขนาดเกินกำหนด" };
  let json: unknown;
  try { json = JSON.parse(value); } catch { return { message: "กรุณาตรวจรูปแบบ JSON" }; }
  const data = sectionSchemas[section.data].safeParse(json);
  if (!data.success) {
    return { message: data.error.issues.slice(0, 4).map((issue) => [issue.path.join("."), issue.message].filter(Boolean).join(" · ")).join("\n") };
  }

  const key = `section.${section.data}`;
  const valueJson = data.data as unknown as Prisma.InputJsonValue;
  await prisma.$transaction([
    prisma.siteSetting.upsert({ where: { key }, create: { key, valueJson }, update: { valueJson } }),
    prisma.auditLog.create({ data: {
      userId: owner.id, entityType: "SiteSetting", entityId: key, action: "PUBLIC_SECTION_UPDATED",
      metadataJson: { published: data.data.published },
    } }),
  ]);
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  redirect("/admin/sections?saved=1");
}
