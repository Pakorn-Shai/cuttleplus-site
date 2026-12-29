"use client";

import Link from "next/link";
import type { Route } from "next";
import { ChevronLeft, ChevronRight, Grid2X2, List } from "lucide-react";
import type { ChangeEvent } from "react";
import { useState } from "react";
import { LibraryView, type DensityMode, type ViewMode } from "./library-view";
import type { KnowledgeContent, SeriesSummary } from "@/core/content/types";

function readStored<T extends string>(key: string, valid: readonly T[], fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const stored = window.localStorage.getItem(key) as T | null;
    return stored && valid.includes(stored) ? stored : fallback;
  } catch {
    return fallback;
  }
}

interface KnowledgePageContentProps {
  initialResults: KnowledgeContent[];
  totalCount: number;
  currentPage: number;
  totalPages: number;
  prevPageUrl?: string;
  nextPageUrl?: string;
  q: string;
  typeFilter: string;
  categoryFilter: string;
  seriesFilter: string;
  tagFilter: string;
  sortParam: string;
  categories: { slug: string; name: string }[];
  seriesList: SeriesSummary[];
  tags: { slug: string; name: string; contentCount: number }[];
  activeFilters: string[];
  clearUrl: string;
}

export function KnowledgePageContent({
  initialResults,
  totalCount,
  currentPage,
  totalPages,
  prevPageUrl,
  nextPageUrl,
  q,
  categoryFilter,
  seriesFilter,
  sortParam,
  categories,
  seriesList,
  activeFilters,
  clearUrl,
}: KnowledgePageContentProps) {
  const [view, setView] = useState<ViewMode>(() => readStored("kh-library-view", ["card", "list"] as const, "card"));
  const [density, setDensity] = useState<DensityMode>(() => readStored("kh-library-density", ["compact", "standard", "comfortable"] as const, "standard"));

  function handleChange(e: ChangeEvent<HTMLSelectElement>) {
    e.target.form?.requestSubmit();
  }

  function updateView(next: ViewMode) {
    setView(next);
    window.localStorage.setItem("kh-library-view", next);
  }

  function updateDensity(next: DensityMode) {
    setDensity(next);
    window.localStorage.setItem("kh-library-density", next);
  }

  const sortLabel =
    sortParam === "updated"
      ? "อัปเดตล่าสุด"
      : sortParam === "title_asc"
        ? "หัวข้อ (น้อย → มาก)"
        : sortParam === "title_desc"
          ? "หัวข้อ (มาก → น้อย)"
          : sortParam === "relevance" && q
            ? "ความเกี่ยวข้อง"
            : "เผยแพร่ล่าสุด (ใหม่ → เก่า)";

  return (
    <div className="container">
      <header className="page-hero">
        <p className="eyebrow">Knowledge Base</p>
        <h1>คลังความรู้และบทความเทคนิค</h1>
        <p>รวมบันทึกจาก Notion ตัวอย่างโค้ด Python / HTML-JS-CSS / SQL พร้อมผลลัพธ์จริง เลือกกรองตามหมวดหมู่และ Series ได้ทันที</p>
        <form className="search-page-form" method="get">
          <input name="q" defaultValue={q} placeholder="ค้นหาชื่อบทความ โค้ด SQL, Python, HTML..." aria-label="ค้นหาบทความ" />
          {categoryFilter && <input type="hidden" name="category" value={categoryFilter} />}
          {seriesFilter && <input type="hidden" name="series" value={seriesFilter} />}
          <input type="hidden" name="sort" value={sortParam} />
          <button className="primary-button" type="submit">ค้นหา</button>
        </form>
      </header>

      <div className="search-filters">
        <form method="get" style={{ display: "contents" }}>
          <input type="hidden" name="q" value={q} />
          <select name="category" defaultValue={categoryFilter} onChange={handleChange} aria-label="กรองตามหมวดหมู่">
            <option value="">ทุกหมวดหมู่ (Category)</option>
            {categories.map((cat) => (
              <option value={cat.slug} key={cat.slug}>{cat.name}</option>
            ))}
          </select>
          <select name="series" defaultValue={seriesFilter} onChange={handleChange} aria-label="กรองตาม Series">
            <option value="">ทุก Series</option>
            {seriesList.map((ser) => (
              <option value={ser.slug} key={ser.slug}>
                {ser.name}{ser.categoryName ? ` (${ser.categoryName})` : ""} · {ser.contentCount} บท
              </option>
            ))}
          </select>
          <select key={sortParam} name="sort" defaultValue={sortParam} onChange={handleChange} aria-label="เรียงลำดับ">
            <option value="published">ใหม่สุด → เก่าสุด (วันเผยแพร่)</option>
            <option value="updated">อัปเดตล่าสุด</option>
            <option value="title_asc">หัวข้อ: น้อย → มาก (ก–ฮ / A–Z)</option>
            <option value="title_desc">หัวข้อ: มาก → น้อย (ฮ–ก / Z–A)</option>
            <option value="relevance">ความเกี่ยวข้อง</option>
          </select>
          {(categoryFilter || seriesFilter || q || sortParam !== "published") && (
            <Link href={clearUrl as Route} className="text-link">ล้างตัวกรอง</Link>
          )}
        </form>
        <div className="view-toggle" aria-label="รูปแบบการแสดงผล">
          <button type="button" className={view === "card" ? "active" : ""} onClick={() => updateView("card")} aria-label="มุมมองการ์ด"><Grid2X2 size={16} /></button>
          <button type="button" className={view === "list" ? "active" : ""} onClick={() => updateView("list")} aria-label="มุมมองรายการ"><List size={17} /></button>
        </div>
        <div className="density-toggle" aria-label="ความหนาแน่น">
          <button type="button" className={density === "compact" ? "active" : ""} onClick={() => updateDensity("compact")} aria-label="กะทัดรัด" title="Compact">S</button>
          <button type="button" className={density === "standard" ? "active" : ""} onClick={() => updateDensity("standard")} aria-label="ปกติ" title="Standard">M</button>
          <button type="button" className={density === "comfortable" ? "active" : ""} onClick={() => updateDensity("comfortable")} aria-label="สบายตา" title="Comfortable">L</button>
        </div>
      </div>

      {activeFilters.length > 0 && (
        <div className="search-active-filters">
          {activeFilters.map((f) => <span className="tag" key={f}>{f}</span>)}
          <Link href={clearUrl as Route} className="text-link" style={{ fontSize: ".75rem" }}>ล้างทั้งหมด</Link>
        </div>
      )}

      <LibraryView
        contents={initialResults}
        preFiltered
        view={view}
        density={density}
        totalCount={totalCount}
        sortLabel={sortLabel}
      />

      {totalPages > 1 && (
        <nav className="pagination-bar" aria-label="แบ่งหน้าบทความ">
          {prevPageUrl ? (
            <Link href={prevPageUrl as Route} className="secondary-button"><ChevronLeft size={16} /> หน้าก่อนหน้า</Link>
          ) : (
            <span className="secondary-button" aria-disabled="true" style={{ opacity: 0.45 }}><ChevronLeft size={16} /> หน้าก่อนหน้า</span>
          )}
          <span className="pagination-status">หน้า {currentPage} จาก {totalPages} ({totalCount} บทความ)</span>
          {nextPageUrl ? (
            <Link href={nextPageUrl as Route} className="secondary-button">หน้าถัดไป <ChevronRight size={16} /></Link>
          ) : (
            <span className="secondary-button" aria-disabled="true" style={{ opacity: 0.45 }}>หน้าถัดไป <ChevronRight size={16} /></span>
          )}
        </nav>
      )}
    </div>
  );
}