import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock, Layers } from "lucide-react";
import type { CSSProperties } from "react";
import type { KnowledgeContent } from "@/core/content/types";

export function KnowledgeCard({ content }: { content: KnowledgeContent }) {
  const displayDate = content.publishedAt ?? content.updatedAt;
  return (
    <Link className={`knowledge-card reveal-on-scroll${content.coverImage ? " has-cover" : ""}`} href={`/knowledge/${content.slug}`}>
      {content.coverImage && (
        <div className="card-cover">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={content.coverImage} alt={content.coverAlt || content.title} loading="lazy" />
        </div>
      )}
      <div className="card-body">
        <div className="card-top">
          <span className="category-label" style={{ "--category": content.category.color } as CSSProperties}>
            <span className="category-dot" />
            {content.category.name}
          </span>
          <ArrowUpRight size={16} className="muted" />
        </div>
        {content.series && (
          <div className="card-series-badge">
            <Layers size={12} />
            <span>{content.series.name} · #{content.series.position}</span>
          </div>
        )}
        <h3>{content.title}</h3>
        <p>{content.excerpt}</p>
        <div className="card-meta">
          <span><CalendarDays size={12} /> {displayDate}</span>
          <span><Clock size={12} /> {content.readingTime} นาที</span>
        </div>
      </div>
    </Link>
  );
}
