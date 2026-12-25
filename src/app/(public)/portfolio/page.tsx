import type { Metadata } from "next";
import { PortfolioScrollytelling } from "@/components/public/portfolio-scrollytelling";
import { getPortfolioProfile, listPublicPortfolioProjects } from "@/core/portfolio/service";

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getPortfolioProfile();
  return {
    title: `Portfolio — ${profile.fullName}`,
    description: profile.summary,
    alternates: { canonical: "/portfolio" },
  };
}

export default async function PortfolioPage() {
  const [profile, projects] = await Promise.all([
    getPortfolioProfile(),
    listPublicPortfolioProjects(),
  ]);

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const personLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: {
      "@type": "Person",
      name: profile.fullName,
      description: profile.summary,
      url: siteUrl ? `${siteUrl}/portfolio` : undefined,
      sameAs: [profile.githubUrl, profile.linkedinUrl].filter(Boolean),
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd).replace(/</g, "\\u003c") }} />
      <PortfolioScrollytelling profile={profile} projects={projects} />
    </>
  );
}
