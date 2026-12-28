export const PUBLISH_TIMEZONE = "Asia/Bangkok";
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;

export const PUBLISH_SLOTS = ["07:00", "12:00", "17:00"] as const;
export type PublishSlot = (typeof PUBLISH_SLOTS)[number];

export const PUBLISH_SLOT_LABELS: Record<PublishSlot, string> = {
  "07:00": "07:00 น. (เช้า)",
  "12:00": "12:00 น. (เที่ยง)",
  "17:00": "17:00 น. (เย็น)",
};

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const NAIVE_DATETIME_RE = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/;
const NATURAL_COLLATOR = new Intl.Collator("th", { numeric: true, sensitivity: "base" });

export function isPublishSlot(value: string): value is PublishSlot {
  return (PUBLISH_SLOTS as readonly string[]).includes(value);
}

/**
 * Convert a Date to Bangkok calendar date (`YYYY-MM-DD`).
 */
export function formatBangkokDate(date: Date): string {
  const shifted = new Date(date.getTime() + BANGKOK_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const day = String(shifted.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Format an ISO timestamp or Date in `Asia/Bangkok` for Thai admin display.
 */
export function formatBangkokDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return date.toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: PUBLISH_TIMEZONE,
  });
}

/**
 * Build a UTC Date representing a specific `YYYY-MM-DD` + `HH:mm` slot in `Asia/Bangkok` (+07:00).
 */
