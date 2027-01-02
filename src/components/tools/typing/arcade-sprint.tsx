"use client";

import { Flame, Play, RotateCcw, Timer, Trophy, Zap } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ARCADE_WORDS_BY_LANGUAGE } from "@/core/tools/typing/curriculums";
import { LANGUAGE_MAP } from "@/core/tools/typing/layouts";
import type { ArcadeWordItem, CjkInputMode, LanguageId } from "@/core/tools/typing/types";

interface ArcadeSprintProps {
  language: LanguageId;
  cjkInputMode: CjkInputMode;
  showRuby: boolean;
  bestScore: number;
  onFinishScore: (score: number) => void;
}

const ROUND_SECONDS = 60;

function pickNextWord(pool: ArcadeWordItem[], excludeDisplay?: string): ArcadeWordItem {
  if (pool.length <= 1) return pool[0];
  let candidate = pool[Math.floor(Math.random() * pool.length)];
  for (let i = 0; i < 4 && candidate.display === excludeDisplay; i++) {
    candidate = pool[Math.floor(Math.random() * pool.length)];
  }
  return candidate;
}

function buildInitialQueue(pool: ArcadeWordItem[]): ArcadeWordItem[] {
  const first = pickNextWord(pool);
  const second = pickNextWord(pool, first.display);
  const third = pickNextWord(pool, second.display);
  return [first, second, third];
}

