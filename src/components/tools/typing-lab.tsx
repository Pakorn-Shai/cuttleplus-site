"use client";

import { Keyboard, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

interface TypingLesson {
  id: string;
  label: string;
  category: string;
  text: string;
}

const LESSONS: TypingLesson[] = [
  {
    id: "th-home",
    label: "ภาษาไทย — แป้นเหย้าและคำพื้นฐาน",
    category: "Thai Typing Lab",
    text: "ฟหกด ่าสว กา ตา นา มา หา ดา สด ใส ใจ ดี มี ความ สุข ทุก วัน การ ฝึก พิมพ์ สัมผัส ช่วย ให้ ทำ งาน ได้ เร็ว และ แม่น ยำ มาก ขึ้น",
  },
  {
    id: "th-article",
    label: "ภาษาไทย — บทความความรู้ทั่วไป",
    category: "Thai Typing Lab",
    text: "การจดบันทึกความรู้ที่ดีควรอ่านกลับมาเข้าใจได้ง่าย มีตัวอย่างที่นำไปใช้ได้จริง และจัดเรียงเนื้อหาเป็นลำดับขั้นตอนอย่างชัดเจน",
  },
  {
    id: "en-tech",
    label: "English — Data & Web Development",
    category: "English Practice",
    text: "Clean data pipelines turn raw tables into reliable insights. Good documentation saves hours for your future self.",
  },
  {
    id: "code-sql",
    label: "Code — SQL & Python Snippets",
    category: "Code Typing",
    text: "SELECT customer_id, SUM(amount) AS total_sales FROM orders WHERE status = 'paid' GROUP BY customer_id ORDER BY total_sales DESC;",
  },
];

export function TypingLab() {
  const [lessonId, setLessonId] = useState(LESSONS[0].id);
  const [input, setInput] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const [now, setNow] = useState<number>(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const lesson = useMemo(() => LESSONS.find((l) => l.id === lessonId) ?? LESSONS[0], [lessonId]);

  useEffect(() => {
    if (!startedAt || finishedAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [startedAt, finishedAt]);

  function reset(nextLessonId = lessonId) {
    setLessonId(nextLessonId);
    setInput("");
    setStartedAt(null);
    setFinishedAt(null);
    inputRef.current?.focus();
  }

  function handleInput(value: string) {
    if (finishedAt) return;
    const ts = Date.now();
    if (!startedAt && value.length > 0) {
      setStartedAt(ts);
      setNow(ts);
    }
    setInput(value);
    if (value.length >= lesson.text.length) {
      setFinishedAt(ts);
      setNow(ts);
    }
  }

  const targetChars = Array.from(lesson.text);
  const typedChars = Array.from(input);
  let correctCount = 0;
  typedChars.forEach((ch, idx) => {
    if (ch === targetChars[idx]) correctCount++;
  });

  const elapsedSec = startedAt ? Math.max(0.5, ((finishedAt ?? now) - startedAt) / 1000) : 0;
  const accuracy = typedChars.length > 0 ? Math.round((correctCount / typedChars.length) * 100) : 100;
  const cpm = elapsedSec > 0 ? Math.round((correctCount / elapsedSec) * 60) : 0;
  const wpm = Math.round(cpm / 5);
  const progress = Math.min(100, Math.round((typedChars.length / Math.max(1, targetChars.length)) * 100));

  return (
    <div className="tool-workspace">
      <div className="tool-controls-bar">
        <label>
          เลือกบทฝึกพิมพ์
          <select value={lessonId} onChange={(e) => reset(e.target.value)}>
            {LESSONS.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>
        </label>
        <button type="button" className="secondary-button" onClick={() => reset()}>
          <RotateCcw size={15} /> เริ่มใหม่
        </button>
      </div>

      <div className="tool-metrics-grid">
        <div className="tool-metric"><strong>{wpm}</strong><span>WPM (คำ/นาที)</span></div>
        <div className="tool-metric"><strong>{cpm}</strong><span>CPM (ตัวอักษร/นาที)</span></div>
        <div className="tool-metric"><strong>{accuracy}%</strong><span>ความแม่นยำ</span></div>
        <div className="tool-metric"><strong>{progress}%</strong><span>ความคืบหน้า</span></div>
      </div>

      <div className="typing-prompt-box" aria-label="ข้อความต้นแบบสำหรับฝึกพิมพ์">
        {targetChars.map((ch, idx) => {
          let cls = "char-pending";
          if (idx < typedChars.length) {
            cls = typedChars[idx] === ch ? "char-ok" : "char-err";
          } else if (idx === typedChars.length) {
            cls = "char-current";
          }
          return <span key={idx} className={cls}>{ch}</span>;
        })}
      </div>

      <label className="typing-input-wrap">
        <span className="sr-only">พิมพ์ข้อความตามต้นแบบด้านบน</span>
        <textarea
          ref={inputRef}
          rows={4}
          value={input}
          onChange={(e) => handleInput(e.target.value)}
          placeholder="เริ่มพิมพ์ข้อความด้านบนที่นี่ เวลาจะเริ่มนับทันทีเมื่อกดคีย์แรก..."
          spellCheck={false}
          autoComplete="off"
        />
      </label>

      {finishedAt && (
        <div className="tool-result-banner" role="status">
          <strong><Keyboard size={16} /> ฝึกพิมพ์ครบชุดแล้ว!</strong>
          <p>ความเร็ว {wpm} WPM ({cpm} CPM) · ความแม่นยำ {accuracy}% · ใช้เวลา {elapsedSec.toFixed(1)} วินาที</p>
          <button type="button" className="primary-button" onClick={() => reset()}>ฝึกซ้ำอีกครั้ง</button>
        </div>
      )}

      <div className="tool-subcards">
        <article className="tool-subcard">
          <span className="pill">Thai Typing Lab</span>
          <h3>ต่อยอดจากโปรเจกต์ Thai Typing Lab</h3>
          <p>โหมดฝึกพิมพ์ภาษาไทยแป้นเกดมณีและบทความจริง พร้อมรองรับการเชื่อมไปยังแอป Thai Typing Lab เต็มรูปแบบ</p>
        </article>
        <article className="tool-subcard">
          <span className="pill">Planned · เร็ว ๆ นี้</span>
          <h3>Cantonese Typing Trainer</h3>
          <p>เครื่องมือฝึกพิมพ์ภาษากวางตุ้ง (Jyutping / Input guidance) ที่วางแผนไว้เป็นเครื่องมือถัดไปในกลุ่ม Typing Tools</p>
        </article>
      </div>
    </div>
  );
}
