import { notFound, redirect } from "next/navigation";
import { getPublicSections } from "@/core/site/sections";

export default async function ContactPage() {
  const { portfolio } = await getPublicSections();
  if (!portfolio.published || !portfolio.contact.length) notFound();
  redirect("/portfolio#contact");
}
