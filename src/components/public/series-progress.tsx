"use client";

import { useEffect, useSyncExternalStore } from "react";

interface SeriesProgressProps {
  seriesSlug: string;
  totalItems: number;
  itemSlugs: string[];
}

const SERIES_EVENT = "kh-series-progress-change";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(SERIES_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(SERIES_EVENT, cb);
  };
}

function readVisitedRaw(seriesSlug: string): string {
  if (typeof window === "undefined") return "[]";
  try {
    return window.localStorage.getItem(`kh-series-${seriesSlug}`) || "[]";
  } catch {
    return "[]";
  }
}

/**
 * Tracks which articles in a series have been visited.
 * Uses useSyncExternalStore so SSR and client hydration always match.
 */
export function SeriesProgress({ seriesSlug, totalItems, itemSlugs }: SeriesProgressProps) {
  const raw = useSyncExternalStore(
    subscribe,
    () => readVisitedRaw(seriesSlug),
    () => "[]",
  );

  let visited: Set<string>;
  try {
    const parsed = JSON.parse(raw);
    visited = new Set(Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : []);
  } catch {
    visited = new Set();
  }

  const visitedCount = itemSlugs.filter((slug) => visited.has(slug)).length;
  const percentage = totalItems > 0 ? Math.round((visitedCount / totalItems) * 100) : 0;

  if (totalItems === 0) return null;

  return (
    <div className="series-progress" aria-label={`ความคืบหน้า: ${visitedCount} จาก ${totalItems} บท`}>
      <div className="series-progress-bar">
        <div
          className="series-progress-fill"
          style={{ width: `${percentage}%` }}
          role="progressbar"
          aria-valuenow={percentage}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
      <span className="series-progress-text">
        {visitedCount} / {totalItems} บท ({percentage}%)
      </span>
    </div>
  );
}

/**
 * Mark an article as visited in a series.
 */
export function markSeriesArticleVisited(seriesSlug: string, itemSlug: string) {
  if (typeof window === "undefined") return;
  const key = `kh-series-${seriesSlug}`;
  try {
    const stored = JSON.parse(window.localStorage.getItem(key) || "[]") as string[];
    if (Array.isArray(stored) && !stored.includes(itemSlug)) {
      stored.push(itemSlug);
      window.localStorage.setItem(key, JSON.stringify(stored));
      window.dispatchEvent(new Event(SERIES_EVENT));
    }
  } catch {
    // Silently fail
  }
}

/**
 * Client-side tracker rendered on article pages belonging to a series.
 */
export function SeriesVisitTracker({ seriesSlug, itemSlug }: { seriesSlug: string; itemSlug: string }) {
  useEffect(() => {
    markSeriesArticleVisited(seriesSlug, itemSlug);
  }, [seriesSlug, itemSlug]);
  return null;
}