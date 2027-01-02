"use client";

import { ArrowRight, Flame, RotateCcw, Sparkles, Star, Wrench } from "lucide-react";
import { getWeakKeys } from "@/core/tools/typing/engine";
import type { SessionResult } from "@/core/tools/typing/types";

interface ResultSummaryProps {
  result: SessionResult;
  hasNextLesson: boolean;
  onRetry: () => void;
  onNextLesson: () => void;
  onStartWeakDrill?: () => void;
}

export function ResultSummary({
  result,
  hasNextLesson,
  onRetry,
  onNextLesson,
  onStartWeakDrill,
}: ResultSummaryProps) {
  const weakKeys = getWeakKeys(result.sessionKeyStats, 5);

  const headline =
    result.stars === 3
      ? "ยอดเยี่ยม! คว้าครบ 3 ดาว"
      : result.stars === 2
        ? "ทำได้ดีมาก! ใกล้ 3 ดาวแล้ว"
        : result.stars === 1
          ? "ผ่านด่านแล้ว ลองเร่งจังหวะอีกนิด"
          : "ฝึกครบแล้ว เน้นความแม่นยำอีกนิดนะ";

  return (
    <div className="ts-result-card" role="status" aria-live="polite">
      <div className="ts-result-header">
        <div className="ts-result-stars" aria-label={`ได้ ${result.stars} จาก 3 ดาว`}>
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`ts-result-star ${n <= result.stars ? "is-earned" : "is-muted"}`}
              style={{ animationDelay: `${(n - 1) * 70}ms` }}
            >
              <Star size={28} fill={n <= result.stars ? "currentColor" : "none"} aria-hidden="true" />
            </span>
          ))}
        </div>

        <div className="ts-result-title-group">
          <div className="ts-result-badges">
            {result.isNewBestWpm && result.wpm > 0 && (
              <span className="ts-new-best-pill">
                <Sparkles size={12} aria-hidden="true" /> สถิติใหม่!
              </span>
            )}
            {result.maxCombo >= 15 && (
              <span className="ts-combo-pill">
                <Flame size={12} aria-hidden="true" /> Max Combo {result.maxCombo}×
              </span>
            )}
          </div>
          <h3>{headline}</h3>
        </div>
      </div>

      <div className="ts-result-stats">
        <div className="ts-result-stat">
          <strong>{result.wpm}</strong>
          <span>WPM</span>
        </div>
        <div className="ts-result-stat">
          <strong>{result.cpm}</strong>
          <span>CPM</span>
        </div>
        <div className="ts-result-stat">
          <strong>{result.accuracy}%</strong>
          <span>ความแม่นยำ</span>
        </div>
        <div className="ts-result-stat">
          <strong>{result.elapsedSec.toFixed(1)}s</strong>
          <span>เวลาที่ใช้</span>
        </div>
      </div>

      {weakKeys.length > 0 && (
        <div className="ts-weak-keys-box">
          <span className="ts-weak-keys-title">ปุ่มที่พลาดในรอบนี้:</span>
          <div className="ts-weak-keys-chips">
            {weakKeys.map((item) => (
              <span className="ts-weak-chip" key={item.key}>
                <kbd>{item.key === " " ? "Space" : item.key}</kbd>
                <span>พลาด {item.misses}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="ts-result-actions">
        {hasNextLesson && (
          <button type="button" className="primary-button ts-pressable" onClick={onNextLesson}>
            ด่านถัดไป <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
        <button type="button" className="secondary-button ts-pressable" onClick={onRetry}>
          <RotateCcw size={15} aria-hidden="true" /> ฝึกด่านนี้อีกครั้ง
        </button>
        {weakKeys.length > 0 && onStartWeakDrill && (
          <button type="button" className="secondary-button ts-pressable" onClick={onStartWeakDrill}>
            <Wrench size={15} aria-hidden="true" /> ซ้อมเฉพาะปุ่มที่พลาด
          </button>
        )}
      </div>
    </div>
  );
}
