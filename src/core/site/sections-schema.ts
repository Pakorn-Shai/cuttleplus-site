import { z } from "zod";
import { safeContentUrl } from "@/core/content/safe-url";
import { contentBlockSchema } from "@/core/content/blocks/schema";
import { parseYouTubeUrl } from "@/core/media/youtube";

const slug = z.string().min(1).max(100).regex(/^[\p{L}\p{N}\p{M}]+(?:-[\p{L}\p{N}\p{M}]+)*$/u);
const title = z.string().trim().min(1).max(180);
const url = z.string().max(2000).refine((value) => !!safeContentUrl(value) && !value.startsWith("#"));
const externalUrl = z.url({ protocol: /^https?$/ }).refine((value) => !!safeContentUrl(value));
const link = z.object({ label: title, url });
const image = z.object({ url, alt: title });
const experience = z.object({ role: title, organization: title, period: title, description: z.string().max(2500).optional() });
const lessonBlock = contentBlockSchema.refine((block) => !["executable-code", "automation-script", "formula-example", "embed"].includes(block.type), "Use static lesson blocks");
const lesson = z.object({
  slug, title, summary: z.string().trim().min(1).max(500),
  youtubeUrl: externalUrl.refine((value) => !!parseYouTubeUrl(value), "Use a YouTube video URL"),
  videoCredit: z.string().trim().max(200).optional(),
  blocks: z.array(lessonBlock).min(1).max(200),
  relatedArticles: z.array(slug).max(12).default([]),
  resources: z.array(link).max(10).default([]),
});
const subject = z.object({
  slug, title, description: z.string().trim().min(1).max(800),
  courses: z.array(z.object({
    slug, title, chapters: z.array(z.object({ title, lessons: z.array(lesson).min(1).max(50) })).min(1).max(25),
  })).min(1).max(20),
}).refine((item) => {
  const slugs = item.courses.flatMap((course) => course.chapters.flatMap((chapter) => chapter.lessons.map((entry) => entry.slug)));
  return new Set(slugs).size === slugs.length && new Set(item.courses.map((course) => course.slug)).size === item.courses.length;
}, "Lesson slugs must be unique per subject and course slugs must be unique");

export const learningSectionSchema = z.object({
  published: z.boolean().default(false),
  subjects: z.array(subject).max(20).default([]),
}).refine(({ subjects }) => new Set(subjects.map((item) => item.slug)).size === subjects.length, "Subject slugs must be unique")
  .refine(({ published, subjects }) => !published || subjects.some((item) => item.slug === "mathematics"), "Add a mathematics lesson before publishing Learning");

const project = z.object({
  slug, title, summary: z.string().trim().min(1).max(500),
  description: z.string().min(1).max(6000), contribution: z.string().min(1).max(2500),
  status: z.enum(["completed", "in-progress", "prototype", "archived"]),
  skills: z.array(title).max(20).default([]),
  images: z.array(image).max(20).default([]),
  links: z.array(link).max(12).default([]),
});
export const portfolioSectionSchema = z.object({
  published: z.boolean().default(false),
  name: title.optional(),
  role: title.optional(),
  bio: z.string().max(4000).optional(),
  image: image.optional(),
  experience: z.array(experience).max(40).default([]),
  education: z.array(experience).max(30).default([]),
  skills: z.array(title).max(60).default([]),
  certificates: z.array(link).max(30).default([]),
  projects: z.array(project).max(50).default([]),
  resumeUrl: url.optional(),
  contact: z.array(link).max(15).default([]),
}).refine(({ projects }) => new Set(projects.map((item) => item.slug)).size === projects.length, "Project slugs must be unique")
  .refine(({ published, name, role, bio }) => !published || !!(name && role && bio?.trim()), "Add an approved profile before publishing Portfolio");

export const toolsSectionSchema = z.object({
  published: z.boolean().default(false),
  thaiTypingUrl: externalUrl.optional(),
  cantoneseTypingUrl: externalUrl.optional(),
});

export const sectionSchemas = {
  learning: learningSectionSchema,
  portfolio: portfolioSectionSchema,
  tools: toolsSectionSchema,
};

export type LearningSection = z.infer<typeof learningSectionSchema>;
export type PortfolioSection = z.infer<typeof portfolioSectionSchema>;
export type ToolsSection = z.infer<typeof toolsSectionSchema>;
export const projectStatusLabels = { completed: "เสร็จแล้ว", "in-progress": "กำลังพัฒนา", prototype: "ต้นแบบ", archived: "เก็บถาวร" } as const;

export function findLesson(data: LearningSection, subjectSlug: string, lessonSlug: string) {
  const subject = data.subjects.find((item) => item.slug === subjectSlug);
  if (!subject) return;
  for (const course of subject.courses) {
    for (const chapter of course.chapters) {
      const position = chapter.lessons.findIndex((item) => item.slug === lessonSlug);
      if (position >= 0) return { subject, course, chapter, lesson: chapter.lessons[position], previous: chapter.lessons[position - 1], next: chapter.lessons[position + 1] };
    }
  }
}