export function ArcadeSprint({
  language,
  cjkInputMode,
  showRuby,
  bestScore,
  onFinishScore,
}: ArcadeSprintProps) {
  const pool = ARCADE_WORDS_BY_LANGUAGE[language];
  const langMeta = LANGUAGE_MAP[language];
  const isCjkIme = langMeta.supportsCjkModes && cjkInputMode === "ime";

  const [status, setStatus] = useState<"idle" | "playing" | "done">("idle");
  const [queue, setQueue] = useState<ArcadeWordItem[]>(() => buildInitialQueue(pool));
  const [input, setInput] = useState("");
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [maxStreak, setMaxStreak] = useState(0);
  const [wordsCleared, setWordsCleared] = useState(0);
  const [bonusFlash, setBonusFlash] = useState(false);

  const isComposingRef = useRef(false);
  const skipNextChangeRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const focusTimerRef = useRef<number | null>(null);
  const bonusTimerRef = useRef<number | null>(null);
  const scoreRef = useRef(0);
  const timeLeftRef = useRef(ROUND_SECONDS);
  const reportedRef = useRef(false);
  const onFinishScoreRef = useRef(onFinishScore);

  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  useEffect(() => {
    onFinishScoreRef.current = onFinishScore;
  }, [onFinishScore]);

  useEffect(() => {
    return () => {
      if (focusTimerRef.current) window.clearTimeout(focusTimerRef.current);
      if (bonusTimerRef.current) window.clearTimeout(bonusTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (status !== "playing") return;
    const id = window.setInterval(() => {
      const next = Math.max(0, timeLeftRef.current - 1);
      timeLeftRef.current = next;
      setTimeLeft(next);
      if (next === 0) {
        window.clearInterval(id);
        setStatus("done");
        if (!reportedRef.current) {
          reportedRef.current = true;
          onFinishScoreRef.current(scoreRef.current);
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  const multiplier = useMemo(() => {
    if (streak >= 20) return 4;
    if (streak >= 12) return 3;
    if (streak >= 5) return 2;
    return 1;
  }, [streak]);

  const activeWord = queue[0];

  function startRound() {
    reportedRef.current = false;
    scoreRef.current = 0;
    timeLeftRef.current = ROUND_SECONDS;
    setQueue(buildInitialQueue(pool));
    setInput("");
    setTimeLeft(ROUND_SECONDS);
    setScore(0);
    setStreak(0);
    setMaxStreak(0);
    setWordsCleared(0);
    setBonusFlash(false);
    setStatus("playing");
    if (focusTimerRef.current) window.clearTimeout(focusTimerRef.current);
    focusTimerRef.current = window.setTimeout(() => inputRef.current?.focus(), 20);
  }

  function evaluateWord(rawValue: string) {
    if (status !== "playing" || !activeWord) return;
    const trimmed = rawValue.trim();

    const acceptedTargets = isCjkIme
      ? [activeWord.imeInput ?? activeWord.display]
      : [activeWord.input, ...(activeWord.altInputs ?? [])].map((s) => s.toLowerCase());

    const normalized = isCjkIme ? trimmed : trimmed.toLowerCase();
    const matched = acceptedTargets.includes(normalized);

    if (matched) {
      const nextStreak = streak + 1;
      const nextMaxStreak = Math.max(maxStreak, nextStreak);
      const nextMult = nextStreak >= 20 ? 4 : nextStreak >= 12 ? 3 : nextStreak >= 5 ? 2 : 1;
      const points = 10 * nextMult;

      setScore((prev) => prev + points);
      setStreak(nextStreak);
      setMaxStreak(nextMaxStreak);
      setWordsCleared((prev) => prev + 1);
      setInput("");

      // Every 5 consecutive words grants +1s bonus time
      if (nextStreak % 5 === 0) {
        timeLeftRef.current = Math.min(ROUND_SECONDS, timeLeftRef.current + 1);
        setTimeLeft(timeLeftRef.current);
        setBonusFlash(true);
        if (bonusTimerRef.current) window.clearTimeout(bonusTimerRef.current);
        bonusTimerRef.current = window.setTimeout(() => setBonusFlash(false), 600);
      }

      setQueue((prev) => {
        const [, second, third] = prev;
        const nextThird = pickNextWord(pool, third?.display);
        return [second, third, nextThird];
      });
    } else {
      setInput(rawValue);
    }
  }

  function handleSkip() {
    if (status !== "playing") return;
    setStreak(0);
    setInput("");
    setQueue((prev) => {
      const [, second, third] = prev;
      const nextThird = pickNextWord(pool, third?.display);
      return [second, third, nextThird];
    });
    inputRef.current?.focus();
  }

  const targetHint = isCjkIme ? activeWord.imeInput ?? activeWord.display : activeWord.input;
  const isTypingWrong =
    !isCjkIme &&
    input.length > 0 &&
    ![activeWord.input, ...(activeWord.altInputs ?? [])].some((t) =>
      t.toLowerCase().startsWith(input.trim().toLowerCase()),
    );

  return (
    <section className="ts-arcade-panel" aria-label="มินิเกมพิมพ์เร็ว 60 วินาที">
      <div className="ts-arcade-hud">
        <div className="ts-hud-metric">
          <strong>
            <Timer size={16} aria-hidden="true" /> {timeLeft}s
          </strong>
          <span>เวลาที่เหลือ {bonusFlash ? "+1s!" : ""}</span>
        </div>
        <div className="ts-hud-metric">
          <strong>{score}</strong>
          <span>คะแนน</span>
        </div>
        <div className={`ts-hud-metric ts-hud-combo ${multiplier > 1 ? "is-hot" : ""}`}>
          <strong>
            <Flame size={16} aria-hidden="true" /> ×{multiplier}
          </strong>
          <span>Combo ({streak})</span>
        </div>
        <div className="ts-hud-metric">
          <strong>
            <Trophy size={15} aria-hidden="true" /> {Math.max(bestScore, score)}
          </strong>
          <span>สถิติสูงสุด</span>
        </div>
      </div>

      <div className="ts-progress-track" aria-hidden="true">
        <div
          className="ts-progress-fill"
          style={{ transform: `scaleX(${Math.max(0, timeLeft / ROUND_SECONDS)})` }}
        />
      </div>

      {status === "idle" && (
        <div className="ts-arcade-splash">
          <span className="pill">
            <Zap size={13} aria-hidden="true" /> 60s Combo Rush · {langMeta.thaiName}
          </span>
          <h3>ท้าดวลพิมพ์คำศัพท์ต่อเนื่อง 60 วินาที</h3>
          <p>
            พิมพ์คำที่ปรากฏให้ครบเพื่อเก็บคะแนน สะสม Combo ครบ 5 / 12 / 20 คำ รับตัวคูณ{" "}
            <strong>×2 / ×3 / ×4</strong> และต่อเวลาโบนัส <strong>+1 วินาที</strong> ทุก 5 คำติดกัน
          </p>
          <button type="button" className="primary-button ts-pressable" onClick={startRound}>
            <Play size={16} aria-hidden="true" /> เริ่มจับเวลา 60 วินาที
          </button>
        </div>
      )}

      {status === "playing" && activeWord && (
        <div className="ts-arcade-stage">
          <div className="ts-arcade-conveyor" aria-live="polite">
            <div className="ts-arcade-word-active" lang={langMeta.htmlLang}>
              {showRuby && activeWord.ruby && (
                <span className="ts-arcade-ruby" lang="en">
                  {activeWord.ruby}
                </span>
              )}
              <strong className="ts-arcade-main-word">{activeWord.display}</strong>
              {activeWord.meaning && (
                <span className="ts-arcade-meaning" lang="th">
                  {activeWord.meaning}
                </span>
              )}
            </div>

            <div className="ts-arcade-upcoming" aria-label="คำถัดไป">
              {queue.slice(1).map((item, idx) => (
                <div className="ts-arcade-next-chip" key={`${item.display}-${idx}`} lang={langMeta.htmlLang}>
                  <span>{item.display}</span>
                  {showRuby && item.ruby && <small lang="en">{item.ruby}</small>}
                </div>
              ))}
            </div>
          </div>

          <div className="ts-arcade-input-row">
            <label htmlFor="ts-arcade-input" className="sr-only">
              พิมพ์คำเป้าหมายในมินิเกม
            </label>
            <input
              id="ts-arcade-input"
              ref={inputRef}
              type="text"
              className={`ts-arcade-input ${isTypingWrong ? "is-err" : ""}`}
              value={input}
              onChange={(e) => {
                const v = e.target.value;
                if (skipNextChangeRef.current) {
                  skipNextChangeRef.current = false;
                  return;
                }
                if (isComposingRef.current) {
                  setInput(v);
                  return;
                }
                evaluateWord(v);
              }}
              onCompositionStart={() => {
                isComposingRef.current = true;
                skipNextChangeRef.current = false;
              }}
              onCompositionEnd={(e) => {
                isComposingRef.current = false;
                skipNextChangeRef.current = true;
                evaluateWord(e.currentTarget.value);
              }}
              onKeyDown={(e) => {
                if (e.nativeEvent.isComposing || isComposingRef.current) return;
                if (e.key === "Escape") handleSkip();
              }}
              placeholder={
                isCjkIme
                  ? `พิมพ์ด้วย IME: ${targetHint}`
                  : `พิมพ์ "${targetHint}"`
              }
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
            />
            <button
              type="button"
              className="secondary-button ts-pressable"
              onClick={handleSkip}
            >
              ข้ามคำ (Esc)
            </button>
          </div>
        </div>
      )}

      {status === "done" && (
        <div className="ts-result-card" role="status" aria-live="polite">
          <div className="ts-result-header">
            <div className="ts-result-title-group">
              <span className="ts-new-best-pill">
                <Trophy size={13} aria-hidden="true" /> หมดเวลา 60 วินาที!
              </span>
              <h3>ทำคะแนนได้ {score} คะแนน</h3>
            </div>
          </div>

          <div className="ts-result-stats">
            <div className="ts-result-stat">
              <strong>{score}</strong>
              <span>คะแนนรวม</span>
            </div>
            <div className="ts-result-stat">
              <strong>{wordsCleared}</strong>
              <span>คำที่พิมพ์สำเร็จ</span>
            </div>
            <div className="ts-result-stat">
              <strong>{maxStreak}×</strong>
              <span>Combo สูงสุด</span>
            </div>
            <div className="ts-result-stat">
              <strong>{Math.max(bestScore, score)}</strong>
              <span>สถิติสูงสุด</span>
            </div>
          </div>

          <div className="ts-result-actions">
            <button type="button" className="primary-button ts-pressable" onClick={startRound}>
              <RotateCcw size={15} aria-hidden="true" /> เล่นรอบใหม่อีกครั้ง
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
