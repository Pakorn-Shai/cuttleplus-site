import { AnalyticsTracker } from "@/components/public/analytics-tracker";
import { PublicThemeRuntime } from "@/components/public/public-theme-runtime";
import { SiteFooter } from "@/components/public/site-footer";
import { SiteHeader } from "@/components/public/site-header";
import { ThemePreviewBar } from "@/components/public/theme-preview-bar";
import { getSiteSettings } from "@/core/site/settings";
import { getPreviewThemeId } from "@/core/themes/preview";
import { getResolvedTheme } from "@/core/themes/service";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [previewThemeId, settings] = await Promise.all([getPreviewThemeId(), getSiteSettings()]);
  const { theme, config, activeThemeId } = await getResolvedTheme(previewThemeId ?? process.env.NEXT_PUBLIC_THEME_ID);
  const Shell = theme.components.Shell;
  const Header = theme.components.Header ?? SiteHeader;
  const Footer = theme.components.Footer ?? SiteFooter;
  let navItems: { label: string; url: string; visible: boolean; type?: string }[] = [];
  try {
    navItems = (JSON.parse(settings.navigationItems) as { label: string; url: string; visible: boolean; type?: string }[]).filter((item) => item.url !== "/search");
  } catch {}
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  const siteStructuredData = [
    { "@context": "https://schema.org", "@type": "WebSite", name: settings.siteName, description: settings.siteDescription, url: siteUrl || undefined, ...(siteUrl ? { potentialAction: { "@type": "SearchAction", target: `${siteUrl}/knowledge?q={search_term_string}`, "query-input": "required name=search_term_string" } } : {}) },
    { "@context": "https://schema.org", "@type": "Person", name: settings.siteName, url: siteUrl || undefined, description: settings.siteDescription },
  ];
  return (
    <Shell themeConfig={config}>
      <a className="skip-link" href="#main-content">ข้ามไปที่เนื้อหาหลัก</a>
      <PublicThemeRuntime initialConfig={config} />
      {previewThemeId && <ThemePreviewBar themeName={config.name} isActiveTheme={previewThemeId === activeThemeId} />}
      <Header siteName={settings.siteName} navigationItems={navItems} />
      <main id="main-content" tabIndex={-1}>{children}</main>
      <Footer siteName={settings.siteName} footerText={settings.footerText} />
      <AnalyticsTracker />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteStructuredData).replace(/</g, "\\u003c") }} />
    </Shell>
  );
}