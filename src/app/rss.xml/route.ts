import { contentRepository } from "@/core/content/repository";
import { getSiteSettings } from "@/core/site/settings";
import { getCanonicalSiteUrl } from "@/lib/safe-url";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const [settings, contents] = await Promise.all([
    getSiteSettings(),
    contentRepository.listPublic(),
  ]);
  const baseUrl = getCanonicalSiteUrl();
  const latest = contents.slice(0, 50);

  const itemsXml = latest
    .map((item) => {
      const link = `${baseUrl}/knowledge/${encodeURIComponent(item.slug)}`;
      const pubDate = new Date(item.publishedAt || item.updatedAt).toUTCString();
      return [
        "    <item>",
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <description>${escapeXml(item.excerpt || item.title)}</description>`,
        `      <category>${escapeXml(item.category.name)}</category>`,
        `      <pubDate>${pubDate}</pubDate>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(settings.siteName)}</title>
    <link>${escapeXml(baseUrl)}</link>
    <description>${escapeXml(settings.siteDescription)}</description>
    <language>${escapeXml(settings.defaultLanguage || "th")}</language>
    <atom:link href="${escapeXml(`${baseUrl}/rss.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
