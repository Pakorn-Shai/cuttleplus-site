import type { MetadataRoute } from "next";
import { getCanonicalSiteUrl } from "@/lib/safe-url";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getCanonicalSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/og"],
      disallow: ["/admin/", "/login", "/api/"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
