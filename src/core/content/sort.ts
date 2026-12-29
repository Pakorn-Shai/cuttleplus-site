const titleCollator = new Intl.Collator("th", { numeric: true, sensitivity: "base" });

export const ADMIN_CONTENT_SORTS = [
  "updated_desc",
  "updated_asc",
  "views_desc",
  "views_asc",
  "title_asc",
  "title_desc",
  "scheduled_asc",
] as const;

export type AdminContentSort = (typeof ADMIN_CONTENT_SORTS)[number];

export function parseAdminContentSort(value?: string): AdminContentSort {
  if (value && (ADMIN_CONTENT_SORTS as readonly string[]).includes(value)) {
    return value as AdminContentSort;
  }
  return "updated_desc";
}

/**
 * Natural numeric + Thai/English title comparison using a shared Intl.Collator.
 * Ensures titles like "MS-SQL Server #2" sort before "MS-SQL Server #10".
 */
export function compareTitles(a: string, b: string, direction: "asc" | "desc" = "asc"): number {
  const result = titleCollator.compare(a, b);
  return direction === "asc" ? result : -result;
}

export function sortAdminContents<T extends { title: string; updatedAt: string; scheduledAt?: string; views?: number }>(
  items: readonly T[],
  sort: AdminContentSort,
): T[] {
  const copy = [...items];
  switch (sort) {
    case "title_asc":
      return copy.sort((a, b) => compareTitles(a.title, b.title, "asc"));
    case "title_desc":
      return copy.sort((a, b) => compareTitles(a.title, b.title, "desc"));
    case "views_desc":
      return copy.sort((a, b) => (b.views ?? 0) - (a.views ?? 0) || compareTitles(a.title, b.title, "asc"));
    case "views_asc":
      return copy.sort((a, b) => (a.views ?? 0) - (b.views ?? 0) || compareTitles(a.title, b.title, "asc"));
    case "updated_asc":
      return copy.sort((a, b) => a.updatedAt.localeCompare(b.updatedAt) || compareTitles(a.title, b.title, "asc"));
    case "scheduled_asc":
      return copy.sort((a, b) => {
        const aTime = a.scheduledAt ? new Date(a.scheduledAt).getTime() : Number.POSITIVE_INFINITY;
        const bTime = b.scheduledAt ? new Date(b.scheduledAt).getTime() : Number.POSITIVE_INFINITY;
        if (aTime !== bTime) return aTime - bTime;
        return compareTitles(a.title, b.title, "asc");
      });
    case "updated_desc":
    default:
      return copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || compareTitles(a.title, b.title, "asc"));
  }
}
