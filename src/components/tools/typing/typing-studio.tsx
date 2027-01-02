"use client";

import {
  BookOpen,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Keyboard,
  PenLine,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  FREE_PRESETS_BY_LANGUAGE,
  LESSONS_BY_LANGUAGE,
} from "@/core/tools/typing/curriculums";
import { buildWeakKeyLesson } from "@/core/tools/typing/engine";
import { LANGUAGE_LIST, LANGUAGE_MAP } from "@/core/tools/typing/layouts";
import {
  getClientTypingProgressSnapshot,
  getServerTypingProgressSnapshot,
  recordArcadeScore,
  recordLessonCompletion,
  subscribeTypingProgress,
} from "@/core/tools/typing/storage";
import type {
  CjkInputMode,
  LanguageId,
  PracticeMode,
  SessionResult,
  TypingLesson,
} from "@/core/tools/typing/types";
import { ArcadeSprint } from "./arcade-sprint";
import { LessonDrawer } from "./lesson-drawer";
import { ResultSummary } from "./result-summary";
import { TypingStage } from "./typing-stage";

export function TypingStudio() {
  const [language, setLanguage] = useState<LanguageId>("th");
  const [mode, setMode] = useState<PracticeMode>("lessons");
  const [cjkInputMode, setCjkInputMode] = useState<CjkInputMode>("romanization");
  const [hkRequireTone, setHkRequireTone] = useState(false);
  const [showRuby, setShowRuby] = useState(true);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const progress = useSyncExternalStore(
    subscribeTypingProgress,
    getClientTypingProgressSnapshot,
    getServerTypingProgressSnapshot,
  );

  // Selected lesson ID per language
  const [selectedLessonIds, setSelectedLessonIds] = useState<Record<LanguageId, string>>({
    th: LESSONS_BY_LANGUAGE.th[0].id,
    en: LESSONS_BY_LANGUAGE.en[0].id,
    hk: LESSONS_BY_LANGUAGE.hk[0].id,
    cn: LESSONS_BY_LANGUAGE.cn[0].id,
  });

  // Free practice state
  const [selectedFreePresetIdx, setSelectedFreePresetIdx] = useState(0);
  const [customText, setCustomText] = useState("");
  const [useCustomText, setUseCustomText] = useState(false);

  // Active session control
  const [sessionNonce, setSessionNonce] = useState(0);
  const [sessionResult, setSessionResult] = useState<SessionResult | null>(null);
  const [sessionWeakDrill, setSessionWeakDrill] = useState<TypingLesson | null>(null);
  const [isTypingActive, setIsTypingActive] = useState(false);

  // Gently exit Focus Mode when user moves mouse
  useEffect(() => {
    if (!isTypingActive) return;
    function handleMouseMove() {
      setIsTypingActive(false);
    }
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [isTypingActive]);

  const langMeta = LANGUAGE_MAP[language];
  const langLessons = LESSONS_BY_LANGUAGE[language];
  const langProgress = progress[language];

  const weakKeyLesson = useMemo(
    () => buildWeakKeyLesson(language, langProgress.keyStats, cjkInputMode),
    [cjkInputMode, language, langProgress.keyStats],
  );

  const activeLesson: TypingLesson = useMemo(() => {
    const id = selectedLessonIds[language];
    if (sessionWeakDrill && sessionWeakDrill.language === language && id === sessionWeakDrill.id) {
      return sessionWeakDrill;
    }
    if (weakKeyLesson && id === weakKeyLesson.id) return weakKeyLesson;
    return langLessons.find((l) => l.id === id) ?? langLessons[0];
  }, [langLessons, language, selectedLessonIds, sessionWeakDrill, weakKeyLesson]);

  const freeLesson: TypingLesson = useMemo(() => {
    const presets = FREE_PRESETS_BY_LANGUAGE[language];
    const preset = presets[selectedFreePresetIdx] ?? presets[0];
    if (useCustomText && customText.trim().length >= 4) {
      return {
        id: `${language}-free-custom`,
        language,
        chapter: 0,
        chapterTitle: "ฝึกอิสระ",
        order: 0,
        title: "ข้อความฝึกพิมพ์ของคุณเอง",
        subtitle: "ฝึกพิมพ์ด้วยข้อความที่วางเองได้ทันที",
        text: customText.trim(),
        targetWpm: { twoStar: 30, threeStar: 45 },
      };
    }
    return {
      id: preset.id,
      language,
      chapter: 0,
      chapterTitle: "ฝึกอิสระ",
      order: 0,
      title: preset.label,
      subtitle: "โหมดฝึกอิสระสำหรับวัดความเร็วและความแม่นยำต่อเนื่อง",
      text: preset.text,
      words: preset.words,
      targetWpm: { twoStar: 30, threeStar: 45 },
    };
  }, [customText, language, selectedFreePresetIdx, useCustomText]);

  const currentStageLesson = mode === "free" ? freeLesson : activeLesson;

  const activeLessonIndex = useMemo(
    () => langLessons.findIndex((l) => l.id === activeLesson.id),
    [activeLesson.id, langLessons],
  );
  const hasNextLesson =
    mode === "lessons" && activeLessonIndex >= 0 && activeLessonIndex < langLessons.length - 1;

  const resetStage = useCallback(() => {
    setSessionResult(null);
    setIsTypingActive(false);
    setSessionNonce((n) => n + 1);
  }, []);

  function handleLanguageSwitch(nextLang: LanguageId) {
    setLanguage(nextLang);
    setDrawerOpen(false);
    setSelectedFreePresetIdx(0);
    setUseCustomText(false);
    setSessionWeakDrill(null);
    setSessionResult(null);
    setIsTypingActive(false);
    setSessionNonce((n) => n + 1);
  }

  function handleModeSwitch(nextMode: PracticeMode) {
    setMode(nextMode);
    setDrawerOpen(false);
    setSessionResult(null);
    setIsTypingActive(false);
    setSessionNonce((n) => n + 1);
  }

  function handleSelectLesson(lesson: TypingLesson) {
    if (!lesson.isWeakKeyDrill) {
      setSessionWeakDrill(null);
    }
    setSelectedLessonIds((prev) => ({ ...prev, [language]: lesson.id }));
    setSessionResult(null);
    setIsTypingActive(false);
    setSessionNonce((n) => n + 1);
  }

  function handleNextLesson() {
    if (!hasNextLesson) return;
    const next = langLessons[activeLessonIndex + 1];
    handleSelectLesson(next);
  }

  const handleStageComplete = useCallback(
    (rawResult: Omit<SessionResult, "isNewBestWpm" | "isNewStars">) => {
      setIsTypingActive(false);
      const current = getClientTypingProgressSnapshot();
      const { fullResult } = recordLessonCompletion(current, rawResult);
      setSessionResult(fullResult);
    },
    [],
  );

  const handleArcadeFinish = useCallback(
    (score: number) => {
      const current = getClientTypingProgressSnapshot();
      recordArcadeScore(current, language, score);
    },
    [language],
  );

  function handleStartWeakDrillFromResult() {
    if (!sessionResult) return;
    const drill =
      buildWeakKeyLesson(language, sessionResult.sessionKeyStats, cjkInputMode) ?? weakKeyLesson;
    if (!drill) return;
    setSessionWeakDrill(drill);
    setMode("lessons");
    setSelectedLessonIds((prev) => ({ ...prev, [language]: drill.id }));
    setSessionResult(null);
    setSessionNonce((n) => n + 1);
  }

  const stageKey = `${mode}:${language}:${currentStageLesson.id}:${cjkInputMode}:${hkRequireTone ? 1 : 0}:${sessionNonce}`;

  return (
    <div className={`ts-studio ${isTypingActive ? "is-focus-dim" : ""}`}>
      {/* Top Control Strip: 4 Languages + 3 Modes + Contextual Toggles */}
      <div className="ts-top-chrome">
        <div className="ts-control-row">
          {/* 4-Language Switcher */}
          <div className="ts-segmented-group" role="tablist" aria-label="เลือกภาษาสำหรับฝึกพิมพ์">
            {LANGUAGE_LIST.map((item) => {
              const isSelected = item.id === language;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`ts-seg-btn ts-pressable ${isSelected ? "is-active" : ""}`}
                  onClick={() => handleLanguageSwitch(item.id)}
                >
                  <span className="ts-lang-code">{item.shortLabel}</span>
                  <span className="ts-lang-name">{item.nativeName}</span>
                </button>
              );
            })}
          </div>

          {/* 3-Mode Switcher */}
          <div className="ts-segmented-group ts-mode-group" role="tablist" aria-label="เลือกโหมดการฝึก">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "lessons"}
              className={`ts-seg-btn ts-pressable ${mode === "lessons" ? "is-active" : ""}`}
              onClick={() => handleModeSwitch("lessons")}
            >
              <BookOpen size={14} aria-hidden="true" /> บทเรียน
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "arcade"}
              className={`ts-seg-btn ts-pressable ${mode === "arcade" ? "is-active" : ""}`}
              onClick={() => handleModeSwitch("arcade")}
            >
              <Gamepad2 size={14} aria-hidden="true" /> มินิเกม 60 วิ
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "free"}
              className={`ts-seg-btn ts-pressable ${mode === "free" ? "is-active" : ""}`}
              onClick={() => handleModeSwitch("free")}
            >
              <PenLine size={14} aria-hidden="true" /> ฝึกอิสระ
            </button>
          </div>
        </div>

        {/* Sub-toolbar: CJK Input Mode / Tone Pro Toggle / Ruby / Virtual Keyboard / Streak */}
        <div className="ts-sub-toolbar">
          <div className="ts-sub-left">
            <span className="ts-layout-badge">
              {langMeta.thaiName} · {langMeta.layoutLabel}
            </span>

            {langMeta.supportsCjkModes && (
              <>
                <div className="ts-mini-switch" role="group" aria-label="เลือกรูปแบบอินพุต">
                  <button
                    type="button"
                    aria-pressed={cjkInputMode === "romanization"}
                    className={`ts-mini-btn ${cjkInputMode === "romanization" ? "is-active" : ""}`}
                    onClick={() => {
                      setCjkInputMode("romanization");
                      resetStage();
                    }}
                  >
                    {langMeta.romanizationLabel}
                  </button>
                  <button
                    type="button"
                    aria-pressed={cjkInputMode === "ime"}
                    className={`ts-mini-btn ${cjkInputMode === "ime" ? "is-active" : ""}`}
                    onClick={() => {
                      setCjkInputMode("ime");
                      resetStage();
                    }}
                  >
                    {langMeta.imeLabel}
                  </button>
                </div>

                {language === "hk" && cjkInputMode === "romanization" && mode !== "arcade" && (
                  <button
                    type="button"
                    aria-pressed={hkRequireTone}
                    className={`ts-chip-btn ts-pressable ${hkRequireTone ? "is-active" : ""}`}
                    onClick={() => {
                      setHkRequireTone((v) => !v);
                      resetStage();
                    }}
                  >
                    <Sparkles size={13} aria-hidden="true" />
                    {hkRequireTone ? "โหมดโปร: บังคับวรรณยุกต์ 1–6" : "วรรณยุกต์ 1–6: ปิด (พื้นฐาน)"}
                  </button>
                )}

                <button
                  type="button"
                  aria-pressed={showRuby}
                  className={`ts-chip-btn ts-pressable ${showRuby ? "is-active" : ""}`}
                  onClick={() => setShowRuby((v) => !v)}
                >
                  {showRuby ? (
                    <Eye size={14} aria-hidden="true" />
                  ) : (
                    <EyeOff size={14} aria-hidden="true" />
                  )}
                  {showRuby ? "แสดงคำอ่าน" : "ซ่อนคำอ่าน"}
                </button>
              </>
            )}
          </div>

          <div className="ts-sub-right">
            {langProgress.streakDays > 0 && (
              <span className="ts-streak-pill" title="จำนวนวันฝึกต่อเนื่อง">
                <Flame size={13} aria-hidden="true" /> {langProgress.streakDays} วันติด
              </span>
            )}

            {mode !== "arcade" && (
              <button
                type="button"
                aria-pressed={showKeyboard}
                className={`ts-chip-btn ts-pressable ${showKeyboard ? "is-active" : ""}`}
                onClick={() => setShowKeyboard((v) => !v)}
              >
                <Keyboard size={14} aria-hidden="true" />
                {showKeyboard ? "แป้นจำลอง: เปิด" : "แป้นจำลอง: ซ่อน"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mode: Lessons */}
      {mode === "lessons" && (
        <>
          <LessonDrawer
            lessons={langLessons}
            activeLessonId={activeLesson.id}
            progress={langProgress}
            weakKeyLesson={weakKeyLesson}
            isOpen={drawerOpen}
            onToggle={() => setDrawerOpen((o) => !o)}
            onSelectLesson={handleSelectLesson}
          />

          {sessionResult && (
            <ResultSummary
              result={sessionResult}
              hasNextLesson={hasNextLesson}
              onRetry={resetStage}
              onNextLesson={handleNextLesson}
              onStartWeakDrill={handleStartWeakDrillFromResult}
            />
          )}

          <TypingStage
            key={stageKey}
            lesson={activeLesson}
            language={language}
            cjkInputMode={cjkInputMode}
            hkRequireTone={hkRequireTone}
            showRuby={showRuby}
            showKeyboard={showKeyboard}
            isFinished={Boolean(sessionResult)}
            sessionResult={sessionResult}
            onTypingActiveChange={setIsTypingActive}
            onComplete={handleStageComplete}
            onReset={resetStage}
          />
        </>
      )}

      {/* Mode: 60s Arcade Sprint */}
      {mode === "arcade" && (
        <ArcadeSprint
          key={`arcade:${language}:${cjkInputMode}`}
          language={language}
          cjkInputMode={cjkInputMode}
          showRuby={showRuby}
          bestScore={langProgress.bestArcadeScore}
          onFinishScore={handleArcadeFinish}
        />
      )}

      {/* Mode: Free Practice */}
      {mode === "free" && (
        <>
          <section className="ts-free-bar" aria-label="ตัวเลือกโหมดฝึกอิสระ">
            <div className="ts-free-presets">
              {FREE_PRESETS_BY_LANGUAGE[language].map((preset, idx) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`ts-chip-btn ts-pressable ${!useCustomText && selectedFreePresetIdx === idx ? "is-active" : ""}`}
                  onClick={() => {
                    setUseCustomText(false);
                    setSelectedFreePresetIdx(idx);
                    resetStage();
                  }}
                >
                  {preset.label}
                </button>
              ))}
              {!langMeta.supportsCjkModes && (
                <button
                  type="button"
                  className={`ts-chip-btn ts-pressable ${useCustomText ? "is-active" : ""}`}
                  onClick={() => {
                    setUseCustomText(true);
                    resetStage();
                  }}
                >
                  <PenLine size={13} aria-hidden="true" /> วางข้อความเอง
                </button>
              )}
            </div>

            {useCustomText && !langMeta.supportsCjkModes && (
              <div className="ts-custom-text-box">
                <label htmlFor="ts-custom-text-area">
                  วางข้อความที่ต้องการฝึกพิมพ์ (อย่างน้อย 4 ตัวอักษร) แล้วคลิกที่กล่องข้อความด้านล่างเพื่อเริ่มพิมพ์
                </label>
                <textarea
                  id="ts-custom-text-area"
                  rows={3}
                  value={customText}
                  onChange={(e) => {
                    setCustomText(e.target.value);
                    setSessionResult(null);
                  }}
                  placeholder="พิมพ์หรือวางย่อหน้าที่คุณอยากซ้อมตรงนี้..."
                />
              </div>
            )}
          </section>

          {sessionResult && (
            <ResultSummary
              result={sessionResult}
              hasNextLesson={false}
              onRetry={resetStage}
              onNextLesson={resetStage}
            />
          )}

          <TypingStage
            key={stageKey}
            lesson={freeLesson}
            language={language}
            cjkInputMode={cjkInputMode}
            hkRequireTone={hkRequireTone}
            showRuby={showRuby}
            showKeyboard={showKeyboard}
            autoFocus={!useCustomText}
            isFinished={Boolean(sessionResult)}
            sessionResult={sessionResult}
            onTypingActiveChange={setIsTypingActive}
            onComplete={handleStageComplete}
            onReset={resetStage}
          />
        </>
      )}
    </div>
  );
}
