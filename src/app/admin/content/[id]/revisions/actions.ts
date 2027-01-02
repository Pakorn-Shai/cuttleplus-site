"use server";

import type { Route } from "next";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { restoreContentRevision } from "@/core/content/editor-service";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const restoreSchema = z.object({ contentId: z.string().cuid(), revisionId: z.string().cuid() });

export async function restoreRevisionAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = restoreSchema.safeParse({ contentId: formData.get("contentId"), revisionId: formData.get("revisionId") });
  if (!parsed.success) return;
  await restoreContentRevision(parsed.data.contentId, parsed.data.revisionId, owner.id);
  const content = await prisma.content.findUnique({ where: { id: parsed.data.contentId }, select: { slug: true } });
  revalidatePath(`/admin/content/${parsed.data.contentId}/edit`);
  revalidatePath(`/admin/content/${parsed.data.contentId}/revisions`);
  revalidatePath("/");
  revalidatePath("/knowledge");
  if (content?.slug) revalidatePath(`/knowledge/${content.slug}`);
  revalidatePath("/tags");
  revalidatePath("/tags/[slug]", "page");
  revalidatePath("/series");
  revalidatePath("/series/[slug]", "page");
  revalidatePath("/collections");
  revalidatePath("/collections/[slug]", "page");
  revalidatePath("/rss.xml");
  revalidatePath("/sitemap.xml");
  redirect(`/admin/content/${parsed.data.contentId}/revisions?restored=1` as Route);
}
