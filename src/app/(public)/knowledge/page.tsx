import type { Metadata, Route } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { KnowledgeCard } from "@/components/public/knowledge-card";
import { contentRepository, listArticleCards } from "@/core/content/repository";

export const metadata: Metadata = {
  title: "คลังความรู้",
  description: "ค้นหาบทความและสำรวจตามหมวดหมู่หรือชุดบทความ",
  alternates: { canonical: "/knowledge" },
};

type Filters = { q?: string | string[]; category?: string | string[]; series?: string | string[]; page?: string | string[] };

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim().slice(0, 160) ?? "";
}

export default async function KnowledgePage({ searchParams }: { searchParams: Promise<Filters> }) {
  const [params, categories, seriesOptions] = await Promise.all([
    searchParams, contentRepository.listCategories(), contentRepository.listPublicSeries(),
  ]);
  const q = first(params.q);
  const category = first(params.category);
  const series = first(params.series);
  const requestedPage = Number(first(params.page));
  const { cards, page, pages, total } = await listArticleCards({
    query: q, category, series, page: Number.isSafeInteger(requestedPage) ? requestedPage : 1,
  });
  const activeCategory = categories.find((item) => item.slug === category)?.name ?? category;
  const activeSeries = seriesOptions.find((item) => item.slug === series)?.name ?? series;

  function pageUrl(nextPage: number): Route {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (category) query.set("category", category);
    if (series) query.set("series", series);
    if (nextPage > 1) query.set("page", String(nextPage));
    return (query.size ? `/knowledge?${query}` : "/knowledge") as Route;
  }

  return <div className="container">
    <header className="page-hero">
      <h1>คลังความรู้</h1>
      <p>ค้นหาบทความ เทคนิค และตัวอย่างที่นำไปใช้ได้</p>
    </header>
    <form className="catalog-filters" action="/knowledge">
      <label><span>ค้นหาบทความ</span><span className="search-box"><Search size={17} aria-hidden="true" /><input name="q" type="search" maxLength={160} defaultValue={q} placeholder="ชื่อบทความหรือคำในเนื้อหา" /></span></label>
      <label><span>หมวดหมู่</span><select className="filter-select" name="category" defaultValue={category}>
        <option value="">ทุกหมวด</option>
        {category && !categories.some((item) => item.slug === category) && <option value={category}>{activeCategory}</option>}
        {categories.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
      </select></label>
      <label><span>ชุดบทความ</span><select className="filter-select" name="series" defaultValue={series}>
        <option value="">ทุกชุด</option>
        {series && !seriesOptions.some((item) => item.slug === series) && <option value={series}>{activeSeries}</option>}
        {seriesOptions.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
      </select></label>
      <button className="primary-button">ค้นหา</button>
    </form>
    <section className="library-content" aria-label="ผลการค้นหา">
      <div className="catalog-results">
        <p className="result-count">{total.toLocaleString("th-TH")} บทความ · เผยแพร่ล่าสุดก่อน</p>
        {(q || category || series) && <Link className="text-link" href="/knowledge">ล้างตัวกรอง</Link>}
      </div>
      {cards.length ? <div className="content-grid">{cards.map((content) => <KnowledgeCard key={content.id} content={content} />)}</div>
        : <p className="empty-state">ไม่พบบทความ ลองเปลี่ยนคำค้นหรือล้างตัวกรอง</p>}
      {pages > 1 && <nav className="catalog-pagination" aria-label="หน้าผลการค้นหา">
        {page > 1 && <Link className="secondary-button" href={pageUrl(page - 1)}>ก่อนหน้า</Link>}
        <span aria-current="page">หน้า {page} จาก {pages}</span>
        {page < pages && <Link className="secondary-button" href={pageUrl(page + 1)}>ถัดไป</Link>}
      </nav>}
    </section>
  </div>;
}
