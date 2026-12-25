import { contentRepository } from "@/core/content/repository";
import { getSiteSettings } from "@/core/site/settings";
import { prisma } from "@/lib/prisma";

export const revalidate = 3600;

export async function GET() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://cuttleplus.com").replace(/\/$/, "");
  const [settings, contents, categories, series, subjects] = await Promise.all([
    getSiteSettings(),
    contentRepository.listPublic(),
    contentRepository.listCategories(),
    contentRepository.listPublicSeries(),
    prisma.learningSubject.findMany({
      where: { visibility: "PUBLIC" },
      select: { name: true, slug: true, track: true, gradeLevel: true, description: true },
      orderBy: [{ track: "asc" }, { sortOrder: "asc" }],
    }).catch(() => []),
  ]);

  const lines: string[] = [
    `# ${settings.siteName}`,
    "",
    `> ${settings.siteDescription}`,
    "",
    "## Main Public Sections",
    `- [Knowledge Base](${baseUrl}/knowledge): Technical articles, guides, code & query examples, and personal knowledge notes.`,
    `- [Learning Hub](${baseUrl}/learning): Video-first structured lessons for Thai Primary–Secondary (ป.1–ม.6) and Work & Tech Skills (Excel, Google Sheets, Data).`,
    `- [Web Tools](${baseUrl}/tools): Browser-based utilities including Typing Tools, Privacy-first Excel Randomizer, and Category Quiz Challenge.`,
    `- [Portfolio](${baseUrl}/portfolio): Professional resume, experience, skills, and selected projects.`,
    "",
  ];

  if (categories.length) {
    lines.push("## Knowledge Base Categories");
    for (const c of categories) {
      lines.push(`- [${c.name}](${baseUrl}/categories/${c.slug})`);
    }
    lines.push("");
  }

  if (series.length) {
    lines.push("## Featured Series");
    for (const s of series) {
      lines.push(`- [${s.name}](${baseUrl}/series/${s.slug})${s.description ? `: ${s.description}` : ""}`);
    }
    lines.push("");
  }

  if (subjects.length) {
    lines.push("## Learning Hub Subjects");
    for (const sub of subjects) {
      lines.push(`- [${sub.name}${sub.gradeLevel ? ` (${sub.gradeLevel})` : ""}](${baseUrl}/learning/${sub.slug})${sub.description ? `: ${sub.description}` : ""}`);
    }
    lines.push("");
  }

  if (contents.length) {
    lines.push("## Latest Public Articles");
    for (const item of contents.slice(0, 50)) {
      const date = item.publishedAt ?? item.updatedAt;
      lines.push(`- [${item.title}](${baseUrl}/knowledge/${item.slug}) (${item.category.name}, ${date})${item.excerpt ? `: ${item.excerpt}` : ""}`);
    }
    lines.push("");
  }

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
