import type {
  KeyErrorStat,
  LanguageId,
  LanguageProgress,
  LessonRecord,
  SessionResult,
  TypingStorageState,
} from "./types";

const STORAGE_KEY = "cuttleplus_typing_studio_v1";

function createEmptyLanguageProgress(): LanguageProgress {
  return {
    lessons: {},
    keyStats: {},
    bestArcadeScore: 0,
    totalSessions: 0,
    streakDays: 0,
  };
}

export function createDefaultStorageState(): TypingStorageState {
  return {
    th: createEmptyLanguageProgress(),
    en: createEmptyLanguageProgress(),
    hk: createEmptyLanguageProgress(),
    cn: createEmptyLanguageProgress(),
  };
}

const listeners = new Set<() => void>();
const SERVER_SNAPSHOT: TypingStorageState = createDefaultStorageState();
let cachedRaw: string | null | undefined = undefined;
let cachedSnapshot: TypingStorageState = SERVER_SNAPSHOT;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeTypingProgress(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedRaw = undefined;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function getServerTypingProgressSnapshot(): TypingStorageState {
  return SERVER_SNAPSHOT;
}

export function getClientTypingProgressSnapshot(): TypingStorageState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedSnapshot;
    cachedRaw = raw;
    if (!raw) {
      cachedSnapshot = SERVER_SNAPSHOT;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<TypingStorageState>;
    const defaults = createDefaultStorageState();
    cachedSnapshot = {
      th: { ...defaults.th, ...(parsed.th ?? {}) },
      en: { ...defaults.en, ...(parsed.en ?? {}) },
      hk: { ...defaults.hk, ...(parsed.hk ?? {}) },
      cn: { ...defaults.cn, ...(parsed.cn ?? {}) },
    };
    return cachedSnapshot;
  } catch {
    return SERVER_SNAPSHOT;
  }
}

export function loadTypingProgress(): TypingStorageState {
  return getClientTypingProgressSnapshot();
}

export function saveTypingProgress(state: TypingStorageState): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(state);
    window.localStorage.setItem(STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedSnapshot = state;
    notifyListeners();
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function computeNextStreak(prevStreak: number, lastDate?: string): { streakDays: number; today: string } {
  const today = getTodayIso();
  if (!lastDate) return { streakDays: 1, today };
  if (lastDate === today) return { streakDays: Math.max(1, prevStreak), today };

  const prev = new Date(`${lastDate}T00:00:00`);
  const curr = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) {
    return { streakDays: prevStreak + 1, today };
  }
  return { streakDays: 1, today };
}

export function recordLessonCompletion(
  state: TypingStorageState,
  result: Omit<SessionResult, "isNewBestWpm" | "isNewStars">,
): { nextState: TypingStorageState; fullResult: SessionResult } {
  const langProg = state[result.language];
  const prevRecord: LessonRecord | undefined = langProg.lessons[result.lessonId];

  const isNewBestWpm = !prevRecord || result.wpm > prevRecord.bestWpm;
  const isNewStars = !prevRecord || result.stars > prevRecord.stars;

  const updatedRecord: LessonRecord = {
    bestWpm: Math.max(prevRecord?.bestWpm ?? 0, result.wpm),
    bestCpm: Math.max(prevRecord?.bestCpm ?? 0, result.cpm),
    bestAccuracy: Math.max(prevRecord?.bestAccuracy ?? 0, result.accuracy),
    stars: Math.max(prevRecord?.stars ?? 0, result.stars) as 0 | 1 | 2 | 3,
    completions: (prevRecord?.completions ?? 0) + 1,
    updatedAt: Date.now(),
  };

  // Merge session key stats into cumulative language key stats
  const nextKeyStats: Record<string, KeyErrorStat> = { ...langProg.keyStats };
  for (const [k, stat] of Object.entries(result.sessionKeyStats)) {
    const prev = nextKeyStats[k] ?? { hits: 0, misses: 0 };
    nextKeyStats[k] = {
      hits: prev.hits + stat.hits,
      misses: prev.misses + stat.misses,
    };
  }

  const { streakDays, today } = computeNextStreak(langProg.streakDays, langProg.lastPlayedDate);

  const nextState: TypingStorageState = {
    ...state,
    [result.language]: {
      ...langProg,
      lessons: {
        ...langProg.lessons,
        [result.lessonId]: updatedRecord,
      },
      keyStats: nextKeyStats,
      totalSessions: langProg.totalSessions + 1,
      streakDays,
      lastPlayedDate: today,
    },
  };

  saveTypingProgress(nextState);
  return {
    nextState,
    fullResult: {
      ...result,
      isNewBestWpm,
      isNewStars,
    },
  };
}

export function recordArcadeScore(
  state: TypingStorageState,
  language: LanguageId,
  score: number,
): { nextState: TypingStorageState; isNewBest: boolean } {
  const langProg = state[language];
  const isNewBest = score > langProg.bestArcadeScore;
  const { streakDays, today } = computeNextStreak(langProg.streakDays, langProg.lastPlayedDate);

  const nextState: TypingStorageState = {
    ...state,
    [language]: {
      ...langProg,
      bestArcadeScore: Math.max(langProg.bestArcadeScore, score),
      totalSessions: langProg.totalSessions + 1,
      streakDays,
      lastPlayedDate: today,
    },
  };

  saveTypingProgress(nextState);
  return { nextState, isNewBest };
}

export function countEarnedStars(
  progress: LanguageProgress,
  lessonIds: string[],
): { earned: number; total: number } {
  let earned = 0;
  for (const id of lessonIds) {
    earned += progress.lessons[id]?.stars ?? 0;
  }
  return { earned, total: lessonIds.length * 3 };
}
