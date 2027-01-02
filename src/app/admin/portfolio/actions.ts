"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Route } from "next";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { createSlug } from "@/core/content/slug";
import { getPortfolioProfile, portfolioProfileSchema, savePortfolioProfile } from "@/core/portfolio/service";
import { requireOwner } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { optionalSafeUrlSchema } from "@/lib/safe-url";

const projectSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1).max(180),
  slug: z.string().trim().max(180).optional(),
  category: z.string().trim().min(1).max(100),
  summary: z.string().trim().min(1).max(600),
  problem: z.string().trim().max(2000).optional(),
  role: z.string().trim().max(140).optional(),
  features: z.string().max(4000).optional(),
  technologies: z.string().max(1000).optional(),
  coverUrl: optionalSafeUrlSchema,
  videoUrl: optionalSafeUrlSchema,
  demoUrl: optionalSafeUrlSchema,
  repoUrl: optionalSafeUrlSchema,
  status: z.enum(["COMPLETED", "IN_PROGRESS", "PROTOTYPE", "ARCHIVED"]).default("COMPLETED"),
  featured: z.boolean().default(false),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  visibility: z.enum(["PRIVATE", "UNLISTED", "PUBLIC"]).default("PUBLIC"),
});

export async function savePortfolioProfileAction(formData: FormData) {
  const owner = await requireOwner();
  const current = await getPortfolioProfile();

  let experiences = current.experiences;
  let education = current.education;
  let skillGroups = current.skillGroups;
  let certificates = current.certificates;

  try {
    const expRaw = String(formData.get("experiencesJson") ?? "").trim();
    if (expRaw) experiences = JSON.parse(expRaw);
    const eduRaw = String(formData.get("educationJson") ?? "").trim();
    if (eduRaw) education = JSON.parse(eduRaw);
    const skillsRaw = String(formData.get("skillGroupsJson") ?? "").trim();
    if (skillsRaw) skillGroups = JSON.parse(skillsRaw);
    const certRaw = String(formData.get("certificatesJson") ?? "").trim();
    if (certRaw) certificates = JSON.parse(certRaw);
  } catch {
    redirect("/admin/portfolio?result=invalid_json" as Route);
  }

  const parsed = portfolioProfileSchema.safeParse({
    fullName: String(formData.get("fullName") ?? ""),
    headline: String(formData.get("headline") ?? ""),
    location: String(formData.get("location") ?? ""),
    summary: String(formData.get("summary") ?? ""),
    resumePdfUrl: String(formData.get("resumePdfUrl") ?? ""),
    contactEmail: String(formData.get("contactEmail") ?? ""),
    githubUrl: String(formData.get("githubUrl") ?? ""),
    linkedinUrl: String(formData.get("linkedinUrl") ?? ""),
    sectionBackgrounds: {
      hero: String(formData.get("bgHero") ?? ""),
      experience: String(formData.get("bgExperience") ?? ""),
      skills: String(formData.get("bgSkills") ?? ""),
      projects: String(formData.get("bgProjects") ?? ""),
      education: String(formData.get("bgEducation") ?? ""),
    },
    experiences,
    education,
    skillGroups,
    certificates,
  });

  if (!parsed.success) redirect("/admin/portfolio?result=invalid" as Route);

  await savePortfolioProfile(parsed.data);
  await prisma.auditLog.create({
    data: { userId: owner.id, action: "PORTFOLIO_PROFILE_UPDATED", entityType: "SiteSetting", entityId: "portfolioProfile" },
  });

  revalidatePath("/portfolio");
  revalidatePath("/resume");
  revalidatePath("/contact");
  revalidatePath("/admin/portfolio");
  redirect("/admin/portfolio?result=profile_saved" as Route);
}

