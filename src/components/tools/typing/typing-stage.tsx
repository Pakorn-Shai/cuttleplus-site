"use client";

import { AlertCircle, Flame, Keyboard, RotateCcw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  calculateMetrics,
  calculateStars,
  flattenCjkWordsToHanzi,
  getUnitRomanTarget,
  matchRomanUnit,
} from "@/core/tools/typing/engine";
import { detectLayoutMismatch, LANGUAGE_MAP } from "@/core/tools/typing/layouts";
import type {
  CjkInputMode,
  CjkUnit,
  CjkWord,
  KeyErrorStat,
  LanguageId,
  SessionResult,
  TypingLesson,
} from "@/core/tools/typing/types";
import { VirtualKeyboard } from "./virtual-keyboard";

interface TypingStageProps {
  lesson: TypingLesson;
  language: LanguageId;
  cjkInputMode: CjkInputMode;
  hkRequireTone: boolean;
  showRuby: boolean;
  showKeyboard: boolean;
  autoFocus?: boolean;
  isFinished: boolean;
  sessionResult: SessionResult | null;
  onTypingActiveChange: (active: boolean) => void;
  onComplete: (result: Omit<SessionResult, "isNewBestWpm" | "isNewStars">) => void;
  onReset: () => void;
}

interface FlatUnit {
  wordIdx: number;
  unitIdx: number;
  unit: CjkUnit;
  word: CjkWord;
}

