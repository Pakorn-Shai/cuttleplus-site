import Link from "next/link";
import { ArrowUpRight, BookOpen, Clock } from "lucide-react";
import type { CSSProperties } from "react";
import type { ArticleCardContent } from "@/core/content/types";

export function KnowledgeCard({ content }: { content: ArticleCardContent }) {
  return (
    <Link className="knowledge-card" href={`/knowledge/${content.slug}`}>
      <div className="knowledge-card-cover">
        {content.cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- Covers can be protected media or legacy URLs.
          <img src={content.cover.url} alt={content.cover.alt} width={480} height={220} loading="lazy" />
        ) : <BookOpen size={30} strokeWidth={1.4} aria-hidden="true" />}
      </div>
      <div className="card-top">
        <span className="category-label" style={{ "--category": content.category.color } as CSSProperties}><span className="category-dot" />{content.category.name}</span>
        <ArrowUpRight size={16} className="muted" aria-hidden="true" />
      </div>
      <h3>{content.title}</h3>
      <p>{content.excerpt}</p>
      {content.series && <p className="card-series">{content.series.name}</p>}
      <div className="card-meta">
        <span>{content.publishedAt && <time dateTime={content.publishedAt}>{content.publishedAt}</time>}</span>
        <span><Clock size={12} aria-hidden="true" /> {content.readingTime} นาที</span>
      </div>
    </Link>
  );
}
