"use client";

import { Play, RotateCcw, Timer, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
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

function loadLeaderboard(): LeaderboardEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_KEY);
    return raw ? (JSON.parse(raw) as LeaderboardEntry[]) : [];
  } catch {
    return [];
  }
}

function saveLeaderboard(entries: LeaderboardEntry[]) {
  try {
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(entries.slice(0, 50)));
  } catch {}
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
  const [won, setWon] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => loadLeaderboard());

  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          finishRound(score, QUIZ_RULES.roundDurationSec, false);
          return 0;
        }
        return prev - 1;
      });
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function finishRound(finalScore: number, finalElapsed: number, didWin: boolean) {
    setWon(didWin);
    setElapsedSec(finalElapsed);
    setPhase("finished");
    const entry: LeaderboardEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      playerName: playerName.trim() || "ผู้เล่นไม่ระบุชื่อ",
      category,
      level,
      score: Math.max(finalScore, bestStreak),
      elapsedSec: finalElapsed,
      won: didWin,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const nextBoard = [...loadLeaderboard(), entry].sort(
      (a, b) => Number(b.won) - Number(a.won) || b.score - a.score || a.elapsedSec - b.elapsedSec,
    );
    saveLeaderboard(nextBoard);
    setLeaderboard(nextBoard);
  }

  function startRound() {
    const deck = selectRoundQuestions(category, level);
    setQuestions(deck);
    setQIdx(0);
    setScore(0);
    setBestStreak(0);
    setTimeLeft(QUIZ_RULES.roundDurationSec);
    setElapsedSec(0);
    setWon(false);
    setFeedback(null);
    setPhase("playing");
  }

  function answer(choiceIndex: number) {
    const current = questions[qIdx];
    if (!current || phase !== "playing") return;
    const isCorrect = choiceIndex === current.correctIndex;
    const { nextScore, won: reachedTarget } = applyAnswerRule(score, isCorrect);
    setScore(nextScore);
    if (nextScore > bestStreak) setBestStreak(nextScore);
    setFeedback({
      ok: isCorrect,
      text: isCorrect
        ? `ถูกต้อง! (+1 คะแนน) — ${current.explanation}`
        : `ผิด! คะแนนถูกรีเซ็ตเป็น 0 — คำตอบที่ถูกคือ "${current.choices[current.correctIndex]}"`,
    });

    if (reachedTarget) {
      finishRound(nextScore, Math.max(1, QUIZ_RULES.roundDurationSec - timeLeft), true);
      return;
    }

    if (qIdx + 1 >= questions.length) {
      finishRound(nextScore, Math.max(1, QUIZ_RULES.roundDurationSec - timeLeft), false);
      return;
    }
    setQIdx((prev) => prev + 1);
  }

  const filteredBoard = leaderboard.filter((e) => e.category === category && e.level === level).slice(0, 10);
  const currentQuestion = questions[qIdx];

  return (
    <div className="tool-workspace">
      {phase === "setup" && (
        <section className="quiz-card">
          <h2>ตั้งค่าก่อนเริ่มรอบ</h2>
          <p className="muted">
            กติกา: เวลา 60 วินาที · ตอบถูก +1 คะแนน · ตอบผิดคะแนนรีเซ็ตเป็น 0 แล้วเล่นต่อ · ครบ 10 คะแนนจบรอบทันที (คำถามไม่ซ้ำในรอบเดียว)
          </p>
          <div className="quiz-setup-grid">
            <label>
              หมวดคำถาม
              <select value={category} onChange={(e) => setCategory(e.target.value as QuizCategory)}>
                {QUIZ_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </label>
            <label>
              ระดับความยาก
              <select value={level} onChange={(e) => setLevel(e.target.value as QuizLevel)}>
                {QUIZ_LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
              </select>
            </label>
            <label>
              ชื่อผู้เล่น (ไม่บังคับ)
              <input value={playerName} onChange={(e) => setPlayerName(e.target.value)} maxLength={40} placeholder="เว้นว่างเพื่อเล่นแบบไม่ระบุชื่อ" />
            </label>
          </div>
          <button type="button" className="primary-button" onClick={startRound} style={{ marginTop: 18 }}>
            <Play size={16} /> เริ่มเกม (60 วินาที)
          </button>
        </section>
      )}

      {phase === "playing" && currentQuestion && (
        <section className="quiz-card">
          <div className="quiz-hud">
            <span className="pill"><Timer size={14} /> เหลือ {timeLeft} วินาที</span>
            <span className="pill"><Trophy size={14} /> คะแนน {score} / {QUIZ_RULES.targetScore}</span>
            <span className="pill">ข้อที่ {qIdx + 1}/{questions.length}</span>
          </div>
          <h2 className="quiz-prompt">{currentQuestion.prompt}</h2>
          <div className="quiz-choices">
            {currentQuestion.choices.map((choice, idx) => (
              <button type="button" key={choice} className="quiz-choice-btn" onClick={() => answer(idx)}>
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
          <span className="eyebrow">{won ? "VICTORY · ครบ 10 คะแนน!" : "หมดเวลา / จบชุดคำถาม"}</span>
          <h2>{won ? `ยอดเยี่ยม! ผ่าน ${QUIZ_RULES.targetScore} ข้อใน ${elapsedSec} วินาที` : `คะแนนจบเกม: ${score} (สูงสุดในรอบ: ${bestStreak})`}</h2>
          <p className="muted">บันทึกผลลงตารางอันดับในเบราว์เซอร์เรียบร้อยแล้ว</p>
          <div style={{ display: "flex", gap: 10, marginTop: 16, flexWrap: "wrap" }}>
            <button type="button" className="primary-button" onClick={startRound}><RotateCcw size={15} /> เล่นรอบใหม่</button>
            <button type="button" className="secondary-button" onClick={() => setPhase("setup")}>เปลี่ยนหมวด / ระดับ</button>
          </div>
        </section>
      )}

      {/* Leaderboard for selected Category + Level */}
      <section className="quiz-leaderboard">
        <h3><Trophy size={16} /> ตารางอันดับ ({QUIZ_CATEGORIES.find((c) => c.id === category)?.label} · {level})</h3>
        {filteredBoard.length === 0 ? (
          <p className="muted">ยังไม่มีสถิติในหมวดและระดับนี้ — เล่นรอบแรกเพื่อบันทึกสถิติ!</p>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr><th>#</th><th>ผู้เล่น</th><th>คะแนน</th><th>เวลา</th><th>สถานะ</th></tr>
              </thead>
              <tbody>
                {filteredBoard.map((row, idx) => (
                  <tr key={row.id}>
                    <td>{idx + 1}</td>
                    <td><strong>{row.playerName}</strong></td>
                    <td>{row.score} / {QUIZ_RULES.targetScore}</td>
                    <td>{row.elapsedSec} วินาที</td>
                    <td>{row.won ? "ชนะครบ 10" : "หมดเวลา"}</td>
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
