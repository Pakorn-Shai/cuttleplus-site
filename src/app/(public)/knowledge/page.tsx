import type { Metadata } from "next";
import { KnowledgePageContent } from "@/components/public/knowledge-page-content";
import { contentRepository, type SearchSort } from "@/core/content/repository";

export const metadata: Metadata = {
  title: "Knowledge Base — คลังความรู้",
  description: "บทความ คู่มือ ตัวอย่างโค้ด SQL/Python/Web และบันทึกความรู้ จัดเรียงตามหมวดหมู่และ Series",
  alternates: { canonical: "/knowledge" },
};

const PAGE_SIZE = 12;

export default async function KnowledgePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; type?: string; category?: string; series?: string; tag?: string; sort?: string; page?: string }>;
}) {
  const [query, categories, seriesList, tags] = await Promise.all([
    searchParams,
    contentRepository.listCategories(),
    contentRepository.listPublicSeries(),
    contentRepository.listPublicTags(),
  ]);
  const q = query.q ?? "";
  const typeFilter = query.type ?? "";
  const categoryFilter = query.category ?? "";
  const seriesFilter = query.series ?? "";
  const tagFilter = query.tag ?? "";
  const sortParam: SearchSort =
    query.sort === "updated"
      ? "updated"
      : query.sort === "title_asc"
        ? "title_asc"
        : query.sort === "title_desc"
          ? "title_desc"
          : query.sort === "relevance"
            ? "relevance"
            : q.trim()
              ? "relevance"
              : "published";

  const results = await contentRepository.searchPublic(q, {
    sort: sortParam,
    type: typeFilter || undefined,
    category: categoryFilter || undefined,
    series: seriesFilter || undefined,
    tag: tagFilter || undefined,
  });

  const totalCount = results.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const requestedPage = Number(query.page ?? 1);
  const currentPage = Number.isInteger(requestedPage) && requestedPage >= 1 ? Math.min(requestedPage, totalPages) : 1;
  const pagedResults = results.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  // Filter Series dropdown options when a category is selected (still keep matching series if selected)
  const visibleSeries = categoryFilter
    ? seriesList.filter((s) => !s.categorySlug || s.categorySlug === categoryFilter || s.slug === seriesFilter)
    : seriesList;

  const activeFilters: string[] = [];
  if (q.trim()) activeFilters.push(`คำค้น: "${q.trim()}"`);
  if (categoryFilter) {
    const cat = categories.find((c) => c.slug === categoryFilter);
    activeFilters.push(`หมวดหมู่: ${cat?.name ?? categoryFilter}`);
  }
  if (seriesFilter) {
    const ser = seriesList.find((s) => s.slug === seriesFilter);
    activeFilters.push(`Series: ${ser?.name ?? seriesFilter}`);
  }
  if (typeFilter) activeFilters.push(`ประเภท: ${typeFilter}`);
  if (tagFilter) {
    const matchedTag = tags.find((t) => t.slug === tagFilter || t.name === tagFilter);
    activeFilters.push(`แท็ก: #${matchedTag?.name ?? tagFilter}`);
  }
  if (sortParam === "updated") activeFilters.push("เรียงตาม: อัปเดตล่าสุด");
  if (sortParam === "title_asc") activeFilters.push("เรียงตาม: หัวข้อ (น้อย → มาก)");
  if (sortParam === "title_desc") activeFilters.push("เรียงตาม: หัวข้อ (มาก → น้อย)");

  function searchUrl(overrides: Record<string, string>) {
    const params = new URLSearchParams();
    if (q && !("q" in overrides)) params.set("q", q);
    if (categoryFilter && !("category" in overrides)) params.set("category", categoryFilter);
    if (seriesFilter && !("series" in overrides)) params.set("series", seriesFilter);
    if (typeFilter && !("type" in overrides)) params.set("type", typeFilter);
    if (tagFilter && !("tag" in overrides)) params.set("tag", tagFilter);
    if (sortParam !== "published" && !("sort" in overrides)) params.set("sort", sortParam);
    for (const [k, v] of Object.entries(overrides)) {
      if (v) params.set(k, v);
    }
    const qs = params.toString();
    return `/knowledge${qs ? `?${qs}` : ""}`;
  }

  return (
    <KnowledgePageContent
      initialResults={pagedResults}
      totalCount={totalCount}
      currentPage={currentPage}
      totalPages={totalPages}
      prevPageUrl={currentPage > 1 ? searchUrl({ page: String(currentPage - 1) }) : undefined}
      nextPageUrl={currentPage < totalPages ? searchUrl({ page: String(currentPage + 1) }) : undefined}
      q={q}
      typeFilter={typeFilter}
      categoryFilter={categoryFilter}
      seriesFilter={seriesFilter}
      tagFilter={tagFilter}
      sortParam={sortParam}
      categories={categories}
      seriesList={visibleSeries}
      tags={tags}
      activeFilters={activeFilters}
      clearUrl="/knowledge"
    />
  );
}