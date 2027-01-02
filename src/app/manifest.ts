import type { MetadataRoute } from "next";
import { getSiteSettings } from "@/core/site/settings";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const settings = await getSiteSettings();
  return {
    name: settings.siteName,
    short_name: settings.siteName,
    description: settings.siteDescription,
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5F0",
    theme_color: "#C45508",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
