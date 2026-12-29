"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const STORAGE_KEY = "kh-analytics-views-v1";
const COOLDOWN_MS = 60 * 60 * 1000; // 60 minutes per path — prevents rapid back-and-forth inflation
const PRUNE_MS = 24 * 60 * 60 * 1000; // Keep local map tidy by dropping entries older than 24 hours

const memoryTracker = new Map<string, number>();

function normalizePath(path: string): string {
  const clean = path.split("?")[0].split("#")[0].replace(/\/$/, "");
  return clean || "/";
}

function readViewMap(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, number>;
    }
  } catch {
    // Fallback to in-memory map when storage is blocked
  }
  return Object.fromEntries(memoryTracker.entries());
}

function writeViewMap(map: Record<string, number>): void {
  const now = Date.now();
  const pruned: Record<string, number> = {};
  for (const [key, ts] of Object.entries(map)) {
    if (typeof ts === "number" && now - ts < PRUNE_MS) {
      pruned[key] = ts;
      memoryTracker.set(key, ts);
    }
  }
  const serialized = JSON.stringify(pruned);
  try {
    window.localStorage.setItem(STORAGE_KEY, serialized);
  } catch {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // In-memory map already updated above
    }
  }
}

function shouldTrackPath(path: string): boolean {
  const now = Date.now();
  const map = readViewMap();
  const lastTrackedAt = Math.max(map[path] ?? 0, memoryTracker.get(path) ?? 0);
  if (now - lastTrackedAt < COOLDOWN_MS) {
    return false;
  }
  map[path] = now;
  memoryTracker.set(path, now);
  writeViewMap(map);
  return true;
}

function getExternalReferrer(): string | undefined {
  if (!document.referrer) return undefined;
  try {
    const refUrl = new URL(document.referrer);
    const currentHost = window.location.hostname.replace(/^www\./, "").toLowerCase();
    const refHost = refUrl.hostname.replace(/^www\./, "").toLowerCase();
    if (!refHost || refHost === currentHost) return undefined;
    return refUrl.origin;
  } catch {
    return undefined;
  }
}

/**
 * Privacy-friendly page view tracker with 60-minute per-path deduplication.
 * Clicking back-and-forth or refreshing within 60 minutes counts once;
 * returning later in the day (after 60 minutes) counts as a new visit.
 * Does not collect IP, user agent, or any PII.
 */
export function AnalyticsTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const normalizedPath = normalizePath(pathname);

    const sendTrack = () => {
      if (document.visibilityState !== "visible") return;
      if (!shouldTrackPath(normalizedPath)) return;

      fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: normalizedPath,
          referrer: getExternalReferrer(),
        }),
        keepalive: true,
      }).catch(() => {
        // Silently ignore errors
      });
    };

    if (document.visibilityState === "visible") {
      sendTrack();
      return;
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        sendTrack();
        document.removeEventListener("visibilitychange", handleVisibility);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [pathname]);

  return null;
}
