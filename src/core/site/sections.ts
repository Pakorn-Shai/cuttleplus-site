import "server-only";

import { prisma } from "@/lib/prisma";
import { sectionSchemas } from "./sections-schema";

export async function getPublicSections() {
  const rows = await prisma.siteSetting.findMany({ where: { key: { in: ["section.learning", "section.portfolio", "section.tools"] } } });
  const values = new Map(rows.map((row) => [row.key, row.valueJson]));
  const learning = sectionSchemas.learning.safeParse(values.get("section.learning"));
  const portfolio = sectionSchemas.portfolio.safeParse(values.get("section.portfolio"));
  const tools = sectionSchemas.tools.safeParse(values.get("section.tools"));
  return {
    learning: learning.success ? learning.data : sectionSchemas.learning.parse({}),
    portfolio: portfolio.success ? portfolio.data : sectionSchemas.portfolio.parse({}),
    tools: tools.success ? tools.data : sectionSchemas.tools.parse({}),
  };
}

export function publicNavigation(sections: Awaited<ReturnType<typeof getPublicSections>>) {
  return [
    { label: "Knowledge Base", url: "/knowledge", visible: true },
    { label: "Learning Hub", url: "/learning", visible: sections.learning.published },
    { label: "Web Tools", url: "/tools", visible: sections.tools.published },
    { label: "Portfolio", url: "/portfolio", visible: sections.portfolio.published },
  ] as const;
}
