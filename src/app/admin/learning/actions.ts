"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { buildContentArtifacts, createStoredDocument } from "@/core/content/document";
import { createSlug } from "@/core/content/slug";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { optionalSafeUrlSchema } from "@/lib/safe-url";
import type { ContentBlock } from "@/core/content/types";

const subjectSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(1).max(120),
  slug: z.string().trim().max(140).optional(),
  description: z.string().trim().max(600).optional(),
  track: z.enum(["PRIMARY", "LOWER_SECONDARY", "UPPER_SECONDARY", "WORK_SKILLS"]),
  gradeLevel: z.string().trim().max(60).optional(),
  icon: z.string().trim().max(60).optional(),
  coverUrl: optionalSafeUrlSchema,
  color: z.string().regex(/^#[0-9a-f]{6}$/i).default("#F28C38"),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  visibility: z.enum(["PRIVATE", "UNLISTED", "PUBLIC"]).default("PUBLIC"),
});

const lessonSchema = z.object({
  id: z.string().optional(),
  subjectId: z.string().cuid(),
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().max(200).optional(),
  chapter: z.string().trim().max(140).optional(),
  gradeLevel: z.string().trim().max(60).optional(),
  position: z.coerce.number().int().min(1).max(9999).default(1),
  summary: z.string().trim().max(500).optional(),
  youtubeUrl: optionalSafeUrlSchema,
  bodyText: z.string().max(100_000).default(""),
  relatedSlugs: z.string().max(1000).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("PUBLISHED"),
  visibility: z.enum(["PRIVATE", "UNLISTED", "PUBLIC"]).default("PUBLIC"),
});

