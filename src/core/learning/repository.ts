import "server-only";

import type { LearningTrack } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { buildContentArtifacts, parseStoredDocument } from "@/core/content/document";
import type { ContentBlock } from "@/core/content/types";

export const LEARNING_TRACKS: {
  id: LearningTrack;
  label: string;
  shortLabel: string;
  description: string;
  grades: string[];
}[] = [
  {
    id: "PRIMARY",
    label: "ประถมศึกษา (ป.1–ป.6)",
    shortLabel: "ประถม ป.1–ป.6",
    description: "ปูพื้นฐานการคิด คำนวณ และความเข้าใจทีละขั้นด้วยวิดีโอและภาพประกอบ",
    grades: ["ป.1", "ป.2", "ป.3", "ป.4", "ป.5", "ป.6"],
  },
  {
    id: "LOWER_SECONDARY",
    label: "มัธยมศึกษาตอนต้น (ม.1–ม.3)",
    shortLabel: "ม.ต้น ม.1–ม.3",
    description: "คณิตศาสตร์และวิชาหลัก ม.1–ม.3 พร้อมตัวอย่างโจทย์และแบบฝึกหัด",
    grades: ["ม.1", "ม.2", "ม.3"],
  },
  {
    id: "UPPER_SECONDARY",
    label: "มัธยมศึกษาตอนปลาย (ม.4–ม.6)",
    shortLabel: "ม.ปลาย ม.4–ม.6",
    description: "เนื้อหาเชิงลึก เตรียมความพร้อมสอบและต่อยอดระดับมหาวิทยาลัย",
    grades: ["ม.4", "ม.5", "ม.6"],
  },
  {
    id: "WORK_SKILLS",
    label: "ทักษะการทำงานและเทคโนโลยี (Work & Tech Skills)",
    shortLabel: "ทักษะการทำงาน",
    description: "คอร์สปฏิบัติใช้งานจริงนอกชั้นเรียน เช่น Excel, Google Sheets, Power BI, SQL และ Automation",
    grades: ["พื้นฐาน", "ระดับกลาง", "ขั้นสูง"],
  },
];

export function getTrackMeta(track: LearningTrack) {
  return LEARNING_TRACKS.find((t) => t.id === track) ?? LEARNING_TRACKS[1];
}

export interface PublicLearningSubject {
  id: string;
  name: string;
  slug: string;
  description: string;
  track: LearningTrack;
  gradeLevel?: string;
  color: string;
  coverUrl?: string;
  lessonCount: number;
}

export interface PublicLearningLesson {
  id: string;
  subjectSlug: string;
  subjectName: string;
  track: LearningTrack;
  title: string;
  slug: string;
  chapter?: string;
  gradeLevel?: string;
  position: number;
  summary: string;
  youtubeUrl?: string;
  blocks: ContentBlock[];
  relatedContentSlugs: string[];
  publishedAt?: string;
  updatedAt: string;
}

export async function listPublicLearningSubjects(filter?: { track?: LearningTrack; grade?: string }): Promise<PublicLearningSubject[]> {
  const subjects = await prisma.learningSubject.findMany({
    where: {
      visibility: "PUBLIC",
      ...(filter?.track ? { track: filter.track } : {}),
      ...(filter?.grade ? { OR: [{ gradeLevel: filter.grade }, { lessons: { some: { gradeLevel: filter.grade, status: "PUBLISHED", visibility: "PUBLIC" } } }] } : {}),
    },
    include: {
      _count: { select: { lessons: { where: { status: "PUBLISHED", visibility: "PUBLIC" } } } },
    },
    orderBy: [{ track: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });

  return subjects.map((s) => ({
    id: s.id,
    name: s.name,
    slug: s.slug,
    description: s.description ?? "",
    track: s.track,
    gradeLevel: s.gradeLevel ?? undefined,
    color: s.color ?? "#F28C38",
    coverUrl: s.coverUrl ?? undefined,
    lessonCount: s._count.lessons,
  }));
}

export async function findPublicLearningSubject(slug: string) {
  const subject = await prisma.learningSubject.findFirst({
    where: { slug, visibility: { not: "PRIVATE" } },
    include: {
      lessons: {
        where: { status: "PUBLISHED", visibility: { not: "PRIVATE" } },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      },
    },
  });
  if (!subject) return null;

  // In a PUBLIC subject, only list PUBLIC lessons; in an UNLISTED subject, list PUBLIC + UNLISTED
  const visibleLessons = subject.visibility === "PUBLIC"
    ? subject.lessons.filter((l) => l.visibility === "PUBLIC")
    : subject.lessons;

  return {
    id: subject.id,
    name: subject.name,
    slug: subject.slug,
    description: subject.description ?? "",
    track: subject.track,
    gradeLevel: subject.gradeLevel ?? undefined,
    color: subject.color ?? "#F28C38",
    coverUrl: subject.coverUrl ?? undefined,
    visibility: subject.visibility,
    lessons: visibleLessons.map((l) => ({
      id: l.id,
      title: l.title,
      slug: l.slug,
      chapter: l.chapter ?? undefined,
      gradeLevel: l.gradeLevel ?? undefined,
      position: l.position,
      summary: l.summary ?? "",
      youtubeUrl: l.youtubeUrl ?? undefined,
      publishedAt: l.publishedAt?.toISOString().slice(0, 10),
    })),
  };
}

export async function findPublicLearningLesson(subjectSlug: string, lessonSlug: string) {
  const subject = await prisma.learningSubject.findFirst({
    where: { slug: subjectSlug, visibility: { not: "PRIVATE" } },
    include: {
      lessons: {
        where: { status: "PUBLISHED", visibility: { not: "PRIVATE" } },
        orderBy: [{ position: "asc" }, { createdAt: "asc" }],
      },
    },
  });
  if (!subject) return null;

  const lesson = subject.lessons.find((l) => l.slug === lessonSlug);
  if (!lesson) return null;

  const navLessons = subject.visibility === "PUBLIC"
    ? subject.lessons.filter((l) => l.visibility === "PUBLIC")
    : subject.lessons;
  const navIndex = navLessons.findIndex((l) => l.slug === lessonSlug);
  const artifacts = buildContentArtifacts(parseStoredDocument(lesson.contentJson).readerBlocks);
  const previous = navIndex > 0 ? navLessons[navIndex - 1] : undefined;
  const next = navIndex >= 0 && navIndex < navLessons.length - 1 ? navLessons[navIndex + 1] : undefined;

  return {
    lesson: {
      id: lesson.id,
      subjectSlug: subject.slug,
      subjectName: subject.name,
      track: subject.track,
      title: lesson.title,
      slug: lesson.slug,
      chapter: lesson.chapter ?? undefined,
      gradeLevel: lesson.gradeLevel ?? undefined,
      position: lesson.position,
      summary: lesson.summary ?? "",
      youtubeUrl: lesson.youtubeUrl ?? undefined,
      blocks: artifacts.blocks,
      relatedContentSlugs: lesson.relatedContentSlugs,
      publishedAt: lesson.publishedAt?.toISOString().slice(0, 10),
      updatedAt: lesson.updatedAt.toISOString().slice(0, 10),
    } satisfies PublicLearningLesson,
    visibility: subject.visibility === "UNLISTED" || lesson.visibility === "UNLISTED" ? ("UNLISTED" as const) : ("PUBLIC" as const),
    previous: previous ? { title: previous.title, slug: previous.slug } : undefined,
    next: next ? { title: next.title, slug: next.slug } : undefined,
    totalLessons: navLessons.length,
    lessonIndex: navIndex >= 0 ? navIndex + 1 : 1,
  };
}
