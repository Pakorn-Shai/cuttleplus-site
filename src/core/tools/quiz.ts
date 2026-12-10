import { shuffle } from "./random";

export const roundLength = 60_000;
export const winningScore = 10;

export type QuizQuestion = { id: string; prompt: string; answer: string; choices: string[] };
export type Category = "math" | "logic";
export type Level = "foundation" | "challenge";

export const quizCategories = { math: "คณิตศาสตร์", logic: "รูปแบบและตรรกะ" } as const;
export const quizLevels = { foundation: "พื้นฐาน", challenge: "ท้าทาย" } as const;

export function questionBank(category: Category, level: Level): QuizQuestion[] {
  const challenge = level === "challenge";
  return Array.from({ length: 24 }, (_, index) => {
    const start = index + 3;
    const step = index % 7 + 2;
    const answer = category === "math" ? challenge ? start * step : start + step :
      challenge ? start + step * 4 + 6 : start + step * 4;
    const prompt = category === "math" ? `${start} ${challenge ? "×" : "+"} ${step} = ?` :
      challenge ? `จำนวนถัดไปคืออะไร: ${start}, ${start + step}, ${start + step * 2 + 1}, ${start + step * 3 + 3}, …` :
        `จำนวนถัดไปคืออะไร: ${start}, ${start + step}, ${start + step * 2}, ${start + step * 3}, …`;
    return { id: `${category}-${level}-${index}`, prompt, answer: String(answer), choices: [answer, answer + 1, answer - step, answer + step].map(String) };
  });
}

export function arrangeQuestions(category: Category, level: Level) {
  return shuffle(questionBank(category, level)).map((question) => ({ ...question, choices: shuffle(question.choices) }));
}

export type QuizRound = {
  started: number;
  score: number;
  questionIndex: number;
  status: "playing" | "time" | "won";
  elapsed: number;
};

export function startRound(now: number): QuizRound {
  return { started: now, score: 0, questionIndex: 0, status: "playing", elapsed: 0 };
}

export function expireRound(round: QuizRound, now: number): QuizRound {
  return round.status === "playing" && now - round.started >= roundLength ? { ...round, status: "time", elapsed: roundLength } : round;
}

export function answerQuestion(round: QuizRound, questions: readonly QuizQuestion[], answer: string, now: number): QuizRound {
  const current = expireRound(round, now);
  if (current.status !== "playing") return current;
  const question = questions[current.questionIndex];
  if (!question || !question.choices.includes(answer)) return current;
  const score = question.answer === answer ? current.score + 1 : 0;
  const nextIndex = current.questionIndex + 1;
  const status = score === winningScore ? "won" : "playing";
  return { ...current, score, status, questionIndex: nextIndex, elapsed: Math.max(0, now - current.started) };
}

export type Score = { score: number; elapsed: number; playedAt: number };
const key = (category: Category, level: Level) => `kh-quiz-v1:${category}:${level}`;
function isScore(value: unknown): value is Score {
  if (!value || typeof value !== "object") return false;
  const score = value as Score;
  return Number.isInteger(score.score) && score.score >= 0 && score.score <= winningScore &&
    Number.isFinite(score.elapsed) && score.elapsed >= 0 && score.elapsed <= roundLength && Number.isFinite(score.playedAt);
}

export function loadScores(category: Category, level: Level): Score[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key(category, level)) ?? "[]");
    return Array.isArray(value) ? value.filter(isScore).slice(0, 10) : [];
  } catch { return []; }
}

export function saveScore(category: Category, level: Level, result: Pick<Score, "score" | "elapsed">) {
  const score = { ...result, playedAt: Date.now() };
  const scores = [...loadScores(category, level), score].sort((a, b) => b.score - a.score || a.elapsed - b.elapsed || a.playedAt - b.playedAt).slice(0, 10);
  try { localStorage.setItem(key(category, level), JSON.stringify(scores)); } catch {}
  return scores;
}
