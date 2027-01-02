"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getStorageAdapter } from "@/core/media/storage";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const updateMediaSchema = z.object({
  id: z.string().cuid(),
  altText: z.string().trim().min(1).max(240),
  caption: z.string().trim().max(400).optional(),
  credit: z.string().trim().max(240).optional(),
  visibility: z.enum(["PRIVATE", "UNLISTED", "PUBLIC"]),
});

export async function updateMediaMetadataAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = updateMediaSchema.safeParse({
    id: String(formData.get("id") ?? ""),
    altText: String(formData.get("altText") ?? ""),
    caption: String(formData.get("caption") ?? ""),
    credit: String(formData.get("credit") ?? ""),
    visibility: String(formData.get("visibility") ?? "PRIVATE"),
  });
  if (!parsed.success) redirect("/admin/media?error=invalid");

  await prisma.$transaction([
    prisma.media.update({
      where: { id: parsed.data.id },
      data: {
        altText: parsed.data.altText,
        caption: parsed.data.caption || null,
        credit: parsed.data.credit || null,
        visibility: parsed.data.visibility,
      },
    }),
    prisma.auditLog.create({
      data: {
        userId: owner.id,
        action: "MEDIA_UPDATED",
        entityType: "Media",
        entityId: parsed.data.id,
      },
    }),
  ]);
  revalidatePath("/admin/media");
  redirect("/admin/media?saved=1");
}

export async function deleteMediaAction(formData: FormData) {
  const owner = await requireOwner();
  const id = z.string().cuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const media = await prisma.media.findUnique({ where: { id: id.data }, include: { _count: { select: { coverFor: true } } } });
  if (!media) redirect("/admin/media");
  if (media._count.coverFor) redirect("/admin/media?error=in_use");
  try {
    await getStorageAdapter(media.storageProvider).delete(media.objectKey);
  } catch (error) {
    console.warn("Media storage delete failed, proceeding with DB cleanup:", error);
  }
  await prisma.$transaction([
    prisma.media.delete({ where: { id: media.id } }),
    prisma.auditLog.create({ data: { userId: owner.id, action: "MEDIA_DELETED", entityType: "Media", entityId: media.id } }),
  ]);
  revalidatePath("/admin/media");
  redirect("/admin/media");
}