export function TypingStage({
  lesson,
  language,
  cjkInputMode,
  hkRequireTone,
  showRuby,
  showKeyboard,
  autoFocus = true,
  isFinished,
  sessionResult,
  onTypingActiveChange,
  onComplete,
  onReset,
}: TypingStageProps) {
  const langMeta = LANGUAGE_MAP[language];
  const isCjkLesson = Boolean(lesson.words && lesson.words.length > 0);
  const isCjkRoman = isCjkLesson && cjkInputMode === "romanization";
  const isCjkIme = isCjkLesson && cjkInputMode === "ime";
  const requireTone = language === "hk" && hkRequireTone;

  // Plain target characters (for TH/EN direct mode and CJK IME mode)
  const targetText = useMemo(() => {
    if (isCjkIme && lesson.words) {
      return flattenCjkWordsToHanzi(lesson.words);
    }
    return lesson.text ?? "";
  }, [isCjkIme, lesson.text, lesson.words]);

  const targetChars = useMemo(() => Array.from(targetText), [targetText]);

  // Flattened CJK units (for Romanization mode)
  const flatUnits = useMemo<FlatUnit[]>(() => {
    if (!lesson.words) return [];
    const list: FlatUnit[] = [];
    lesson.words.forEach((word, wordIdx) => {
      word.units.forEach((unit, unitIdx) => {
        list.push({ wordIdx, unitIdx, unit, word });
      });
    });
    return list;
  }, [lesson.words]);

  const totalRomanChars = useMemo(() => {
    if (!isCjkRoman) return 0;
    return flatUnits.reduce(
      (sum, item) => sum + getUnitRomanTarget(item.unit, requireTone).length,
      0,
    );
  }, [flatUnits, isCjkRoman, requireTone]);

  // Direct / IME state
  const [typed, setTyped] = useState("");
  const [composingText, setComposingText] = useState("");
  const isComposingRef = useRef(false);
  const skipNextChangeRef = useRef(false);

  // CJK Romanization state
  const [unitCursor, setUnitCursor] = useState(0);
  const [romanBuffer, setRomanBuffer] = useState("");
  const [wrongKeyHint, setWrongKeyHint] = useState<string | null>(null);
  const [completedRomanChars, setCompletedRomanChars] = useState(0);

  // Shared telemetry state
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState<number>(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctKeystrokes, setCorrectKeystrokes] = useState(0);
  const [totalKeystrokes, setTotalKeystrokes] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [layoutWarning, setLayoutWarning] = useState<string | null>(null);
  const [isFocused, setIsFocused] = useState(false);

  // Physical keyboard state for VirtualKeyboard visual press feedback
  const [pressedCodes, setPressedCodes] = useState<Set<string>>(() => new Set());
  const [isShiftHeld, setIsShiftHeld] = useState(false);

  const keyStatsRef = useRef<Record<string, KeyErrorStat>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  // Live timer while session is active
  useEffect(() => {
    if (!startedAt || isFinished) return;
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [startedAt, isFinished]);

  // Sync focus mode to parent
  useEffect(() => {
    const active = Boolean(startedAt) && !isFinished && isFocused;
    onTypingActiveChange(active);
  }, [startedAt, isFinished, isFocused, onTypingActiveChange]);

  // Track physical key press/release for VirtualKeyboard
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.isComposing || isComposingRef.current) return;
      if (e.key === "Escape") {
        inputRef.current?.blur();
        onTypingActiveChange(false);
        return;
      }
      if (e.key === "Shift") setIsShiftHeld(true);
      if (isFocused && !isFinished) {
        setPressedCodes((prev) => {
          if (prev.has(e.code)) return prev;
          const next = new Set(prev);
          next.add(e.code);
          return next;
        });
      }
    }
    function handleKeyUp(e: KeyboardEvent) {
      if (e.key === "Shift") setIsShiftHeld(false);
      setPressedCodes((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    }
    function handleWindowBlur() {
      setPressedCodes(new Set());
      setIsShiftHeld(false);
    }

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [isFocused, isFinished, onTypingActiveChange]);

  // Auto-focus hidden input on mount (disabled while editing custom text)
  useEffect(() => {
    if (!isFinished && autoFocus) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [isFinished, autoFocus]);

  const recordKeyOutcome = useCallback((expected: string, isHit: boolean) => {
    if (!expected) return;
    const prev = keyStatsRef.current[expected] ?? { hits: 0, misses: 0 };
    keyStatsRef.current[expected] = {
      hits: prev.hits + (isHit ? 1 : 0),
      misses: prev.misses + (isHit ? 0 : 1),
    };
  }, []);

  const finishSession = useCallback(
    (params: {
      startTs: number;
      endTs: number;
      finalCorrect: number;
      finalTotal: number;
      finalErrors: number;
      finalMaxCombo: number;
    }) => {
      const elapsedSec = Math.max(0.5, (params.endTs - params.startTs) / 1000);
      const { wpm, cpm, accuracy } = calculateMetrics({
        correctChars: params.finalCorrect,
        totalTyped: params.finalTotal,
        elapsedSec,
        isCjkIme,
      });
      const stars = calculateStars(wpm, accuracy, lesson.targetWpm);
      onComplete({
        lessonId: lesson.id,
        language,
        wpm,
        cpm,
        accuracy,
        elapsedSec,
        maxCombo: params.finalMaxCombo,
        stars,
        sessionKeyStats: { ...keyStatsRef.current },
        totalChars: params.finalTotal,
        correctChars: params.finalCorrect,
        errorCount: params.finalErrors,
      });
    },
    [isCjkIme, language, lesson.id, lesson.targetWpm, onComplete],
  );

  // Compute expected next character for VirtualKeyboard
  const nextExpectedChar = useMemo(() => {
    if (isFinished) return undefined;
    if (isCjkRoman) {
      const current = flatUnits[unitCursor];
      if (!current) return undefined;
      const targetRoman = getUnitRomanTarget(current.unit, requireTone);
      return targetRoman[romanBuffer.length];
    }
    const typedChars = Array.from(typed);
    return targetChars[typedChars.length];
  }, [flatUnits, isCjkRoman, isFinished, requireTone, romanBuffer.length, targetChars, typed, unitCursor]);

  // Handle Romanization input (HK Jyutping / CN Pinyin)
  function handleRomanInput(rawValue: string) {
    if (isFinished || flatUnits.length === 0) return;

    const current = flatUnits[unitCursor];
    if (!current) return;

    const ts = Date.now();
    const startTs = startedAt ?? ts;
    if (!startedAt && rawValue.length > 0) {
      setStartedAt(ts);
      setNow(ts);
    }

    // Handle Backspace without inflating correctKeystrokes
    if (rawValue.length < romanBuffer.length) {
      const removed = romanBuffer.length - rawValue.length;
      setRomanBuffer(rawValue);
      setCorrectKeystrokes((prev) => Math.max(completedRomanChars, prev - removed));
      setWrongKeyHint(null);
      return;
    }

    const added = rawValue.slice(romanBuffer.length);
    if (!added) return;

    // Ignore harmless space right at the start of a syllable
    if (romanBuffer.length === 0 && added === " ") {
      return;
    }

    const lastChar = Array.from(added).at(-1) ?? "";
    const targetRoman = getUnitRomanTarget(current.unit, requireTone);
    const expectedKey = targetRoman[romanBuffer.length] ?? "";

    const mismatchMsg = detectLayoutMismatch(lastChar, expectedKey, language, false);
    if (mismatchMsg) {
      setLayoutWarning(mismatchMsg);
    }

    const candidate = (romanBuffer + added).trim().toLowerCase();
    const match = matchRomanUnit(candidate, current.unit, requireTone);

    const addedCount = Math.max(1, Array.from(added).length);
    const nextTotal = totalKeystrokes + addedCount;
    setTotalKeystrokes(nextTotal);

    if (match.exact) {
      setLayoutWarning(null);
      setWrongKeyHint(null);
      recordKeyOutcome(expectedKey, true);

      const nextCompleted = completedRomanChars + targetRoman.length;
      const nextCombo = combo + 1;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);

      setCorrectKeystrokes(nextCompleted);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setCompletedRomanChars(nextCompleted);
      setRomanBuffer("");

      const nextUnitIdx = unitCursor + 1;
      setUnitCursor(nextUnitIdx);

      if (nextUnitIdx >= flatUnits.length) {
        finishSession({
          startTs,
          endTs: ts,
          finalCorrect: nextCompleted,
          finalTotal: Math.max(nextTotal, nextCompleted),
          finalErrors: errorCount,
          finalMaxCombo: nextMaxCombo,
        });
      }
      return;
    }

    if (match.prefixValid) {
      setLayoutWarning(null);
      setWrongKeyHint(null);
      recordKeyOutcome(expectedKey, true);

      const nextCorrect = completedRomanChars + candidate.length;
      const nextCombo = combo + 1;
      const nextMaxCombo = Math.max(maxCombo, nextCombo);

      setCorrectKeystrokes(nextCorrect);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setRomanBuffer(candidate);
      return;
    }

    // Wrong keystroke: keep buffer clean so user doesn't get trapped, show hint & record miss
    recordKeyOutcome(expectedKey, false);
    setCombo(0);
    setErrorCount((prev) => prev + 1);
    setWrongKeyHint(lastChar);
  }

  // Handle Direct (TH/EN) or Native OS IME (HK/CN) input
  function commitDirectValue(rawValue: string) {
    if (isFinished) return;

    const cleaned = isCjkIme ? rawValue.replace(/\s+/g, "") : rawValue;
    const prevChars = Array.from(typed);
    const nextChars = Array.from(cleaned);

    const ts = Date.now();
    const startTs = startedAt ?? ts;
    if (!startedAt && nextChars.length > 0) {
      setStartedAt(ts);
      setNow(ts);
    }

    let nextCorrect = correctKeystrokes;
    let nextTotal = totalKeystrokes;
    let nextErrors = errorCount;
    let nextCombo = combo;
    let nextMaxCombo = maxCombo;

    if (nextChars.length > prevChars.length) {
      for (let i = prevChars.length; i < nextChars.length; i++) {
        const expected = targetChars[i];
        const actual = nextChars[i];
        if (!expected) break;

        nextTotal += 1;
        if (actual === expected) {
          nextCorrect += 1;
          nextCombo += 1;
          nextMaxCombo = Math.max(nextMaxCombo, nextCombo);
          recordKeyOutcome(expected, true);
          setLayoutWarning(null);
        } else {
          nextErrors += 1;
          nextCombo = 0;
          recordKeyOutcome(expected, false);
          const warning = detectLayoutMismatch(actual, expected, language, isCjkIme);
          if (warning) setLayoutWarning(warning);
        }
      }
      setCorrectKeystrokes(nextCorrect);
      setTotalKeystrokes(nextTotal);
      setErrorCount(nextErrors);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
    }

    setTyped(cleaned);

    if (nextChars.length >= targetChars.length && targetChars.length > 0) {
      let finalMatched = 0;
      targetChars.forEach((ch, idx) => {
        if (nextChars[idx] === ch) finalMatched += 1;
      });
      finishSession({
        startTs,
        endTs: ts,
        finalCorrect: finalMatched,
        finalTotal: Math.max(nextTotal, targetChars.length),
        finalErrors: nextErrors,
        finalMaxCombo: nextMaxCombo,
      });
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    // Skip duplicate change event immediately following compositionEnd
    if (skipNextChangeRef.current) {
      skipNextChangeRef.current = false;
      return;
    }
    if (isComposingRef.current) {
      setComposingText(val.startsWith(typed) ? val.slice(typed.length) : val);
      return;
    }
    if (isCjkRoman) {
      handleRomanInput(val);
      return;
    }
    commitDirectValue(val);
  }

  function handleCompositionStart() {
    isComposingRef.current = true;
    skipNextChangeRef.current = false;
  }

  function handleCompositionUpdate(e: React.CompositionEvent<HTMLInputElement>) {
    setComposingText(e.data);
  }

  function handleCompositionEnd(e: React.CompositionEvent<HTMLInputElement>) {
    isComposingRef.current = false;
    skipNextChangeRef.current = true;
    setComposingText("");
    const finalVal = e.currentTarget.value;
    if (isCjkRoman) {
      handleRomanInput(finalVal);
      return;
    }
    commitDirectValue(finalVal);
  }

  // Live metrics calculation
  const elapsedSec = startedAt ? Math.max(0.5, (Math.max(now, startedAt) - startedAt) / 1000) : 0;
  const typedChars = useMemo(() => Array.from(typed), [typed]);

  const liveMetrics = useMemo(() => {
    if (sessionResult) {
      return {
        wpm: sessionResult.wpm,
        cpm: sessionResult.cpm,
        accuracy: sessionResult.accuracy,
        progress: 100,
      };
    }

    if (isCjkRoman) {
      const done = completedRomanChars + romanBuffer.length;
      const metrics = calculateMetrics({
        correctChars: done,
        totalTyped: Math.max(totalKeystrokes, done),
        elapsedSec,
        isCjkIme: false,
      });
      const progress = Math.min(100, Math.round((done / Math.max(1, totalRomanChars)) * 100));
      return { ...metrics, progress };
    }

    let ok = 0;
    typedChars.forEach((ch, idx) => {
      if (ch === targetChars[idx]) ok += 1;
    });
    const metrics = calculateMetrics({
      correctChars: ok,
      totalTyped: Math.max(totalKeystrokes, typedChars.length),
      elapsedSec,
      isCjkIme,
    });
    const progress = Math.min(100, Math.round((typedChars.length / Math.max(1, targetChars.length)) * 100));
    return { ...metrics, progress };
  }, [
    completedRomanChars,
    elapsedSec,
    isCjkIme,
    isCjkRoman,
    romanBuffer.length,
    sessionResult,
    targetChars,
    totalKeystrokes,
    totalRomanChars,
    typedChars,
  ]);

  const activeWordMeta = useMemo(() => {
    if (!lesson.words || lesson.words.length === 0) return null;
    if (isCjkRoman) {
      const current = flatUnits[unitCursor];
      return current?.word ?? lesson.words[lesson.words.length - 1];
    }
    // In IME mode, locate word containing typedChars.length
    let offset = 0;
    for (const word of lesson.words) {
      const len = Array.from(word.hanzi).length;
      if (typedChars.length < offset + len) return word;
      offset += len;
    }
    return lesson.words[lesson.words.length - 1];
  }, [flatUnits, isCjkRoman, lesson.words, typedChars.length, unitCursor]);

  const virtualKeyboardLayout: "th" | "en" = language === "th" ? "th" : "en";
  const inputValue = isCjkRoman ? romanBuffer : typed + composingText;

  return (
    <div className="ts-stage-wrapper">
      {/* Live HUD strip */}
      <div className="ts-hud-strip" aria-label="สถิติการพิมพ์แบบเรียลไทม์">
        <div className="ts-hud-metric">
          <strong>{liveMetrics.wpm}</strong>
          <span>WPM</span>
        </div>
        <div className="ts-hud-metric">
          <strong>{liveMetrics.accuracy}%</strong>
          <span>ความแม่นยำ</span>
        </div>
        <div className="ts-hud-metric">
          <strong>{liveMetrics.progress}%</strong>
          <span>ความคืบหน้า</span>
        </div>
        <div className={`ts-hud-metric ts-hud-combo ${combo >= 10 ? "is-hot" : ""}`}>
          <strong>
            {combo >= 10 && <Flame size={16} aria-hidden="true" />}
            {combo}×
          </strong>
          <span>Combo</span>
        </div>

        <button
          type="button"
          className="ts-reset-icon-btn ts-pressable"
          onClick={onReset}
          aria-label="เริ่มด่านนี้ใหม่"
        >
          <RotateCcw size={15} aria-hidden="true" /> เริ่มใหม่
        </button>
      </div>

      {/* GPU-accelerated progress hairline */}
      <div className="ts-progress-track" role="progressbar" aria-valuenow={liveMetrics.progress} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="ts-progress-fill"
          style={{ transform: `scaleX(${liveMetrics.progress / 100})` }}
        />
      </div>

      {/* Layout mismatch warning */}
      {layoutWarning && (
        <div className="ts-layout-warning" role="alert">
          <AlertCircle size={15} aria-hidden="true" />
          <span>{layoutWarning}</span>
        </div>
      )}

      {/* Main interactive typing canvas (no separate textarea!) */}
      <div
        className={`ts-prompt-stage ${isFocused ? "is-focused" : ""} ${isFinished ? "is-finished" : ""} lang-${language}`}
        onClick={() => inputRef.current?.focus()}
      >
        <label htmlFor="ts-hidden-typing-input" className="sr-only">
          พิมพ์ข้อความตามต้นแบบสำหรับ{langMeta.thaiName}
        </label>
        <input
          id="ts-hidden-typing-input"
          ref={inputRef}
          type="text"
          className="ts-hidden-input"
          value={inputValue}
          onChange={handleInputChange}
          onCompositionStart={handleCompositionStart}
          onCompositionUpdate={handleCompositionUpdate}
          onCompositionEnd={handleCompositionEnd}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onPaste={(e) => e.preventDefault()}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={isFinished}
        />

        {/* Active CJK Word Meaning Bar */}
        {isCjkLesson && activeWordMeta && (
          <div className="ts-cjk-meaning-bar">
            <span className="ts-cjk-meaning-word" lang={langMeta.htmlLang}>
              {activeWordMeta.hanzi}
            </span>
            <span className="ts-cjk-meaning-sep" aria-hidden="true">·</span>
            <span className="ts-cjk-meaning-th">{activeWordMeta.meaning}</span>
            {isCjkIme && composingText && (
              <span className="ts-ime-composing-pill">กำลังพิมพ์: {composingText}</span>
            )}
            {isCjkRoman && wrongKeyHint && (
              <span className="ts-wrong-key-pill">
                กดผิด: <kbd>{wrongKeyHint}</kbd> (ต้องกด <kbd>{nextExpectedChar}</kbd>)
              </span>
            )}
          </div>
        )}

        {/* Mode 1: CJK Romanization (HK Jyutping / CN Pinyin) */}
        {isCjkRoman && lesson.words ? (
          <div className="ts-cjk-words-flow" lang={langMeta.htmlLang}>
            {(() => {
              let runningIdx = 0;
              return lesson.words.map((word, wIdx) => {
                const startUnitIdx = runningIdx;
                const endUnitIdx = startUnitIdx + word.units.length - 1;
                const isWordActive = unitCursor >= startUnitIdx && unitCursor <= endUnitIdx;
                const isWordDone = unitCursor > endUnitIdx;

                return (
                  <div
                    key={`${word.hanzi}-${wIdx}`}
                    className={`ts-cjk-word-card ${isWordActive ? "is-active" : ""} ${isWordDone ? "is-done" : ""}`}
                  >
                    <div className="ts-cjk-units-row">
                      {word.units.map((unit, uIdx) => {
                        const globalIdx = runningIdx++;
                        const isDone = globalIdx < unitCursor;
                        const isCurrent = globalIdx === unitCursor && !isFinished;
                        const targetStr = getUnitRomanTarget(unit, requireTone);

                        return (
                          <span
                            key={`${unit.hanzi}-${uIdx}`}
                            className={`ts-cjk-unit ${isDone ? "is-done" : isCurrent ? "is-current" : "is-pending"}`}
                          >
                            {showRuby && (
                              <span className="ts-cjk-ruby" lang="en">
                                {unit.displayRoman}
                              </span>
                            )}
                            <span className="ts-cjk-hanzi">{unit.hanzi}</span>
                            <span className="ts-cjk-roman-progress" lang="en">
                              {isCurrent ? (
                                <>
                                  <span className="ts-roman-typed">{romanBuffer}</span>
                                  <span className={`ts-roman-next ${wrongKeyHint ? "is-err" : ""}`}>
                                    {targetStr[romanBuffer.length] ?? ""}
                                  </span>
                                  <span className="ts-roman-rest">
                                    {targetStr.slice(romanBuffer.length + 1)}
                                  </span>
                                </>
                              ) : isDone ? (
                                <span className="ts-roman-done">{targetStr}</span>
                              ) : (
                                <span className="ts-roman-muted">
                                  {showRuby ? targetStr : "•".repeat(targetStr.length)}
                                </span>
                              )}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                    <span className="ts-cjk-word-meaning" lang="th">
                      {word.meaning}
                    </span>
                  </div>
                );
              });
            })()}
          </div>
        ) : isCjkIme && lesson.words ? (
          /* Mode 2: CJK Native OS IME */
          <div className="ts-cjk-words-flow" lang={langMeta.htmlLang}>
            {(() => {
              let charIdx = 0;
              return lesson.words.map((word, wIdx) => {
                const startIdx = charIdx;
                const endIdx = startIdx + word.units.length - 1;
                const isWordActive = typedChars.length >= startIdx && typedChars.length <= endIdx;
                const isWordDone = typedChars.length > endIdx;

                return (
                  <div
                    key={`${word.hanzi}-${wIdx}`}
                    className={`ts-cjk-word-card ${isWordActive ? "is-active" : ""} ${isWordDone ? "is-done" : ""}`}
                  >
                    <div className="ts-cjk-units-row">
                      {word.units.map((unit, uIdx) => {
                        const myIdx = charIdx++;
                        let status = "is-pending";
                        if (myIdx < typedChars.length) {
                          status = typedChars[myIdx] === unit.hanzi ? "is-done" : "is-err";
                        } else if (myIdx === typedChars.length && !isFinished) {
                          status = "is-current";
                        }
                        return (
                          <span key={`${unit.hanzi}-${uIdx}`} className={`ts-cjk-unit ${status}`}>
                            {showRuby && (
                              <span className="ts-cjk-ruby" lang="en">
                                {unit.displayRoman}
                              </span>
                            )}
                            <span className="ts-cjk-hanzi">{unit.hanzi}</span>
                          </span>
                        );
                      })}
                    </div>
                    <span className="ts-cjk-word-meaning" lang="th">
                      {word.meaning}
                    </span>
                  </div>
                );
              });
            })()}
          </div>
        ) : (
          /* Mode 3: Direct Character Typing (Thai Kedmanee & English QWERTY) */
          <div className="ts-direct-text" lang={langMeta.htmlLang} aria-label="ข้อความต้นแบบสำหรับฝึกพิมพ์">
            {targetChars.map((ch, idx) => {
              let cls = "ts-char-pending";
              if (idx < typedChars.length) {
                cls = typedChars[idx] === ch ? "ts-char-ok" : "ts-char-err";
              } else if (idx === typedChars.length && !isFinished) {
                cls = "ts-char-current";
              }
              return (
                <span key={idx} className={cls}>
                  {ch}
                </span>
              );
            })}
          </div>
        )}

        {!isFocused && !isFinished && (
          <div className="ts-focus-overlay" aria-hidden="true">
            <span className="ts-focus-prompt-pill">
              <Keyboard size={15} /> คลิกที่นี่เพื่อเริ่มพิมพ์ได้เลย (กด Esc เพื่อพัก)
            </span>
          </div>
        )}
      </div>

      {/* Virtual Keyboard (shown for TH, EN, and HK/CN Romanization; heatmap shown after completion) */}
      {showKeyboard && !isCjkIme && (
        <VirtualKeyboard
          layout={virtualKeyboardLayout}
          expectedChar={nextExpectedChar}
          pressedCodes={pressedCodes}
          isShiftHeld={isShiftHeld}
          heatmapStats={sessionResult ? sessionResult.sessionKeyStats : undefined}
          showFingerGuide={!isFinished}
        />
      )}

      {showKeyboard && isCjkIme && (
        <div className="ts-ime-guide-note">
          <Keyboard size={16} aria-hidden="true" />
          <span>
            โหมด <strong>{langMeta.imeLabel}</strong> เปิดใช้งานอยู่ — ใช้แป้นพิมพ์ IME บนเครื่องของคุณ (เช่น{" "}
            {language === "hk" ? "倉頡 / 速成 / 粵拼" : "拼音 / 五笔"}) พิมพ์อักษรจีนแล้วกด Space/Enter เพื่อยืนยันคำ ระบบจะไม่นับตัวอักษรระหว่างประกอบคำว่าผิด
          </span>
        </div>
      )}
    </div>
  );
}
