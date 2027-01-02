"use client";

import { ChevronDown, ChevronUp, Sparkles, Star, Wrench } from "lucide-react";
import { groupLessonsByChapter } from "@/core/tools/typing/curriculums";
import type { LanguageProgress, TypingLesson } from "@/core/tools/typing/types";

interface LessonDrawerProps {
  lessons: TypingLesson[];
  activeLessonId: string;
  progress: LanguageProgress;
  weakKeyLesson: TypingLesson | null;
  isOpen: boolean;
  onToggle: () => void;
  onSelectLesson: (lesson: TypingLesson) => void;
}

export function LessonDrawer({
  lessons,
  activeLessonId,
  progress,
  weakKeyLesson,
  isOpen,
  onToggle,
  onSelectLesson,
}: LessonDrawerProps) {
  const chapters = groupLessonsByChapter(lessons);
  const activeLesson =
    (weakKeyLesson && activeLessonId === weakKeyLesson.id ? weakKeyLesson : null) ??
    lessons.find((l) => l.id === activeLessonId) ??
    lessons[0];

  const earnedStars = lessons.reduce(
    (sum, lesson) => sum + (progress.lessons[lesson.id]?.stars ?? 0),
    0,
  );
  const totalStars = lessons.length * 3;

  return (
    <section className="ts-lesson-bar" aria-label="รายการบทเรียนฝึกพิมพ์">
      <div className="ts-lesson-bar-head">
        <div className="ts-lesson-current-meta">
          <span className="ts-lesson-chapter-tag">
            {activeLesson.isWeakKeyDrill
              ? "ซ้อมเฉพาะจุดอ่อน"
              : `บทที่ ${activeLesson.chapter} · ด่าน ${activeLesson.order}/${lessons.length}`}
          </span>
          <h2 className="ts-lesson-title">{activeLesson.title}</h2>
          <p className="ts-lesson-subtitle">{activeLesson.subtitle}</p>
        </div>

        <div className="ts-lesson-bar-actions">
          <div className="ts-star-counter" title="ดาวที่เก็บได้ในภาษานี้">
            <Star size={15} fill="currentColor" aria-hidden="true" />
            <span>
              <strong>{earnedStars}</strong>/{totalStars}
            </span>
          </div>

          {weakKeyLesson && (
            <button
              type="button"
              className={`ts-chip-btn ${activeLessonId === weakKeyLesson.id ? "is-active" : ""}`}
              onClick={() => onSelectLesson(weakKeyLesson)}
            >
              <Wrench size={14} aria-hidden="true" /> ซ่อมปุ่มอ่อน
            </button>
          )}

          <button
            type="button"
            className="ts-chip-btn"
            aria-expanded={isOpen}
            onClick={onToggle}
          >
            เลือกด่านทั้งหมด
            {isOpen ? (
              <ChevronUp size={15} aria-hidden="true" />
            ) : (
              <ChevronDown size={15} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {activeLesson.focusKeys && activeLesson.focusKeys.length > 0 && (
        <div className="ts-focus-keys-row">
          <span className="ts-focus-keys-label">ปุ่มโฟกัส:</span>
          <div className="ts-focus-keys-list">
            {activeLesson.focusKeys.map((k) => (
              <kbd key={k} className="ts-focus-kbd">
                {k}
              </kbd>
            ))}
          </div>
        </div>
      )}

      {isOpen && (
        <div className="ts-lesson-map" role="region" aria-label="แผนที่บทเรียนทั้งหมด">
          {weakKeyLesson && (
            <div className="ts-weak-banner">
              <div>
                <strong>
                  <Sparkles size={15} aria-hidden="true" /> ด่านพิเศษ: {weakKeyLesson.title}
                </strong>
                <p>{weakKeyLesson.subtitle}</p>
              </div>
              <button
                type="button"
                className="primary-button ts-btn-sm"
                onClick={() => {
                  onSelectLesson(weakKeyLesson);
                  onToggle();
                }}
              >
                เริ่มซ้อมทันที
              </button>
            </div>
          )}

          <div className="ts-chapter-groups">
            {chapters.map((group) => (
              <div className="ts-chapter-group" key={group.chapter}>
                <h3 className="ts-chapter-heading">{group.title}</h3>
                <div className="ts-lesson-cards">
                  {group.lessons.map((lesson) => {
                    const rec = progress.lessons[lesson.id];
                    const stars = rec?.stars ?? 0;
                    const isSelected = lesson.id === activeLessonId;
                    return (
                      <button
                        type="button"
                        key={lesson.id}
                        className={`ts-lesson-card ${isSelected ? "is-selected" : ""} ${stars > 0 ? "is-cleared" : ""}`}
                        onClick={() => {
                          onSelectLesson(lesson);
                          onToggle();
                        }}
                      >
                        <div className="ts-lesson-card-top">
                          <span className="ts-lesson-num">#{lesson.order}</span>
                          <span className="ts-lesson-stars" aria-label={`${stars} จาก 3 ดาว`}>
                            {[1, 2, 3].map((n) => (
                              <Star
                                key={n}
                                size={13}
                                fill={n <= stars ? "currentColor" : "none"}
                                className={n <= stars ? "star-filled" : "star-empty"}
                                aria-hidden="true"
                              />
                            ))}
                          </span>
                        </div>
                        <strong className="ts-lesson-card-title">{lesson.title}</strong>
                        <span className="ts-lesson-card-meta">
                          {rec ? `สูงสุด ${rec.bestWpm} WPM · ${rec.bestAccuracy}%` : `เป้าหมาย 3★: ${lesson.targetWpm.threeStar} WPM`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
