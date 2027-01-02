import type { CjkUnit, CjkWord, KeyErrorStat, LanguageId, TypingLesson } from "./types";

export function calculateMetrics(params: {
  correctChars: number;
  totalTyped: number;
  elapsedSec: number;
  isCjkIme?: boolean;
}) {
  const { correctChars, totalTyped, elapsedSec, isCjkIme } = params;
  const safeElapsed = Math.max(0.5, elapsedSec);
  const accuracy =
    totalTyped > 0 ? Math.max(0, Math.min(100, Math.round((correctChars / totalTyped) * 100))) : 100;
  const cpm = elapsedSec > 0 ? Math.round((correctChars / safeElapsed) * 60) : 0;
  // For CJK Hanzi IME, 1 word ≈ 2 characters; for Latin/Thai/Romanization, standard 5 chars = 1 word
  const divisor = isCjkIme ? 2 : 5;
  const wpm = Math.round(cpm / divisor);

  return { wpm, cpm, accuracy };
}

export function calculateStars(
  wpm: number,
  accuracy: number,
  target: { twoStar: number; threeStar: number },
): 0 | 1 | 2 | 3 {
  if (accuracy < 80) return 0;
  if (accuracy >= 96 && wpm >= target.threeStar) return 3;
  if (accuracy >= 90 && wpm >= target.twoStar) return 2;
  if (accuracy >= 85) return 1;
  return 0;
}

/** Build the expected Romanization string for a single CJK unit */
export function getUnitRomanTarget(unit: CjkUnit, requireTone: boolean): string {
  if (requireTone && unit.tone) {
    return `${unit.roman}${unit.tone}`.toLowerCase();
  }
  return unit.roman.toLowerCase();
}

/** Check whether a typed romanization buffer matches a unit (supports CN 'v' / 'u' alternatives) */
export function matchRomanUnit(
  typed: string,
  unit: CjkUnit,
  requireTone: boolean,
): { exact: boolean; prefixValid: boolean; expected: string } {
  const normalized = typed.toLowerCase();
  const baseCandidates = [unit.roman.toLowerCase(), ...(unit.altRomans ?? []).map((r) => r.toLowerCase())];
  const candidates =
    requireTone && unit.tone
      ? baseCandidates.map((c) => `${c}${unit.tone}`)
      : baseCandidates;

  const exact = candidates.some((c) => c === normalized);
  const prefixValid = candidates.some((c) => c.startsWith(normalized));
  return { exact, prefixValid, expected: candidates[0] };
}

/** Flatten a CJK word list into pure Hanzi for Native OS IME mode */
export function flattenCjkWordsToHanzi(words: CjkWord[]): string {
  return words.map((w) => w.hanzi).join("");
}

/** Extract weakest keys sorted by error rate (only keys with >= 1 miss) */
export function getWeakKeys(
  stats: Record<string, KeyErrorStat>,
  limit = 6,
): Array<{ key: string; misses: number; hits: number; errorRate: number }> {
  return Object.entries(stats)
    .filter(([key, stat]) => key.trim().length > 0 && stat.misses > 0)
    .map(([key, stat]) => {
      const total = stat.hits + stat.misses;
      return {
        key,
        misses: stat.misses,
        hits: stat.hits,
        errorRate: total > 0 ? Math.round((stat.misses / total) * 100) : 0,
      };
    })
    .sort((a, b) => b.misses - a.misses || b.errorRate - a.errorRate)
    .slice(0, limit);
}

/** Generate a dynamic Weak-Key Drill lesson from the user's most missed characters */
export function buildWeakKeyLesson(
  language: LanguageId,
  keyStats: Record<string, KeyErrorStat>,
): TypingLesson | null {
  const weak = getWeakKeys(keyStats, 5);
  if (weak.length === 0) return null;

  const keys = weak.map((w) => w.key);
  const groups: string[] = [];

  for (let i = 0; i < 12; i++) {
    const a = keys[i % keys.length];
    const b = keys[(i + 1) % keys.length];
    const c = keys[(i + 2) % keys.length];
    groups.push(i % 2 === 0 ? `${a}${b}${a}${b}` : `${a}${b}${c}${a}`);
  }

  return {
    id: `${language}-weak-drill`,
    language,
    chapter: 0,
    chapterTitle: "ซ้อมเฉพาะจุดอ่อน",
    order: 0,
    title: "ซ่อมปุ่มที่พลาดบ่อย",
    subtitle: `ฝึกซ้ำปุ่มที่ระบบตรวจพบว่าพลาดบ่อย: ${keys.join("  ")}`,
    focusKeys: keys,
    text: groups.join(" "),
    targetWpm: { twoStar: 22, threeStar: 35 },
    isWeakKeyDrill: true,
  };
}
