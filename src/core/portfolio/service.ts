import "server-only";

import { z } from "zod";
import { prisma } from "@/lib/prisma";

export const portfolioProfileSchema = z.object({
  fullName: z.string().max(160).default("Pakorn (Ideorin Studio)"),
  headline: z.string().max(240).default("BI & Data Specialist · Automation Builder · Full-Stack Creator"),
  location: z.string().max(120).default("Thailand"),
  summary: z.string().max(1500).default("เปลี่ยนข้อมูลที่ซับซ้อนให้เข้าใจง่ายด้วย Business Intelligence, SQL, Python และระบบอัตโนมัติ พร้อมสร้างเว็บแอปและสื่อการเรียนรู้ที่ใช้งานได้จริง"),
  resumePdfUrl: z.string().max(2000).default(""),
  contactEmail: z.string().max(160).default(""),
  githubUrl: z.string().max(500).default("https://github.com/Pakorn-Shai"),
  linkedinUrl: z.string().max(500).default(""),
  sectionBackgrounds: z.object({
    hero: z.string().max(2000).default(""),
    experience: z.string().max(2000).default(""),
    skills: z.string().max(2000).default(""),
    projects: z.string().max(2000).default(""),
    education: z.string().max(2000).default(""),
  }).default({ hero: "", experience: "", skills: "", projects: "", education: "" }),
  experiences: z.array(z.object({
    role: z.string().max(160),
    company: z.string().max(160),
    period: z.string().max(80),
    summary: z.string().max(600),
    highlights: z.array(z.string().max(300)).default([]),
  })).default([]),
  education: z.array(z.object({
    degree: z.string().max(200),
    institution: z.string().max(200),
    period: z.string().max(80),
    detail: z.string().max(400).optional(),
  })).default([]),
  skillGroups: z.array(z.object({
    group: z.string().max(120),
    items: z.array(z.string().max(80)),
  })).default([]),
  certificates: z.array(z.object({
    name: z.string().max(200),
    issuer: z.string().max(160),
    year: z.string().max(20),
  })).default([]),
});

export type PortfolioProfile = z.infer<typeof portfolioProfileSchema>;

export const DEFAULT_PORTFOLIO_PROFILE: PortfolioProfile = {
  fullName: "Pakorn · Knowledge & Creation Hub",
  headline: "Data & Business Intelligence · Workflow Automation · Web & Creative Builder",
  location: "Bangkok, Thailand",
  summary: "ออกแบบระบบข้อมูล รายงาน BI, SQL Pipeline, Google Apps Script และเว็บแอปขนาดเล็กที่ช่วยลดงานซ้ำซ้อนและทำให้ความรู้เข้าถึงง่ายขึ้น",
  resumePdfUrl: "",
  contactEmail: "",
  githubUrl: "https://github.com/Pakorn-Shai",
  linkedinUrl: "",
  sectionBackgrounds: {
    hero: "",
    experience: "",
    skills: "",
    projects: "",
    education: "",
  },
  experiences: [
    {
      role: "Business Intelligence & Data Automation",
      company: "Data & Analytics Practice",
      period: "2023 – Present",
      summary: "ออกแบบ Data Model, Dashboard และระบบรายงานอัตโนมัติเพื่อสนับสนุนการตัดสินใจทางธุรกิจ",
      highlights: [
        "สร้างรายงาน Power BI (DAX / Power Query) และฐานข้อมูล SQL Server ที่ลดเวลาจัดทำรายงานประจำสัปดาห์",
        "พัฒนา Google Apps Script และ Python Automation สำหรับจัดการเอกสาร สต็อก และสรุปรายงาน",
      ],
    },
    {
      role: "Independent Creator & Developer",
      company: "Personal & Studio Projects",
      period: "2022 – Present",
      summary: "พัฒนาคลังความรู้ส่วนตัว สื่อการสอนคณิตศาสตร์ และเครื่องมือเว็บเพื่อการเรียนรู้",
      highlights: [
        "สร้าง Knowledge & Creation Hub ด้วย Next.js, TypeScript, Prisma และ PostgreSQL",
        "พัฒนาเว็บแอปฝึกพิมพ์ (Thai Typing Lab) และเครื่องมือสุ่มข้อมูลแบบเน้นความเป็นส่วนตัว",
      ],
    },
  ],
  education: [
    {
      degree: "การศึกษาและการเรียนรู้ต่อเนื่องด้าน Data, Programming & Creative Tech",
      institution: "Self-Directed & Formal Education",
      period: "Ongoing",
      detail: "สามารถแก้ไขประวัติการศึกษาและใบรับรองจริงได้จากหน้า Admin → Portfolio & เรซูเม่",
    },
  ],
  skillGroups: [
    { group: "BI & Data", items: ["SQL Server (T-SQL)", "PostgreSQL", "SQLite / DuckDB", "Power BI (DAX)", "Power Query M", "Excel / Google Sheets"] },
    { group: "Programming & Web", items: ["Python", "TypeScript / JavaScript", "HTML5 / CSS3", "Next.js / React", "Node.js", "REST API"] },
    { group: "Automation & Productivity", items: ["Google Apps Script", "VBA", "ETL / Data Prep", "AI-Assisted Workflows"] },
    { group: "Creative & 3D", items: ["UI/UX Prototyping", "Game Prototyping", "3D & Animation", "Technical Writing"] },
  ],
  certificates: [
    { name: "Data Analysis & SQL Practice", issuer: "Continuous Learning Portfolio", year: "2025" },
  ],
};

const SETTING_KEY = "portfolioProfile";

export async function getPortfolioProfile(): Promise<PortfolioProfile> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: SETTING_KEY } });
    if (!row) return DEFAULT_PORTFOLIO_PROFILE;
    const raw = typeof row.valueJson === "string" ? JSON.parse(row.valueJson) : row.valueJson;
    const parsed = portfolioProfileSchema.safeParse(raw);
    return parsed.success ? parsed.data : DEFAULT_PORTFOLIO_PROFILE;
  } catch {
    return DEFAULT_PORTFOLIO_PROFILE;
  }
}

export async function savePortfolioProfile(profile: PortfolioProfile) {
  const validated = portfolioProfileSchema.parse(profile);
  await prisma.siteSetting.upsert({
    where: { key: SETTING_KEY },
    update: { valueJson: validated },
    create: { key: SETTING_KEY, valueJson: validated },
  });
}

export async function listPublicPortfolioProjects() {
  return prisma.portfolioProject.findMany({
    where: { visibility: "PUBLIC" },
    orderBy: [{ featured: "desc" }, { sortOrder: "asc" }, { createdAt: "desc" }],
  });
}

export async function findPublicPortfolioProject(slug: string) {
  return prisma.portfolioProject.findFirst({
    where: { slug, visibility: { not: "PRIVATE" } },
  });
}