export function buildBangkokSlotDate(dateStr: string, slot: PublishSlot): Date | null {
  if (!DATE_RE.test(dateStr) || !isPublishSlot(slot)) return null;
  const parsed = new Date(`${dateStr}T${slot}:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  // Guard against rolled-over calendar dates such as 2026-02-31.
  if (formatBangkokDate(parsed) !== dateStr) return null;
  return parsed;
}

/**
 * Parse schedule form input safely in `Asia/Bangkok`.
 * - Prefers explicit `scheduleDate` + `scheduleSlot` (07:00 / 12:00 / 17:00).
 * - Falls back to `scheduledAt`, treating naive `YYYY-MM-DDTHH:mm` values as `+07:00`
 *   instead of the server's UTC timezone.
 */
export function parseBangkokScheduleInput(input: {
  scheduleDate?: string | null;
  scheduleSlot?: string | null;
  scheduledAt?: string | null;
}): Date | null {
  const dateStr = input.scheduleDate?.trim() ?? "";
  const slotStr = input.scheduleSlot?.trim() ?? "";
  if (dateStr && slotStr) {
    if (!isPublishSlot(slotStr)) return null;
    return buildBangkokSlotDate(dateStr, slotStr);
  }

  const raw = input.scheduledAt?.trim() ?? "";
  if (!raw) return null;
  const naive = NAIVE_DATETIME_RE.exec(raw);
  if (naive) {
    const [, dayPart, hmPart, secPart] = naive;
    const parsed = new Date(`${dayPart}T${hmPart}:${secPart ?? "00"}+07:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(raw);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Advance a `(dateStr, slot)` pair by one publish slot (07:00 -> 12:00 -> 17:00 -> next day 07:00).
 */
function stepBangkokSlot(dateStr: string, slotIndex: number): { dateStr: string; slotIndex: number } {
  if (slotIndex + 1 < PUBLISH_SLOTS.length) {
    return { dateStr, slotIndex: slotIndex + 1 };
  }
  const current = buildBangkokSlotDate(dateStr, "07:00")!;
  const nextDay = new Date(current.getTime() + 24 * 60 * 60 * 1000);
  return { dateStr: formatBangkokDate(nextDay), slotIndex: 0 };
}

/**
 * Compute the next upcoming `07:00`, `12:00`, or `17:00` (`Asia/Bangkok`) slot
 * that is at least `leadMinutes` in the future and not in `occupiedTimestamps`.
 */
export function nextPublishSlot(
  now: Date = new Date(),
  occupiedTimestamps?: ReadonlySet<number>,
  leadMinutes = 5,
): { date: Date; dateStr: string; slot: PublishSlot } {
  const minTime = now.getTime() + leadMinutes * 60 * 1000;
  let dateStr = formatBangkokDate(now);
  let slotIndex = 0;

  for (let attempts = 0; attempts < 365 * PUBLISH_SLOTS.length; attempts += 1) {
    const slot = PUBLISH_SLOTS[slotIndex];
    const candidate = buildBangkokSlotDate(dateStr, slot)!;
    if (candidate.getTime() >= minTime && !occupiedTimestamps?.has(candidate.getTime())) {
      return { date: candidate, dateStr, slot };
    }
    ({ dateStr, slotIndex } = stepBangkokSlot(dateStr, slotIndex));
  }

  const fallback = buildBangkokSlotDate(dateStr, "07:00")!;
  return { date: fallback, dateStr, slot: "07:00" };
}

/**
 * Generate `count` consecutive Bangkok publish slots (`07:00`, `12:00`, `17:00`)
 * starting from `(startDate, startSlot)` or from the next available slot, skipping
 * any timestamp already present in `occupiedTimestamps`.
 */
export function generatePublishSlots(
  count: number,
  options?: {
    startDate?: string | null;
    startSlot?: string | null;
    now?: Date;
    occupiedTimestamps?: ReadonlySet<number>;
  },
): Date[] {
  if (count <= 0) return [];
  const now = options?.now ?? new Date();
  const occupied = options?.occupiedTimestamps;

  let dateStr: string;
  let slotIndex: number;

  const requestedDate = options?.startDate?.trim() ?? "";
  const requestedSlot = options?.startSlot?.trim() ?? "";
  if (requestedDate && isPublishSlot(requestedSlot) && buildBangkokSlotDate(requestedDate, requestedSlot)) {
    dateStr = requestedDate;
    slotIndex = PUBLISH_SLOTS.indexOf(requestedSlot);
  } else if (requestedDate && buildBangkokSlotDate(requestedDate, "07:00")) {
    dateStr = requestedDate;
    slotIndex = 0;
  } else {
    const next = nextPublishSlot(now, occupied);
    dateStr = next.dateStr;
    slotIndex = PUBLISH_SLOTS.indexOf(next.slot);
  }

  const results: Date[] = [];
  const maxSteps = Math.max(count * 5, 365 * PUBLISH_SLOTS.length);
  for (let step = 0; step < maxSteps && results.length < count; step += 1) {
    const candidate = buildBangkokSlotDate(dateStr, PUBLISH_SLOTS[slotIndex])!;
    if (!occupied?.has(candidate.getTime())) {
      results.push(candidate);
    }
    ({ dateStr, slotIndex } = stepBangkokSlot(dateStr, slotIndex));
  }
  return results;
}

export interface SeriesSortableContent {
  title: string;
  createdAt?: Date | string;
  seriesName?: string | null;
  seriesPosition?: number | null;
}

/**
 * Sort articles in Series order:
 * 1. Articles belonging to a Series come grouped by seriesName (natural sort) and ordered by seriesPosition ASC.
 * 2. Standalone articles (or ties) are ordered by natural numeric title sort (e.g. `#02`, `#04`, `#05`, `#10`).
 * 3. Final tie-breaker: `createdAt` ASC.
 */
export function compareBySeriesOrder(a: SeriesSortableContent, b: SeriesSortableContent): number {
  const aHasSeries = Boolean(a.seriesName);
  const bHasSeries = Boolean(b.seriesName);
  if (aHasSeries !== bHasSeries) return aHasSeries ? -1 : 1;

  if (aHasSeries && bHasSeries) {
    const seriesCmp = NATURAL_COLLATOR.compare(a.seriesName!, b.seriesName!);
    if (seriesCmp !== 0) return seriesCmp;
    const posA = a.seriesPosition ?? Number.MAX_SAFE_INTEGER;
    const posB = b.seriesPosition ?? Number.MAX_SAFE_INTEGER;
    if (posA !== posB) return posA - posB;
  }

  const titleCmp = NATURAL_COLLATOR.compare(a.title, b.title);
  if (titleCmp !== 0) return titleCmp;

  const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
  const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
  return timeA - timeB;
}
