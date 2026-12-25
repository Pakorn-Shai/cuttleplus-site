"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { AGENT_SCOPES, generateAgentApiKey } from "@/core/agent/auth";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const createKeySchema = z.object({
  name: z.string().trim().min(2).max(100),
  scopes: z.array(z.enum(AGENT_SCOPES)).min(1),
});

export async function createAgentKeyAction(formData: FormData): Promise<{ error?: string; rawKey?: string; keyName?: string }> {
  const owner = await requireOwner();
  const parsed = createKeySchema.safeParse({
    name: String(formData.get("name") ?? ""),
    scopes: formData.getAll("scopes").map(String),
  });
  if (!parsed.success) return { error: "กรุณาระบุชื่อ Agent และเลือกอย่างน้อย 1 สิทธิ์" };

  const generated = generateAgentApiKey();
  const created = await prisma.agentApiKey.create({
    data: {
      name: parsed.data.name,
      keyPrefix: generated.keyPrefix,
      keyHash: generated.keyHash,
      scopes: parsed.data.scopes,
      active: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: owner.id,
      action: "AGENT_KEY_CREATED",
      entityType: "AgentApiKey",
      entityId: created.id,
      metadataJson: { name: created.name, scopes: created.scopes, keyPrefix: created.keyPrefix },
    },
  });

  revalidatePath("/admin/agent");
  return { rawKey: generated.rawKey, keyName: created.name };
}

export async function revokeAgentKeyAction(formData: FormData) {
  const owner = await requireOwner();
  const id = String(formData.get("keyId") ?? "");
  if (!id) redirect("/admin/agent?result=invalid" as Route);

  const key = await prisma.agentApiKey.findUnique({ where: { id } });
  if (!key) redirect("/admin/agent?result=not_found" as Route);

  await prisma.$transaction([
    prisma.agentApiKey.update({
      where: { id: key.id },
      data: { active: false, revokedAt: new Date() },
    }),
    prisma.auditLog.create({
      data: {
        userId: owner.id,
        action: "AGENT_KEY_REVOKED",
        entityType: "AgentApiKey",
        entityId: key.id,
        metadataJson: { name: key.name, keyPrefix: key.keyPrefix },
      },
    }),
  ]);

  revalidatePath("/admin/agent");
  redirect("/admin/agent?result=revoked" as Route);
}

/**
 * Compute next 07:00 Asia/Bangkok (UTC+7 -> 00:00 UTC) timestamp.
 * If it is currently before 07:00 Bangkok time today, schedule for 07:00 today;
 * otherwise schedule for 07:00 tomorrow.
 */
function nextMorningBangkok0700(now = new Date()): Date {
  const bangkokOffsetMs = 7 * 60 * 60 * 1000;
  const bangkokNow = new Date(now.getTime() + bangkokOffsetMs);
  const target = new Date(Date.UTC(
    bangkokNow.getUTCFullYear(),
    bangkokNow.getUTCMonth(),
    bangkokNow.getUTCDate(),
    0, // 00:00 UTC == 07:00 ICT
    0,
    0,
    0,
  ));
  if (target.getTime() <= now.getTime() + 5 * 60 * 1000) {
    target.setUTCDate(target.getUTCDate() + 1);
  }
  return target;
}

export async function approveAndScheduleMorningAction(formData: FormData) {
  const owner = await requireOwner();
  const contentId = String(formData.get("contentId") ?? "");
  if (!contentId) redirect("/admin/agent?result=invalid" as Route);

  const existing = await prisma.content.findUnique({ where: { id: contentId } });
  if (!existing || existing.deletedAt) redirect("/admin/agent?result=not_found" as Route);
  if (!existing.title.trim() || !existing.slug.trim() || !existing.plainText.trim()) {
    redirect("/admin/agent?result=incomplete" as Route);
  }

  const customTime = String(formData.get("scheduledAt") ?? "").trim();
  const scheduledAt = customTime ? new Date(customTime) : nextMorningBangkok0700();
  if (Number.isNaN(scheduledAt.getTime())) redirect("/admin/agent?result=invalid" as Route);

  await prisma.$transaction(async (tx) => {
    await tx.content.update({
      where: { id: existing.id },
      data: {
        status: "SCHEDULED",
        scheduledAt,
        visibility: existing.visibility === "PRIVATE" ? "PUBLIC" : existing.visibility,
      },
    });
    await tx.auditLog.create({
      data: {
        userId: owner.id,
        action: "REVIEW_APPROVED_SCHEDULED",
        entityType: "Content",
        entityId: existing.id,
        metadataJson: { scheduledAt: scheduledAt.toISOString(), previousStatus: existing.status },
      },
    });
  });

  revalidatePath("/admin/agent");
  revalidatePath("/admin/content");
  revalidatePath("/admin");
  redirect("/admin/agent?result=approved_scheduled" as Route);
}

export async function reviewAction(formData: FormData) {
  const owner = await requireOwner();
  const contentId = String(formData.get("contentId") ?? "");
  const decision = String(formData.get("decision") ?? "");
  if (!contentId || (decision !== "publish_now" && decision !== "reject_to_draft")) {
    redirect("/admin/agent?result=invalid" as Route);
  }

  const existing = await prisma.content.findUnique({ where: { id: contentId } });
  if (!existing || existing.deletedAt) redirect("/admin/agent?result=not_found" as Route);

  await prisma.$transaction(async (tx) => {
    if (decision === "publish_now") {
      const updated = await tx.content.update({
        where: { id: existing.id },
        data: {
          status: "PUBLISHED",
          visibility: existing.visibility === "PRIVATE" ? "PUBLIC" : existing.visibility,
          publishedAt: existing.publishedAt ?? new Date(),
          scheduledAt: null,
        },
      });
      const latest = await tx.contentRevision.aggregate({ where: { contentId: updated.id }, _max: { revisionNumber: true } });
      await tx.contentRevision.create({
        data: {
          contentId: updated.id,
          revisionNumber: (latest._max.revisionNumber ?? 0) + 1,
          title: updated.title,
          excerpt: updated.excerpt,
          contentJson: updated.contentJson as Prisma.InputJsonValue,
          contentHtml: updated.contentHtml,
          plainText: updated.plainText,
          createdById: owner.id,
          reason: "Approved from Review Queue & Published",
        },
      });
      await tx.auditLog.create({
        data: { userId: owner.id, action: "REVIEW_PUBLISHED_NOW", entityType: "Content", entityId: updated.id },
      });
    } else {
      await tx.content.update({
        where: { id: existing.id },
        data: { status: "DRAFT", scheduledAt: null },
      });
      await tx.auditLog.create({
        data: { userId: owner.id, action: "REVIEW_RETURNED_DRAFT", entityType: "Content", entityId: existing.id },
      });
    }
  });

  revalidatePath("/");
  revalidatePath("/knowledge");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  revalidatePath("/admin");
  revalidatePath("/admin/content");
  revalidatePath("/admin/agent");
  redirect(`/admin/agent?result=${decision}` as Route);
}
