"use client";

import Link from "next/link";
import type { Route } from "next";
import { ChevronLeft, ChevronRight, Grid2X2, List } from "lucide-react";
import type { ChangeEvent } from "react";
import { useSyncExternalStore } from "react";
import { LibraryView, type DensityMode, type ViewMode } from "./library-view";
import type { KnowledgeContent, SeriesSummary } from "@/core/content/types";

const STORAGE_EVENT = "kh-library-pref-change";

function subscribePref(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(STORAGE_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(STORAGE_EVENT, cb);
  };
}

function readStored<T extends string>(key: string, valid: readonly T[], fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const stored = window.localStorage.getItem(key) as T | null;
    return stored && valid.includes(stored) ? stored : fallback;
  } catch {
    return fallback;
  }
}

function writeStored(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Ignore storage quota/private-mode errors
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
  typeFilter,
  categoryFilter,
  seriesFilter,
  tagFilter,
  sortParam,
  categories,
  seriesList,
  tags,
  activeFilters,
  clearUrl,
}: KnowledgePageContentProps) {
  const view = useSyncExternalStore<ViewMode>(
    subscribePref,
    () => readStored("kh-library-view", ["card", "list"] as const, "card"),
    () => "card",
  );
  const density = useSyncExternalStore<DensityMode>(
    subscribePref,
    () => readStored("kh-library-density", ["compact", "standard", "comfortable"] as const, "standard"),
    () => "standard",
  );

  function handleChange(e: ChangeEvent<HTMLSelectElement>) {
    e.target.form?.requestSubmit();
  }

  function updateView(next: ViewMode) {
    writeStored("kh-library-view", next);
  }

  function updateDensity(next: DensityMode) {
    writeStored("kh-library-density", next);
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

  const hasAnyFilter = Boolean(categoryFilter || seriesFilter || typeFilter || tagFilter || q || sortParam !== "published");

  return (
    <div className="container">
      <header className="page-hero">
        <p className="eyebrow">Knowledge Base</p>
        <h1>คลังความรู้และบทความเทคนิค</h1>
        <p>รวมบันทึกจาก Notion ตัวอย่างโค้ด Python / HTML-JS-CSS / SQL พร้อมผลลัพธ์จริง เลือกกรองตามหมวดหมู่และ Series ได้ทันที</p>
        <form className="search-page-form" method="get">
          <input key={`q-${q}`} name="q" defaultValue={q} placeholder="ค้นหาชื่อบทความ โค้ด SQL, Python, HTML..." aria-label="ค้นหาบทความ" />
          {categoryFilter && <input type="hidden" name="category" value={categoryFilter} />}
          {seriesFilter && <input type="hidden" name="series" value={seriesFilter} />}
          {typeFilter && <input type="hidden" name="type" value={typeFilter} />}
          {tagFilter && <input type="hidden" name="tag" value={tagFilter} />}
          <button className="primary-button" type="submit">ค้นหา</button>
        </form>
      </header>

      <div className="search-filters">
        <form method="get" style={{ display: "contents" }}>
          {q && <input type="hidden" name="q" value={q} />}
          {typeFilter && <input type="hidden" name="type" value={typeFilter} />}
          <select key={`cat-${categoryFilter}`} name="category" defaultValue={categoryFilter} onChange={handleChange} aria-label="กรองตามหมวดหมู่">
            <option value="">ทุกหมวดหมู่ (Category)</option>
            {categories.map((cat) => (
              <option value={cat.slug} key={cat.slug}>{cat.name}</option>
            ))}
          </select>
          <select key={`ser-${seriesFilter}`} name="series" defaultValue={seriesFilter} onChange={handleChange} aria-label="กรองตาม Series">
            <option value="">ทุก Series</option>
            {seriesList.map((ser) => (
              <option value={ser.slug} key={ser.slug}>
                {ser.name}{ser.categoryName ? ` (${ser.categoryName})` : ""} · {ser.contentCount} บท
              </option>
            ))}
          </select>
          {tags.length > 0 && (
            <select key={`tag-${tagFilter}`} name="tag" defaultValue={tagFilter} onChange={handleChange} aria-label="กรองตามแท็ก">
              <option value="">ทุกแท็ก</option>
              {tags.slice(0, 40).map((t) => (
                <option value={t.slug} key={t.slug}>#{t.name} ({t.contentCount})</option>
              ))}
            </select>
          )}
          <select key={`sort-${sortParam}`} name="sort" defaultValue={sortParam} onChange={handleChange} aria-label="เรียงลำดับ">
            <option value="published">ใหม่สุด → เก่าสุด (วันเผยแพร่)</option>
            <option value="updated">อัปเดตล่าสุด</option>
            <option value="title_asc">หัวข้อ: น้อย → มาก (ก–ฮ / A–Z)</option>
            <option value="title_desc">หัวข้อ: มาก → น้อย (ฮ–ก / Z–A)</option>
            <option value="relevance">ความเกี่ยวข้อง</option>
          </select>
          {hasAnyFilter && (
            <Link href={clearUrl as Route} className="text-link">ล้างตัวกรอง</Link>
          )}
        </form>
        <div className="view-toggle" aria-label="รูปแบบการแสดงผล">
          <button type="button" className={view === "card" ? "active" : ""} onClick={() => updateView("card")} aria-label="มุมมองการ์ด" aria-pressed={view === "card"}><Grid2X2 size={16} aria-hidden="true" /></button>
          <button type="button" className={view === "list" ? "active" : ""} onClick={() => updateView("list")} aria-label="มุมมองรายการ" aria-pressed={view === "list"}><List size={17} aria-hidden="true" /></button>
        </div>
        <div className="density-toggle" aria-label="ความหนาแน่น">
          <button type="button" className={density === "compact" ? "active" : ""} onClick={() => updateDensity("compact")} aria-label="กะทัดรัด" aria-pressed={density === "compact"} title="Compact">S</button>
          <button type="button" className={density === "standard" ? "active" : ""} onClick={() => updateDensity("standard")} aria-label="ปกติ" aria-pressed={density === "standard"} title="Standard">M</button>
          <button type="button" className={density === "comfortable" ? "active" : ""} onClick={() => updateDensity("comfortable")} aria-label="สบายตา" aria-pressed={density === "comfortable"} title="Comfortable">L</button>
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
            <Link href={prevPageUrl as Route} className="secondary-button"><ChevronLeft size={16} aria-hidden="true" /> หน้าก่อนหน้า</Link>
          ) : (
            <span className="secondary-button" aria-disabled="true" style={{ opacity: 0.45 }}><ChevronLeft size={16} aria-hidden="true" /> หน้าก่อนหน้า</span>
          )}
          <span className="pagination-status">หน้า {currentPage} จาก {totalPages} ({totalCount} บทความ)</span>
          {nextPageUrl ? (
            <Link href={nextPageUrl as Route} className="secondary-button">หน้าถัดไป <ChevronRight size={16} aria-hidden="true" /></Link>
          ) : (
            <span className="secondary-button" aria-disabled="true" style={{ opacity: 0.45 }}>หน้าถัดไป <ChevronRight size={16} aria-hidden="true" /></span>
          )}
        </nav>
      )}
    </div>
  );
}