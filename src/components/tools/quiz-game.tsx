"use client";

import { useEffect, useRef, useState } from "react";
import { Timer } from "lucide-react";
import { answerQuestion, arrangeQuestions, expireRound, loadScores, quizCategories, quizLevels, roundLength, saveScore, startRound, winningScore } from "@/core/tools/quiz";
import type { Category, Level, QuizQuestion, QuizRound, Score } from "@/core/tools/quiz";

export function QuizGame() {
  const [category, setCategory] = useState<Category>("math");
  const [level, setLevel] = useState<Level>("foundation");
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [round, setRound] = useState<QuizRound>();
  const [seconds, setSeconds] = useState(60);
  const [scores, setScores] = useState<Score[]>([]);
  const [feedback, setFeedback] = useState("");
  const current = useRef<QuizRound | undefined>(undefined);
  const headline = useRef<HTMLHeadingElement>(null);
  const playing = round?.status === "playing";

  useEffect(() => {
    const id = setTimeout(() => setScores(loadScores(category, level)), 0);
    return () => clearTimeout(id);
  }, [category, level]);

  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => {
      const active = current.current;
      if (!active || active.status !== "playing") return;
      const now = performance.now();
      const next = expireRound(active, now);
      setSeconds(Math.max(0, Math.ceil((roundLength - (now - active.started)) / 1000)));
      if (next === active) return;
      current.current = next;
      setRound(next);
      setScores(saveScore(category, level, { score: next.score, elapsed: next.elapsed }));
    }, 100);
    return () => clearInterval(interval);
  }, [playing, category, level]);

  useEffect(() => { if (round) headline.current?.focus(); }, [round]);

  function begin() {
    const active = startRound(performance.now());
    current.current = active;
    setQuestions(arrangeQuestions(category, level));
    setFeedback("");
    setSeconds(60);
    setRound(active);
  }

  function submit(choice: string, index: number, now: number) {
    const active = current.current;
    if (!active || active.questionIndex !== index || active.status !== "playing") return;
    const next = answerQuestion(active, questions, choice, now);
    current.current = next;
    setRound(next);
    if (next.status === "time") setSeconds(0);
    setFeedback(next.status === "time" ? "" : questions[index].answer === choice ? "ตอบถูก" : "ตอบผิด คะแนนกลับเป็น 0");
    if (next.status !== "playing") setScores(saveScore(category, level, { score: next.score, elapsed: next.elapsed }));
  }

  const question = playing && round ? questions[round.questionIndex] : undefined;
  return <div className="tool-workspace">
    <section className="tool-panel">
      <form className="tool-options" onSubmit={(event) => { event.preventDefault(); begin(); }}>
        <label className="tool-field">หมวดคำถาม<select disabled={playing} value={category} onChange={(event) => { setCategory(event.target.value as Category); setRound(undefined); setFeedback(""); }}>{Object.entries(quizCategories).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        <label className="tool-field">ระดับ<select disabled={playing} value={level} onChange={(event) => { setLevel(event.target.value as Level); setRound(undefined); setFeedback(""); }}>{Object.entries(quizLevels).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
        {!playing && <button className="primary-button" type="submit">{round ? "เล่นอีกรอบ" : "เริ่มเล่น"}</button>}
      </form>
      {round && <div className="quiz-round">
        <div className="quiz-status"><span><Timer size={17} aria-hidden="true" /> {seconds} วินาที</span><strong>{round.score} / {winningScore} คะแนน</strong></div>
        {question ? <><h2 ref={headline} tabIndex={-1}>{question.prompt}</h2>
          <div className="quiz-choices">{question.choices.map((choice) => <button type="button" className="secondary-button" key={choice} onClick={(event) => submit(choice, round.questionIndex, event.timeStamp)}>{choice}</button>)}</div>
        </> : <h2 ref={headline} tabIndex={-1}>{round.status === "won" ? "ครบ 10 คะแนน" : round.status === "time" ? "หมดเวลา" : "ตอบครบทุกคำถามแล้ว กำลังรอหมดเวลา"}</h2>}
        <p role="status">{feedback}</p>
      </div>}
    </section>
    <section className="tool-panel"><h2>คะแนนในเครื่อง</h2><p>{quizCategories[category]} · {quizLevels[level]}</p>
      {scores.length > 0 ? <table className="score-table"><thead><tr><th scope="col">อันดับ</th><th scope="col">คะแนน</th><th scope="col">เวลา</th></tr></thead><tbody>{scores.map((score, index) => <tr key={`${score.playedAt}-${index}`}><td>{index + 1}</td><td>{score.score}</td><td>{(score.elapsed / 1000).toFixed(1)} วินาที</td></tr>)}</tbody></table> : <p>ยังไม่มีคะแนนสำหรับหมวดและระดับนี้</p>}
    </section>
  </div>;
}
