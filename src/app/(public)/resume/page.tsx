import type { Route } from "next";
import { notFound, redirect } from "next/navigation";
import { getPublicSections } from "@/core/site/sections";
import { safeContentUrl } from "@/core/content/safe-url";

export default async function ResumePage() {
  const { portfolio } = await getPublicSections();
  const resume = portfolio.resumeUrl && safeContentUrl(portfolio.resumeUrl);
  if (!portfolio.published || !resume || resume === "/resume") notFound();
  redirect(resume as Route);
}