function isPrismaUniqueError(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function parseSimpleLessonBlocks(text: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  const chunks = text.split(/\r?\n\s*\r?\n/u).map((c) => c.trim()).filter(Boolean);
  chunks.forEach((chunk, idx) => {
    if (chunk.startsWith("## ")) {
      blocks.push({ id: `l-h2-${idx}`, type: "heading", level: 2, text: chunk.slice(3).trim() });
    } else if (chunk.startsWith("### ")) {
      blocks.push({ id: `l-h3-${idx}`, type: "heading", level: 3, text: chunk.slice(4).trim() });
    } else if (chunk.startsWith("$$") && chunk.endsWith("$$")) {
      blocks.push({ id: `l-math-${idx}`, type: "math-formula", expression: chunk.slice(2, -2).trim() });
    } else if (chunk.startsWith("- ")) {
      const items = chunk.split(/\r?\n/u).map((l) => l.replace(/^-\s*/, "").trim()).filter(Boolean);
      blocks.push({ id: `l-list-${idx}`, type: "list", items });
    } else {
      blocks.push({ id: `l-p-${idx}`, type: "paragraph", text: chunk });
    }
  });
  return blocks;
}

export async function saveLearningSubjectAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = subjectSchema.safeParse({
    id: String(formData.get("id") ?? "").trim() || undefined,
    name: String(formData.get("name") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    description: String(formData.get("description") ?? ""),
    track: String(formData.get("track") ?? "LOWER_SECONDARY"),
    gradeLevel: String(formData.get("gradeLevel") ?? ""),
    icon: String(formData.get("icon") ?? ""),
    coverUrl: String(formData.get("coverUrl") ?? ""),
    color: String(formData.get("color") ?? "#F28C38") || "#F28C38",
    sortOrder: formData.get("sortOrder") ?? 0,
    visibility: String(formData.get("visibility") ?? "PUBLIC"),
  });
  if (!parsed.success) redirect("/admin/learning?result=invalid" as Route);

  const slug = createSlug(parsed.data.slug || parsed.data.name);
  if (!slug) redirect("/admin/learning?result=invalid" as Route);

  const existing = parsed.data.id
    ? await prisma.learningSubject.findUnique({ where: { id: parsed.data.id }, select: { slug: true } })
    : null;

  let subject;
  try {
    subject = await prisma.learningSubject.upsert({
      where: { id: parsed.data.id ?? "__new__" },
      update: {
        name: parsed.data.name,
        slug,
        description: parsed.data.description || null,
        track: parsed.data.track,
        gradeLevel: parsed.data.gradeLevel || null,
        icon: parsed.data.icon || null,
        coverUrl: parsed.data.coverUrl || null,
        color: parsed.data.color,
        sortOrder: parsed.data.sortOrder,
        visibility: parsed.data.visibility,
      },
      create: {
        name: parsed.data.name,
        slug,
        description: parsed.data.description || null,
        track: parsed.data.track,
        gradeLevel: parsed.data.gradeLevel || null,
        icon: parsed.data.icon || null,
        coverUrl: parsed.data.coverUrl || null,
        color: parsed.data.color,
        sortOrder: parsed.data.sortOrder,
        visibility: parsed.data.visibility,
      },
    });
  } catch (error) {
    if (isPrismaUniqueError(error)) redirect("/admin/learning?result=duplicate" as Route);
    throw error;
  }

  await prisma.auditLog.create({
    data: {
      userId: owner.id,
      action: parsed.data.id ? "LEARNING_SUBJECT_UPDATED" : "LEARNING_SUBJECT_CREATED",
      entityType: "LearningSubject",
      entityId: subject.id,
    },
  });

  revalidatePath("/learning");
  revalidatePath(`/learning/${slug}`);
  if (existing?.slug && existing.slug !== slug) {
    revalidatePath(`/learning/${existing.slug}`);
  }
  revalidatePath("/admin/learning");
  revalidatePath("/sitemap.xml");
  redirect("/admin/learning?result=subject_saved" as Route);
}

export async function deleteLearningSubjectAction(formData: FormData) {
  const owner = await requireOwner();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/learning?result=invalid" as Route);
  const existing = await prisma.learningSubject.findUnique({ where: { id }, select: { slug: true } });
  await prisma.learningSubject.delete({ where: { id } }).catch(() => {});
  await prisma.auditLog.create({
    data: { userId: owner.id, action: "LEARNING_SUBJECT_DELETED", entityType: "LearningSubject", entityId: id },
  });
  revalidatePath("/learning");
  if (existing?.slug) revalidatePath(`/learning/${existing.slug}`);
  revalidatePath("/admin/learning");
  revalidatePath("/sitemap.xml");
  redirect("/admin/learning?result=deleted" as Route);
}

export async function saveLearningLessonAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = lessonSchema.safeParse({
    id: String(formData.get("id") ?? "").trim() || undefined,
    subjectId: String(formData.get("subjectId") ?? ""),
    title: String(formData.get("title") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    chapter: String(formData.get("chapter") ?? ""),
    gradeLevel: String(formData.get("gradeLevel") ?? ""),
    position: formData.get("position") ?? 1,
    summary: String(formData.get("summary") ?? ""),
    youtubeUrl: String(formData.get("youtubeUrl") ?? ""),
    bodyText: String(formData.get("bodyText") ?? ""),
    relatedSlugs: String(formData.get("relatedSlugs") ?? ""),
    status: String(formData.get("status") ?? "PUBLISHED"),
    visibility: String(formData.get("visibility") ?? "PUBLIC"),
  });
  if (!parsed.success) redirect("/admin/learning?result=invalid" as Route);

  const slug = createSlug(parsed.data.slug || parsed.data.title);
  if (!slug) redirect("/admin/learning?result=invalid" as Route);

  const [existingLesson, subject] = await Promise.all([
    parsed.data.id
      ? prisma.learningLesson.findUnique({
          where: { id: parsed.data.id },
          select: { slug: true, publishedAt: true, subject: { select: { slug: true } } },
        })
      : null,
    prisma.learningSubject.findUnique({ where: { id: parsed.data.subjectId }, select: { slug: true } }),
  ]);

  const blocks = parseSimpleLessonBlocks(parsed.data.bodyText);
  const artifacts = buildContentArtifacts(blocks);
  const document = createStoredDocument(artifacts.blocks) as unknown as Prisma.InputJsonValue;
  const relatedContentSlugs = (parsed.data.relatedSlugs ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const publishedAt =
    parsed.data.status === "PUBLISHED" ? (existingLesson?.publishedAt ?? new Date()) : null;

  let lesson;
  try {
    lesson = await prisma.learningLesson.upsert({
      where: { id: parsed.data.id ?? "__new__" },
      update: {
        subjectId: parsed.data.subjectId,
        title: parsed.data.title,
        slug,
        chapter: parsed.data.chapter || null,
        gradeLevel: parsed.data.gradeLevel || null,
        position: parsed.data.position,
        summary: parsed.data.summary || null,
        youtubeUrl: parsed.data.youtubeUrl || null,
        contentJson: document,
        contentHtml: artifacts.html,
        plainText: artifacts.plainText,
        relatedContentSlugs,
        status: parsed.data.status,
        visibility: parsed.data.visibility,
        publishedAt,
      },
      create: {
        subjectId: parsed.data.subjectId,
        title: parsed.data.title,
        slug,
        chapter: parsed.data.chapter || null,
        gradeLevel: parsed.data.gradeLevel || null,
        position: parsed.data.position,
        summary: parsed.data.summary || null,
        youtubeUrl: parsed.data.youtubeUrl || null,
        contentJson: document,
        contentHtml: artifacts.html,
        plainText: artifacts.plainText,
        relatedContentSlugs,
        status: parsed.data.status,
        visibility: parsed.data.visibility,
        publishedAt,
      },
    });
  } catch (error) {
    if (isPrismaUniqueError(error)) redirect("/admin/learning?result=duplicate" as Route);
    throw error;
  }

  await prisma.auditLog.create({
    data: {
      userId: owner.id,
      action: parsed.data.id ? "LEARNING_LESSON_UPDATED" : "LEARNING_LESSON_CREATED",
      entityType: "LearningLesson",
      entityId: lesson.id,
    },
  });

  revalidatePath("/learning");
  if (subject?.slug) {
    revalidatePath(`/learning/${subject.slug}`);
    revalidatePath(`/learning/${subject.slug}/${slug}`);
  }
  if (existingLesson?.subject?.slug) {
    revalidatePath(`/learning/${existingLesson.subject.slug}`);
    revalidatePath(`/learning/${existingLesson.subject.slug}/${existingLesson.slug}`);
  }
  revalidatePath("/admin/learning");
  revalidatePath("/sitemap.xml");
  redirect("/admin/learning?result=lesson_saved" as Route);
}

export async function deleteLearningLessonAction(formData: FormData) {
  const owner = await requireOwner();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/learning?result=invalid" as Route);
  const existing = await prisma.learningLesson.findUnique({
    where: { id },
    select: { slug: true, subject: { select: { slug: true } } },
  });
  await prisma.learningLesson.delete({ where: { id } }).catch(() => {});
  await prisma.auditLog.create({
    data: { userId: owner.id, action: "LEARNING_LESSON_DELETED", entityType: "LearningLesson", entityId: id },
  });
  revalidatePath("/learning");
  if (existing?.subject?.slug) {
    revalidatePath(`/learning/${existing.subject.slug}`);
    revalidatePath(`/learning/${existing.subject.slug}/${existing.slug}`);
  }
  revalidatePath("/admin/learning");
  revalidatePath("/sitemap.xml");
  redirect("/admin/learning?result=deleted" as Route);
}
