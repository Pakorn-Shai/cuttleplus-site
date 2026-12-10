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

export function publicNavigation() {
  return [
    { label: "Knowledge", url: "/knowledge", visible: true },
    { label: "Learning", url: "/learning", visible: true },
    { label: "Tools", url: "/tools", visible: true },
    { label: "Portfolio", url: "/portfolio", visible: true },
  ] as const;
}
