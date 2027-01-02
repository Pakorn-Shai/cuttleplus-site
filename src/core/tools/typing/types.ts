export type LanguageId = "th" | "en" | "hk" | "cn";

export type PracticeMode = "lessons" | "arcade" | "free";

export type CjkInputMode = "romanization" | "ime";

export type FingerId =
  | "l-pinky"
  | "l-ring"
  | "l-middle"
  | "l-index"
  | "r-index"
  | "r-middle"
  | "r-ring"
  | "r-pinky"
  | "thumb";

export interface CjkUnit {
  /** Single Hanzi character */
  hanzi: string;
  /** ASCII romanization without tone number (e.g. "jam", "ni", "lv") */
  roman: string;
  /** Tone digit string ("1"-"6" for HK Jyutping, "1"-"5" for CN Pinyin) */
  tone?: string;
  /** Display label above the character (e.g. "jam2", "nǐ") */
  displayRoman: string;
  /** Accepted alternative ASCII spellings (e.g. ["lu"] for "lv") */
  altRomans?: string[];
}

export interface CjkWord {
  hanzi: string;
  meaning: string;
  units: CjkUnit[];
}

export interface TypingLesson {
  id: string;
  language: LanguageId;
  chapter: number;
  chapterTitle: string;
  order: number;
  title: string;
  subtitle: string;
  /** Target keys introduced in this lesson (shown as key chips) */
  focusKeys?: string[];
  /** Plain text for Thai/English lessons */
  text?: string;
  /** Structured words for HK/CN lessons (supports both Jyutping/Pinyin & Native IME) */
  words?: CjkWord[];
  /** Speed thresholds for 2-star and 3-star ratings (in WPM for TH/EN/Romanization, CPM for CJK IME) */
  targetWpm: {
    twoStar: number;
    threeStar: number;
  };
  /** Whether this lesson was generated dynamically for weak keys */
  isWeakKeyDrill?: boolean;
}

export interface ArcadeWordItem {
  /** Displayed word (Thai, English, or Hanzi) */
  display: string;
  /** Required ASCII input (for TH/EN it equals display; for HK/CN romanization it's combined romanization) */
  input: string;
  /** Alternative ASCII inputs (e.g. with tones or v/u) */
  altInputs?: string[];
  /** Native IME target (for HK/CN IME mode) */
  imeInput?: string;
  /** Phonetic guide above word (Jyutping/Pinyin) */
  ruby?: string;
  /** Short Thai meaning */
  meaning?: string;
}

export interface LanguageMeta {
  id: LanguageId;
  shortLabel: string;
  nativeName: string;
  thaiName: string;
  htmlLang: string;
  layoutLabel: string;
  supportsCjkModes: boolean;
  romanizationLabel?: string;
  imeLabel?: string;
}

export interface LessonRecord {
  bestWpm: number;
  bestCpm: number;
  bestAccuracy: number;
  stars: 0 | 1 | 2 | 3;
  completions: number;
  updatedAt: number;
}

export interface KeyErrorStat {
  hits: number;
  misses: number;
}

export interface LanguageProgress {
  lessons: Record<string, LessonRecord>;
  keyStats: Record<string, KeyErrorStat>;
  bestArcadeScore: number;
  totalSessions: number;
  streakDays: number;
  lastPlayedDate?: string;
}

export type TypingStorageState = Record<LanguageId, LanguageProgress>;

export interface SessionResult {
  lessonId: string;
  language: LanguageId;
  wpm: number;
  cpm: number;
  accuracy: number;
  elapsedSec: number;
  maxCombo: number;
  stars: 0 | 1 | 2 | 3;
  isNewBestWpm: boolean;
  isNewStars: boolean;
  sessionKeyStats: Record<string, KeyErrorStat>;
  totalChars: number;
  correctChars: number;
  errorCount: number;
}
