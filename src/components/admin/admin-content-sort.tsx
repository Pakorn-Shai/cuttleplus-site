"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";
import type { AdminContentSort } from "@/core/content/sort";

export function AdminSortSelect({ currentSort }: { currentSort: AdminContentSort }) {
  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    event.currentTarget.form?.requestSubmit();
  }

  return (
    <select
      className="filter-select"
      name="sort"
      defaultValue={currentSort}
      onChange={handleChange}
      aria-label="เรียงลำดับเนื้อหา"
    >
      <option value="updated_desc">อัปเดตล่าสุด (ใหม่ → เก่า)</option>
      <option value="updated_asc">อัปเดตล่าสุด (เก่า → ใหม่)</option>
      <option value="views_desc">ยอดวิว (มาก → น้อย)</option>
      <option value="views_asc">ยอดวิว (น้อย → มาก)</option>
      <option value="title_asc">หัวข้อ: น้อย → มาก (ก–ฮ / A–Z)</option>
      <option value="title_desc">หัวข้อ: มาก → น้อย (ฮ–ก / Z–A)</option>
      <option value="scheduled_asc">เวลาตั้งเผยแพร่ (เร็วสุดก่อน)</option>
    </select>
  );
}

interface AdminSortHeaderProps {
  label: string;
  direction?: "ascending" | "descending";
  nextHref: string;
  className?: string;
}

export function AdminSortHeader({ label, direction, nextHref, className }: AdminSortHeaderProps) {
  const router = useRouter();

  return (
    <th scope="col" aria-sort={direction} className={className}>
      <button
        type="button"
        className="admin-sort-btn"
        aria-description="Sortable"
        onClick={() => router.replace(nextHref as Route, { scroll: false })}
      >
        <span>{label}</span>
        <span className="admin-sort-arrows" aria-hidden="true">
          <svg width="11" height="13" viewBox="0 0 11 13" fill="none">
            <path className="sort-arrow-up" d="M5.5 1.5L9.2 5.4H1.8L5.5 1.5Z" fill="currentColor" />
            <path className="sort-arrow-down" d="M5.5 11.5L1.8 7.6H9.2L5.5 11.5Z" fill="currentColor" />
          </svg>
        </span>
      </button>
    </th>
  );
}
