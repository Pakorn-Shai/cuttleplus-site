import type { Metadata } from "next";
import type { Route } from "next";
import Link from "next/link";
import { CalendarDays, CheckCircle2, ChevronRight, Clock, ExternalLink, LinkIcon, UserRound } from "lucide-react";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { ArticleReader } from "@/components/public/article-reader";
import { SeriesVisitTracker } from "@/components/public/series-progress";
import { contentRepository } from "@/core/content/repository";
import { createSlug } from "@/core/content/slug";
import { getSiteSettings } from "@/core/site/settings";
import { getCanonicalSiteUrl, sanitizeHref } from "@/lib/safe-url";

type Props = { params: Promise<{ slug: string }> };

const RELATION_LABELS: Record<string, string> = {
  related: "เกี่ยวข้อง",
  prerequisite: "พื้นฐานก่อนหน้า",
  follow_up: "ต่อยอด",
  alternative: "ทางเลือกอื่น",
  supersedes: "แทนที่บทความเดิม",
  duplicate: "เนื้อหาคล้ายกัน",
  part_of: "ส่วนหนึ่งของ",
};

export const dynamicParams = true;

export async function generateStaticParams() {
  return (await contentRepository.listPublishedRoutes()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const content = await contentRepository.findPublicBySlug((await params).slug);
  if (!content) return { title: "ไม่พบบทความ" };
  const settings = await getSiteSettings();
  const metaTitle = content.seoTitle || content.title;
  const metaDescription = content.seoDescription || content.excerpt;
  const fallbackOg = `/api/og?title=${encodeURIComponent(metaTitle)}&category=${encodeURIComponent(content.category.name)}`;
  const ogImg = sanitizeHref(content.ogImageUrl || content.coverImage || settings.ogImageUrl, { allowRelative: true }) || fallbackOg;
  return {
    title: metaTitle,
    description: metaDescription,
    alternates: { canonical: `/knowledge/${content.slug}` },
    robots: content.visibility === "unlisted" ? { index: false, follow: false } : undefined,
    openGraph: {
      type: "article",
      url: `/knowledge/${content.slug}`,
      title: metaTitle,
      description: metaDescription,
      publishedTime: content.publishedAt,
      modifiedTime: content.updatedAt,
      siteName: settings.siteName,
      section: content.category.name,
      images: [{ url: ogImg, width: 1200, height: 630, alt: content.coverAlt || content.title }],
      tags: content.tags,
    },
    twitter: {
      card: "summary_large_image",
      title: metaTitle,
      description: metaDescription,
      images: [ogImg],
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const slug = (await params).slug;
  const content = await contentRepository.findPublicBySlug(slug);
  if (!content) {
    const slugRedirect = await contentRepository.findSlugRedirect(slug);
    if (slugRedirect?.statusCode === 308) permanentRedirect(slugRedirect.targetPath as Route);
    if (slugRedirect) redirect(slugRedirect.targetPath as Route);
    notFound();
  }
  const [seriesNavigation, siblingNavigation, settings] = await Promise.all([
    contentRepository.findPublicSeriesNavigation(content.id),
    contentRepository.findSiblingsBySlug(slug),
    getSiteSettings(),
  ]);
  const siteUrl = getCanonicalSiteUrl();
  const articleUrl = `${siteUrl}/knowledge/${content.slug}`;
  const hasRealCategory = content.category.slug !== "uncategorized";
  const wordCount = content.blocks.reduce((acc, block) => {
    if ("text" in block && typeof block.text === "string") return acc + block.text.split(/\s+/).filter(Boolean).length;
    if ("code" in block && typeof block.code === "string") return acc + block.code.split(/\s+/).filter(Boolean).length;
    if ("query" in block && typeof block.query === "string") return acc + block.query.split(/\s+/).filter(Boolean).length;
    if ("rows" in block && Array.isArray(block.rows)) {
      const cells = block.rows.flatMap((row) => (Array.isArray(row) ? row : []));
      return acc + cells.reduce((sum, cell) => sum + String(cell).split(/\s+/).filter(Boolean).length, 0);
    }
    return acc;
  }, 0);
  const faqBlocks = content.blocks.filter((block) => block.type === "faq" && "items" in block && Array.isArray(block.items));
  const hasFaq = faqBlocks.length > 0;
  const fallbackOg = `/api/og?title=${encodeURIComponent(content.seoTitle || content.title)}&category=${encodeURIComponent(content.category.name)}`;
  const rawImageForLd = sanitizeHref(content.ogImageUrl || content.coverImage || settings.ogImageUrl, { allowRelative: true }) || fallbackOg;
  const imageForLd = rawImageForLd.startsWith("/") ? `${siteUrl}${rawImageForLd}` : rawImageForLd;

  const breadcrumbItems: Record<string, unknown>[] = [
    { "@type": "ListItem", position: 1, name: "หน้าแรก", item: `${siteUrl}/` },
    { "@type": "ListItem", position: 2, name: "Knowledge Base", item: `${siteUrl}/knowledge` },
  ];
  if (hasRealCategory) {
    breadcrumbItems.push({ "@type": "ListItem", position: 3, name: content.category.name, item: `${siteUrl}/categories/${content.category.slug}` });
    breadcrumbItems.push({ "@type": "ListItem", position: 4, name: content.title });
  } else {
    breadcrumbItems.push({ "@type": "ListItem", position: 3, name: content.title });
  }

  const structuredData: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": content.type === "Tutorial" ? "TechArticle" : "Article",
      headline: content.seoTitle || content.title,
      description: content.seoDescription || content.excerpt,
      inLanguage: "th",
      articleSection: content.category.name,
      image: imageForLd,
      url: articleUrl,
      datePublished: content.publishedAt,
      dateModified: content.updatedAt,
      wordCount,
      keywords: content.tags.length ? content.tags.join(", ") : undefined,
      author: { "@type": "Person", name: settings.siteName, url: siteUrl },
      publisher: { "@type": "Organization", name: settings.siteName, url: siteUrl },
      mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
    },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: breadcrumbItems },
  ];
  if (hasFaq) {
    structuredData.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqBlocks.flatMap((block) => {
        const items = (block as { items: { question: string; answer: string }[] }).items;
        return items.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: { "@type": "Answer", text: item.answer },
        }));
      }),
    });
  }

  const safeCover = sanitizeHref(content.coverImage, { allowRelative: true });

  return (
    <article className="article-shell">
      {seriesNavigation && <SeriesVisitTracker seriesSlug={seriesNavigation.slug} itemSlug={content.slug} />}
      {content.headings.length > 0 && (
        <aside className="article-toc" aria-label="สารบัญบทความ">
          <h2>สารบัญ</h2>
          {content.headings.map((heading) => (
            <a className={`toc-level-${heading.level}`} href={`#${heading.id}`} key={heading.id}>
              {heading.text}
            </a>
          ))}
        </aside>
      )}
      <div className="article-main">
        <nav className="breadcrumbs" aria-label="เส้นทาง">
          <Link href="/">หน้าแรก</Link>
          <ChevronRight size={12} aria-hidden="true" />
          <Link href="/knowledge">Knowledge Base</Link>
          {hasRealCategory && (
            <>
              <ChevronRight size={12} aria-hidden="true" />
              <Link href={`/categories/${content.category.slug}` as Route}>{content.category.name}</Link>
            </>
          )}
        </nav>
        <header className="article-header">
          <div className="article-header-badges">
            <span className="pill">{content.type}</span>
            {seriesNavigation && (
              <Link className="pill" href={`/series/${seriesNavigation.slug}` as Route}>
                Series: {seriesNavigation.name} · บทที่ {seriesNavigation.position}/{seriesNavigation.total}
              </Link>
            )}
          </div>
          <h1>{content.title}</h1>
          {content.subtitle && <p className="article-subtitle">{content.subtitle}</p>}
          <p className="article-excerpt">{content.excerpt}</p>
          {content.tags.length > 0 && (
            <div className="tag-row">
              {content.tags.map((tag) => {
                const tagSlug = createSlug(tag);
                return tagSlug ? (
                  <Link className="tag" href={`/tags/${tagSlug}` as Route} key={tag}>
                    #{tag}
                  </Link>
                ) : (
                  <span className="tag" key={tag}>{tag}</span>
                );
              })}
            </div>
          )}
          <div className="article-meta">
            <span><UserRound size={13} aria-hidden="true" /> {settings.siteName}</span>
            {content.publishedAt && <span><CalendarDays size={13} aria-hidden="true" /> เผยแพร่ {content.publishedAt}</span>}
            <span><CalendarDays size={13} aria-hidden="true" /> อัปเดต {content.updatedAt}</span>
            <span><Clock size={13} aria-hidden="true" /> อ่าน {content.readingTime} นาที</span>
          </div>
          {safeCover && (
            <figure className="article-cover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={safeCover} alt={content.coverAlt || content.title} />
            </figure>
          )}
        </header>
        <ArticleReader blocks={content.blocks} />
        {content.sources && content.sources.length > 0 && (
          <section className="article-sources">
            <h2>แหล่งอ้างอิง</h2>
            <ul>
              {content.sources.map((source) => {
                const safeSourceUrl = sanitizeHref(source.url, { allowRelative: false });
                return (
                  <li key={source.id}>
                    <span className="source-status">{source.verified ? <CheckCircle2 size={14} aria-hidden="true" /> : <LinkIcon size={14} aria-hidden="true" />}</span>
                    <div>
                      {safeSourceUrl ? (
                        <a href={safeSourceUrl} target="_blank" rel="noopener noreferrer">
                          {source.title || safeSourceUrl} <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      ) : (
                        <span>{source.title || source.url}</span>
                      )}
                      {source.author && <span className="source-meta">{source.author}{source.publisher && ` · ${source.publisher}`}</span>}
                      {source.note && <span className="source-note">{source.note}</span>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        {content.relatedContent && content.relatedContent.length > 0 && (
          <section className="article-related">
            <h2>เนื้อหาที่เกี่ยวข้อง</h2>
            <ul>
              {content.relatedContent.map((related) => (
                <li key={related.id}>
                  <span className="relation-type">{RELATION_LABELS[related.relationType.toLowerCase()] ?? related.relationType}</span>
                  <Link href={`/knowledge/${related.slug}`}>{related.title}</Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {seriesNavigation && (
          <section className="article-series-nav">
            <header>
              <small>Series · บทที่ {seriesNavigation.position}/{seriesNavigation.total}</small>
              <Link href={`/series/${seriesNavigation.slug}` as Route}>{seriesNavigation.name}</Link>
            </header>
            <nav aria-label={`บทก่อนหน้าและถัดไปใน ${seriesNavigation.name}`}>
              {seriesNavigation.previous ? <Link href={`/knowledge/${seriesNavigation.previous.slug}` as Route}><small>← บทก่อนหน้า</small>{seriesNavigation.previous.title}</Link> : <span />}
              {seriesNavigation.next && <Link href={`/knowledge/${seriesNavigation.next.slug}` as Route}><small>บทถัดไป →</small>{seriesNavigation.next.title}</Link>}
            </nav>
          </section>
        )}
        {content.publishedAt && content.updatedAt !== content.publishedAt && (
          <div className="article-revision-notice"><small>อัปเดตล่าสุด {content.updatedAt}</small></div>
        )}
        {!seriesNavigation && (siblingNavigation.previous || siblingNavigation.next) && (
          <nav className="article-sibling-nav" aria-label="บทความก่อนหน้าและถัดไป">
            {siblingNavigation.previous ? <Link href={`/knowledge/${siblingNavigation.previous.slug}` as Route}><small>← บทความก่อนหน้า</small>{siblingNavigation.previous.title}</Link> : <span />}
            {siblingNavigation.next && <Link href={`/knowledge/${siblingNavigation.next.slug}` as Route}><small>บทความถัดไป →</small>{siblingNavigation.next.title}</Link>}
          </nav>
        )}
        <nav className="article-footer-nav" aria-label="นำทางท้ายบทความ">
          <Link href="/knowledge"><small>ย้อนกลับ</small>← คลังความรู้</Link>
          <Link href="/categories"><small>สำรวจต่อ</small>หมวดหมู่ทั้งหมด →</Link>
        </nav>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      </div>
    </article>
  );
}