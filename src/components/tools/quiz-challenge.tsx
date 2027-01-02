"use client";

import { Play, RotateCcw, Timer, Trophy } from "lucide-react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  applyAnswerRule,
  QUIZ_CATEGORIES,
  QUIZ_LEVELS,
  QUIZ_RULES,
  selectRoundQuestions,
  type LeaderboardEntry,
  type QuizCategory,
  type QuizLevel,
  type QuizQuestion,
} from "@/core/tools/quiz-engine";

const LEADERBOARD_KEY = "kh-quiz-leaderboard-v1";
const LEADERBOARD_EVENT = "kh-quiz-leaderboard-change";

function subscribeLeaderboard(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(LEADERBOARD_EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(LEADERBOARD_EVENT, cb);
  };
}

function getLeaderboardRaw(): string {
  if (typeof window === "undefined") return "[]";
  try {
    return window.localStorage.getItem(LEADERBOARD_KEY) || "[]";
  } catch {
    return "[]";
  }
}

function parseLeaderboard(raw: string): LeaderboardEntry[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LeaderboardEntry[]) : [];
  } catch {
    return [];
  }
}

function saveLeaderboardPerBucket(entries: LeaderboardEntry[]) {
  try {
    // Keep up to 15 entries per (category, level) bucket so one bucket never evicts another
    const byBucket = new Map<string, LeaderboardEntry[]>();
    for (const entry of entries) {
      const key = `${entry.category}:${entry.level}`;
      const list = byBucket.get(key) ?? [];
      list.push(entry);
      byBucket.set(key, list);
    }
    const trimmed: LeaderboardEntry[] = [];
    for (const list of byBucket.values()) {
      list.sort((a, b) => Number(b.won) - Number(a.won) || b.score - a.score || a.elapsedSec - b.elapsedSec);
      trimmed.push(...list.slice(0, 15));
    }
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(trimmed));
    window.dispatchEvent(new Event(LEADERBOARD_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function QuizChallenge() {
  const [category, setCategory] = useState<QuizCategory>("sql");
  const [level, setLevel] = useState<QuizLevel>("easy");
  const [playerName, setPlayerName] = useState("");
  const [phase, setPhase] = useState<"setup" | "playing" | "finished">("setup");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(QUIZ_RULES.roundDurationSec);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [endReason, setEndReason] = useState<"won" | "timeout" | "exhausted">("timeout");
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const rawBoard = useSyncExternalStore(subscribeLeaderboard, getLeaderboardRaw, () => "[]");
  const leaderboard = parseLeaderboard(rawBoard);

  const scoreRef = useRef(0);
  const bestStreakRef = useRef(0);
  const finishedRef = useRef(false);

  const finishRound = useCallback(
    (finalScore: number, finalBestStreak: number, finalElapsed: number, reason: "won" | "timeout" | "exhausted") => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      const didWin = reason === "won";
      setEndReason(reason);
      setElapsedSec(finalElapsed);
      setPhase("finished");

      const entry: LeaderboardEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        playerName: playerName.trim() || "ผู้เล่นไม่ระบุชื่อ",
        category,
        level,
        score: Math.max(finalScore, finalBestStreak),
        elapsedSec: finalElapsed,
        won: didWin,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const nextBoard = [...parseLeaderboard(getLeaderboardRaw()), entry];
      saveLeaderboardPerBucket(nextBoard);
    },
    [category, level, playerName],
  );

  // Pure countdown interval (no side effects inside state updaters)
  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
      setElapsedSec((prev) => Math.min(QUIZ_RULES.roundDurationSec, prev + 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // Handle timeout cleanly in an effect using latest refs
  useEffect(() => {
    if (phase === "playing" && timeLeft === 0) {
      finishRound(scoreRef.current, bestStreakRef.current, QUIZ_RULES.roundDurationSec, "timeout");
    }
  }, [phase, timeLeft, finishRound]);

  function startRound() {
    const deck = selectRoundQuestions(category, level);
    if (deck.length === 0) return;
    finishedRef.current = false;
    scoreRef.current = 0;
    bestStreakRef.current = 0;
    setQuestions(deck);
    setQIdx(0);
    setScore(0);
    setBestStreak(0);
    setTimeLeft(QUIZ_RULES.roundDurationSec);
    setElapsedSec(0);
    setEndReason("timeout");
    setFeedback(null);
    setPhase("playing");
  }

  const answer = useCallback(
    (choiceIndex: number) => {
      const current = questions[qIdx];
      if (!current || phase !== "playing" || finishedRef.current) return;
      const isCorrect = choiceIndex === current.correctIndex;
      const { nextScore, won: reachedTarget } = applyAnswerRule(scoreRef.current, isCorrect);
      scoreRef.current = nextScore;
      const nextBest = Math.max(bestStreakRef.current, nextScore);
      bestStreakRef.current = nextBest;

      setScore(nextScore);
      setBestStreak(nextBest);
      setFeedback({
        ok: isCorrect,
        text: isCorrect
          ? `ถูกต้อง! (+1 คะแนน) — ${current.explanation}`
          : `ผิด! คะแนนถูกรีเซ็ตเป็น 0 — คำตอบที่ถูกคือ "${current.choices[current.correctIndex]}"`,
      });

      const usedSec = Math.max(1, QUIZ_RULES.roundDurationSec - timeLeft);
      if (reachedTarget) {
        finishRound(nextScore, nextBest, usedSec, "won");
        return;
      }

      if (qIdx + 1 >= questions.length) {
        finishRound(nextScore, nextBest, usedSec, "exhausted");
        return;
      }
      setQIdx((prev) => prev + 1);
    },
    [finishRound, phase, qIdx, questions, timeLeft],
  );

  // Keyboard shortcuts 1-4 for fast play
  useEffect(() => {
    if (phase !== "playing") return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx >= 0) {
        e.preventDefault();
        answer(idx);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, answer]);

  const filteredBoard = leaderboard
    .filter((e) => e.category === category && e.level === level)
    .sort((a, b) => Number(b.won) - Number(a.won) || b.score - a.score || a.elapsedSec - b.elapsedSec)
    .slice(0, 10);
  const currentQuestion = questions[qIdx];
  const won = endReason === "won";

  return (
    <div className="tool-workspace">
      {phase === "setup" && (
        <section className="quiz-card">
          <h2>ตั้งค่าก่อนเริ่มรอบ</h2>
          <p className="muted">
            กติกา: เวลา 60 วินาที · ตอบถูก +1 คะแนน · ตอบผิดคะแนนรีเซ็ตเป็น 0 แล้วเล่นต่อ · ครบ 10 คะแนนจบรอบทันที (กดปุ่ม 1–4 บนคีย์บอร์ดเพื่อตอบเร็วได้)
          </p>
          <div className="quiz-setup-grid">
            <label htmlFor="quiz-category">
              หมวดคำถาม
              <select id="quiz-category" value={category} onChange={(e) => setCategory(e.target.value as QuizCategory)}>
                {QUIZ_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </label>
            <label htmlFor="quiz-level">
              ระดับความยาก
              <select id="quiz-level" value={level} onChange={(e) => setLevel(e.target.value as QuizLevel)}>
                {QUIZ_LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
              </select>
            </label>
            <label htmlFor="quiz-player">
              ชื่อผู้เล่น (ไม่บังคับ)
              <input id="quiz-player" value={playerName} onChange={(e) => setPlayerName(e.target.value)} maxLength={40} placeholder="เว้นว่างเพื่อเล่นแบบไม่ระบุชื่อ" />
            </label>
          </div>
          <button type="button" className="primary-button" onClick={startRound} style={{ marginTop: 18 }}>
            <Play size={16} aria-hidden="true" /> เริ่มเกม (60 วินาที)
          </button>
        </section>
      )}

      {phase === "playing" && currentQuestion && (
        <section className="quiz-card">
          <div className="quiz-hud">
            <span className="pill"><Timer size={14} aria-hidden="true" /> เหลือ {timeLeft} วินาที</span>
            <span className="pill"><Trophy size={14} aria-hidden="true" /> คะแนน {score} / {QUIZ_RULES.targetScore}</span>
            <span className="pill">ข้อที่ {qIdx + 1}/{questions.length}</span>
          </div>
          <h2 className="quiz-prompt">{currentQuestion.prompt}</h2>
          <div className="quiz-choices">
            {currentQuestion.choices.map((choice, idx) => (
              <button
                type="button"
                key={`${currentQuestion.id}-${idx}`}
                className="quiz-choice-btn"
                onClick={() => answer(idx)}
              >
                <span className="choice-letter">{String.fromCharCode(65 + idx)}</span>
                <span>{choice}</span>
              </button>
            ))}
          </div>
          {feedback && (
            <p className={`quiz-feedback ${feedback.ok ? "ok" : "err"}`} role="status">
              {feedback.text}
            </p>
          )}
        </section>
      )}

      {phase === "finished" && (
        <section className="quiz-card">
          <span className="eyebrow">
            {won ? "VICTORY · ครบ 10 คะแนน!" : endReason === "exhausted" ? "จบชุดคำถาม" : "หมดเวลา 60 วินาที"}
          </span>
          <h2>
            {won
              ? `ยอดเยี่ยม! ผ่าน ${QUIZ_RULES.targetScore} ข้อใน ${elapsedSec} วินาที`
              : `คะแนนจบเกม: ${score} (ต่อเนื่องสูงสุดในรอบ: ${bestStreak})`}
          </h2>
          <p className="muted">บันทึกผลลงตารางอันดับในเบราว์เซอร์เรียบร้อยแล้ว</p>
          <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            <button type="button" className="primary-button" onClick={startRound}>
              <RotateCcw size={15} aria-hidden="true" /> เล่นรอบใหม่
            </button>
            <button type="button" className="secondary-button" onClick={() => setPhase("setup")}>
              เปลี่ยนหมวด / ระดับ
            </button>
          </div>
        </section>
      )}

      <section className="quiz-leaderboard">
        <h3><Trophy size={16} aria-hidden="true" /> ตารางอันดับ ({QUIZ_CATEGORIES.find((c) => c.id === category)?.label} · {level})</h3>
        {filteredBoard.length === 0 ? (
          <p className="muted">ยังไม่มีสถิติในหมวดและระดับนี้ — เล่นรอบแรกเพื่อบันทึกสถิติ!</p>
        ) : (
          <div className="article-table-wrap" role="region" aria-label="ตารางอันดับคะแนน" tabIndex={0}>
            <table className="article-table">
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">ผู้เล่น</th>
                  <th scope="col">คะแนนสูงสุด</th>
                  <th scope="col">เวลา</th>
                  <th scope="col">สถานะ</th>
                </tr>
              </thead>
              <tbody>
                {filteredBoard.map((row, idx) => (
                  <tr key={row.id}>
                    <td>{idx + 1}</td>
                    <td><strong>{row.playerName}</strong></td>
                    <td>{row.score} / {QUIZ_RULES.targetScore}</td>
                    <td>{row.elapsedSec} วินาที</td>
                    <td>{row.won ? "ชนะครบ 10" : row.elapsedSec >= QUIZ_RULES.roundDurationSec ? "หมดเวลา" : "จบชุดคำถาม"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
