import { CN_ARCADE_WORDS, CN_FREE_WORDS, CN_LESSONS } from "./curriculum-cn";
import { ENGLISH_ARCADE_WORDS, ENGLISH_FREE_TEXTS, ENGLISH_LESSONS } from "./curriculum-en";
import { HK_ARCADE_WORDS, HK_FREE_WORDS, HK_LESSONS } from "./curriculum-hk";
import { THAI_ARCADE_WORDS, THAI_FREE_TEXTS, THAI_LESSONS } from "./curriculum-th";
import type { ArcadeWordItem, CjkWord, LanguageId, TypingLesson } from "./types";

export const LESSONS_BY_LANGUAGE: Record<LanguageId, TypingLesson[]> = {
  th: THAI_LESSONS,
  en: ENGLISH_LESSONS,
  hk: HK_LESSONS,
  cn: CN_LESSONS,
};

export const ARCADE_WORDS_BY_LANGUAGE: Record<LanguageId, ArcadeWordItem[]> = {
  th: THAI_ARCADE_WORDS,
  en: ENGLISH_ARCADE_WORDS,
  hk: HK_ARCADE_WORDS,
  cn: CN_ARCADE_WORDS,
};

export interface FreePracticePreset {
  id: string;
  label: string;
  text?: string;
  words?: CjkWord[];
}

export const FREE_PRESETS_BY_LANGUAGE: Record<LanguageId, FreePracticePreset[]> = {
  th: THAI_FREE_TEXTS,
  en: ENGLISH_FREE_TEXTS,
  hk: HK_FREE_WORDS,
  cn: CN_FREE_WORDS,
};

export function groupLessonsByChapter(lessons: TypingLesson[]) {
  const map = new Map<number, { chapter: number; title: string; lessons: TypingLesson[] }>();
  for (const lesson of lessons) {
    const existing = map.get(lesson.chapter);
    if (existing) {
      existing.lessons.push(lesson);
    } else {
      map.set(lesson.chapter, {
        chapter: lesson.chapter,
        title: lesson.chapterTitle,
        lessons: [lesson],
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.chapter - b.chapter);
}
