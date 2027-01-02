import type { Metadata, Viewport } from "next";
import { Fraunces, JetBrains_Mono, Noto_Sans_Thai, Plus_Jakarta_Sans } from "next/font/google";
import { getSiteSettings } from "@/core/site/settings";
import { getCanonicalSiteUrl, sanitizeHref } from "@/lib/safe-url";
import "./globals.css";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-thai",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F7F5F0" },
    { media: "(prefers-color-scheme: dark)", color: "#141311" },
  ],
};

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const baseUrl = getCanonicalSiteUrl();
  const defaultTitle = settings.defaultMetaTitle.trim() || settings.siteName;
  const defaultDescription = settings.defaultMetaDescription.trim() || settings.siteDescription;
  const customOg = sanitizeHref(settings.ogImageUrl, { allowRelative: true });
  const defaultOgImage = customOg || `/api/og?title=${encodeURIComponent(defaultTitle)}`;
  const customFavicon = sanitizeHref(settings.faviconUrl, { allowRelative: true });

  return {
    metadataBase: new URL(baseUrl),
    title: { default: defaultTitle, template: `%s · ${settings.siteName}` },
    description: defaultDescription,
    alternates: {
      types: {
        "application/rss+xml": `${baseUrl}/rss.xml`,
      },
    },
    ...(customFavicon ? { icons: { icon: customFavicon } } : {}),
    openGraph: {
      type: "website",
      siteName: settings.siteName,
      title: defaultTitle,
      description: defaultDescription,
      locale: settings.defaultLanguage === "en" ? "en_US" : "th_TH",
      images: [{ url: defaultOgImage, width: 1200, height: 630, alt: defaultTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: defaultTitle,
      description: defaultDescription,
      images: [defaultOgImage],
    },
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSiteSettings();
  const lang = /^[a-z]{2}(-[A-Z]{2})?$/.test(settings.defaultLanguage.trim())
    ? settings.defaultLanguage.trim()
    : "th";

  const fontClasses = [
    notoSansThai.variable,
    plusJakarta.variable,
    fraunces.variable,
    jetbrainsMono.variable,
  ].join(" ");

  return (
    <html lang={lang} className={fontClasses} suppressHydrationWarning data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