export async function savePortfolioProjectAction(formData: FormData) {
  const owner = await requireOwner();
  const parsed = projectSchema.safeParse({
    id: String(formData.get("id") ?? "").trim() || undefined,
    title: String(formData.get("title") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    category: String(formData.get("category") ?? "Web Application"),
    summary: String(formData.get("summary") ?? ""),
    problem: String(formData.get("problem") ?? ""),
    role: String(formData.get("role") ?? ""),
    features: String(formData.get("features") ?? ""),
    technologies: String(formData.get("technologies") ?? ""),
    coverUrl: String(formData.get("coverUrl") ?? ""),
    videoUrl: String(formData.get("videoUrl") ?? ""),
    demoUrl: String(formData.get("demoUrl") ?? ""),
    repoUrl: String(formData.get("repoUrl") ?? ""),
    status: String(formData.get("status") ?? "COMPLETED"),
    featured: formData.get("featured") === "on",
    sortOrder: formData.get("sortOrder") ?? 0,
    visibility: String(formData.get("visibility") ?? "PUBLIC"),
  });

  if (!parsed.success) redirect("/admin/portfolio?result=invalid" as Route);
  const slug = createSlug(parsed.data.slug || parsed.data.title);
  if (!slug) redirect("/admin/portfolio?result=invalid" as Route);

  const existing = parsed.data.id
    ? await prisma.portfolioProject.findUnique({ where: { id: parsed.data.id }, select: { slug: true } })
    : null;

  const features = (parsed.data.features ?? "").split(/\r?\n/u).map((l) => l.trim()).filter(Boolean);
  const technologies = (parsed.data.technologies ?? "").split(",").map((l) => l.trim()).filter(Boolean);

  let project;
  try {
    project = await prisma.portfolioProject.upsert({
      where: { id: parsed.data.id ?? "__new__" },
      update: {
        title: parsed.data.title,
        slug,
        category: parsed.data.category,
        summary: parsed.data.summary,
        problem: parsed.data.problem || null,
        role: parsed.data.role || null,
        features,
        technologies,
        coverUrl: parsed.data.coverUrl || null,
        videoUrl: parsed.data.videoUrl || null,
        demoUrl: parsed.data.demoUrl || null,
        repoUrl: parsed.data.repoUrl || null,
        status: parsed.data.status,
        featured: parsed.data.featured,
        sortOrder: parsed.data.sortOrder,
        visibility: parsed.data.visibility,
      },
      create: {
        title: parsed.data.title,
        slug,
        category: parsed.data.category,
        summary: parsed.data.summary,
        problem: parsed.data.problem || null,
        role: parsed.data.role || null,
        features,
        technologies,
        coverUrl: parsed.data.coverUrl || null,
        videoUrl: parsed.data.videoUrl || null,
        demoUrl: parsed.data.demoUrl || null,
        repoUrl: parsed.data.repoUrl || null,
        status: parsed.data.status,
        featured: parsed.data.featured,
        sortOrder: parsed.data.sortOrder,
        visibility: parsed.data.visibility,
      },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      redirect("/admin/portfolio?result=duplicate" as Route);
    }
    throw error;
  }

  await prisma.auditLog.create({
    data: {
      userId: owner.id,
      action: parsed.data.id ? "PORTFOLIO_PROJECT_UPDATED" : "PORTFOLIO_PROJECT_CREATED",
      entityType: "PortfolioProject",
      entityId: project.id,
    },
  });

  revalidatePath("/portfolio");
  revalidatePath(`/portfolio/projects/${slug}`);
  if (existing?.slug && existing.slug !== slug) {
    revalidatePath(`/portfolio/projects/${existing.slug}`);
  }
  revalidatePath("/resume");
  revalidatePath("/admin/portfolio");
  revalidatePath("/sitemap.xml");
  redirect("/admin/portfolio?result=project_saved" as Route);
}

export async function deletePortfolioProjectAction(formData: FormData) {
  const owner = await requireOwner();
  const id = String(formData.get("id") ?? "");
  if (!id) redirect("/admin/portfolio?result=invalid" as Route);
  const existing = await prisma.portfolioProject.findUnique({ where: { id }, select: { slug: true } });
  await prisma.portfolioProject.delete({ where: { id } }).catch(() => {});
  await prisma.auditLog.create({
    data: { userId: owner.id, action: "PORTFOLIO_PROJECT_DELETED", entityType: "PortfolioProject", entityId: id },
  });
  revalidatePath("/portfolio");
  if (existing?.slug) revalidatePath(`/portfolio/projects/${existing.slug}`);
  revalidatePath("/resume");
  revalidatePath("/admin/portfolio");
  revalidatePath("/sitemap.xml");
  redirect("/admin/portfolio?result=deleted" as Route);
}
