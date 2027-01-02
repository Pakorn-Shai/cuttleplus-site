"use client";

import {
  ArrowDownAZ,
  Check,
  Copy,
  Disc3,
  Download,
  FileSpreadsheet,
  ListOrdered,
  Maximize2,
  RotateCcw,
  ShieldCheck,
  Shuffle,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  RANDOMIZER_PRESETS,
  buildCsvExport,
  extractSheetColumn,
  getSheetColumnLabels,
  parseCsvText,
  parseXlsxInBrowser,
  pickMultiple,
  randomizerSound,
  secureRandomInt,
  shuffleArray,
  splitIntoTeams,
  triggerTextDownload,
} from "@/core/tools/randomizer/engine";
import type {
  RandomizerMode,
  SheetData,
  TeamGroup,
  UndoPayload,
  WinnerRecord,
} from "@/core/tools/randomizer/types";
import { SpinWheel } from "./randomizer/spin-wheel";
import { WinnerConfetti } from "./randomizer/winner-confetti";

const MODE_TABS: Array<{
  id: RandomizerMode;
  label: string;
  shortLabel: string;
  icon: typeof Disc3;
}> = [
  { id: "wheel", label: "วงล้อสุ่ม", shortLabel: "วงล้อ", icon: Disc3 },
  { id: "draw", label: "จับฉลาก", shortLabel: "จับฉลาก", icon: Sparkles },
  { id: "teams", label: "แบ่งทีม", shortLabel: "แบ่งทีม", icon: Users },
  { id: "order", label: "จัดลำดับ", shortLabel: "จัดลำดับ", icon: ListOrdered },
];

const QUICK_DRAW_COUNTS = [1, 2, 3, 5];
const QUICK_TEAM_COUNTS = [2, 3, 4, 5, 6];

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function RandomizerApp() {
  const inputId = useId();
  const sheetSelectId = useId();
  const colSelectId = useId();
  const drawCountId = useId();
  const teamCountId = useId();
  const presentTitleId = useId();

  // Mode & preferences
  const [mode, setMode] = useState<RandomizerMode>("wheel");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [presentOpen, setPresentOpen] = useState(false);

  // Input & options
  const [rawText, setRawText] = useState(RANDOMIZER_PRESETS[0].items.join("\n"));
  const [activePresetId, setActivePresetId] = useState<string | null>(RANDOMIZER_PRESETS[0].id);
  const [deduplicate, setDeduplicate] = useState(true);
  const [excludeWinners, setExcludeWinners] = useState(true);

  // Wheel & Draw state
  const [winners, setWinners] = useState<WinnerRecord[]>([]);
  const [latestPicked, setLatestPicked] = useState<string[]>([]);
  const [reelPreview, setReelPreview] = useState<string[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [inlineWheelSignal, setInlineWheelSignal] = useState(0);
  const [presentWheelSignal, setPresentWheelSignal] = useState(0);
  const [inlineConfettiKey, setInlineConfettiKey] = useState(0);
  const [presentConfettiKey, setPresentConfettiKey] = useState(0);
  const [drawCount, setDrawCount] = useState(1);
  const [drawCountDraft, setDrawCountDraft] = useState("1");

  // Teams & Order state
  const [teamCount, setTeamCount] = useState(2);
  const [teamCountDraft, setTeamCountDraft] = useState("2");
  const [teams, setTeams] = useState<TeamGroup[]>([]);
  const [shuffledOrder, setShuffledOrder] = useState<string[]>([]);

  // Import state (Excel / CSV / Smart Paste)
  const [sheets, setSheets] = useState<SheetData[]>([]);
  const [sheetIdx, setSheetIdx] = useState(0);
  const [colIdx, setColIdx] = useState(0);
  const [hasHeaderRow, setHasHeaderRow] = useState(true);
  const [loadedFileName, setLoadedFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [pastedTableHint, setPastedTableHint] = useState<SheetData | null>(null);

  // Feedback & Undo
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [undoPayload, setUndoPayload] = useState<UndoPayload | null>(null);

  const drawTimerRef = useRef<number | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const roundCounterRef = useRef(0);
  const presentOpenRef = useRef(presentOpen);

  useEffect(() => {
    presentOpenRef.current = presentOpen;
  }, [presentOpen]);

  // Derived item pools
  const rawLines = useMemo(
    () =>
      rawText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    [rawText],
  );

  const allItems = useMemo(
    () => (deduplicate ? Array.from(new Set(rawLines)) : rawLines),
    [rawLines, deduplicate],
  );

  const duplicateRemovedCount = deduplicate ? Math.max(0, rawLines.length - allItems.length) : 0;

  // Track picked counts instead of a flat Set so duplicate entries (when deduplicate is off) are consumed 1 at a time
  const pickedCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const record of winners) {
      for (const item of record.items) {
        counts.set(item, (counts.get(item) ?? 0) + 1);
      }
    }
    return counts;
  }, [winners]);

  const availablePool = useMemo(() => {
    if (!excludeWinners) return allItems;
    const remainingToSkip = new Map(pickedCounts);
    const pool: string[] = [];
    for (const item of allItems) {
      const skipCount = remainingToSkip.get(item) ?? 0;
      if (skipCount > 0) {
        remainingToSkip.set(item, skipCount - 1);
      } else {
        pool.push(item);
      }
    }
    return pool;
  }, [allItems, excludeWinners, pickedCounts]);

  const effectiveDrawCount = Math.max(1, Math.min(drawCount, Math.max(1, availablePool.length)));
  const maxTeamCount = Math.max(2, Math.min(allItems.length, 24));
  const effectiveTeamCount = Math.max(2, Math.min(teamCount, maxTeamCount));

  const cancelPendingDraw = useCallback(() => {
    if (drawTimerRef.current !== null) {
      window.clearTimeout(drawTimerRef.current);
      drawTimerRef.current = null;
    }
    setSpinning(false);
  }, []);

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (drawTimerRef.current !== null) window.clearTimeout(drawTimerRef.current);
      if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Show temporary undo toast
  const pushUndo = useCallback((payload: UndoPayload) => {
    if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
    setUndoPayload(payload);
    undoTimerRef.current = window.setTimeout(() => {
      setUndoPayload(null);
      undoTimerRef.current = null;
    }, 6500);
  }, []);

  // Copy text helper with temporary visual confirmation
  const copyText = useCallback(async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedKey(null);
        copyTimerRef.current = null;
      }, 1800);
    } catch {
      setAnnouncement("ไม่สามารถคัดลอกไปยังคลิปบอร์ดได้ กรุณาเลือกข้อความเพื่อคัดลอกด้วยตนเอง");
    }
  }, []);

  // Sync native <dialog> presentation modal (with Safari backdrop-click fallback)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (presentOpen && !dialog.open) {
      dialog.showModal();
    } else if (!presentOpen && dialog.open) {
      dialog.close();
    }
  }, [presentOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      setPresentOpen(false);
    };
    dialog.addEventListener("close", handleClose);

    // Progressive enhancement fallback where dialog.closedBy is unsupported (e.g. Safari)
    let cleanupFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const isOutside = (e: PointerEvent) => {
        const rect = dialog.getBoundingClientRect();
        return (
          e.clientX < rect.left ||
          e.clientX > rect.right ||
          e.clientY < rect.top ||
          e.clientY > rect.bottom
        );
      };
      let pressedOutside = false;
      const onPointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onPointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      dialog.removeEventListener("close", handleClose);
      cleanupFallback?.();
    };
  }, []);

  // Apply imported sheet column
  const applySheetSelection = useCallback(
    (sheet: SheetData, column: number, headerFlag: boolean) => {
      const values = extractSheetColumn(sheet, column, headerFlag);
      setRawText(values.join("\n"));
      setActivePresetId(null);
      setWinners([]);
      setLatestPicked([]);
      setReelPreview([]);
      setTeams([]);
      setShuffledOrder([]);
      setPastedTableHint(null);
    },
    [],
  );

  // Import file (shared between file input & drag-and-drop)
  const importFile = useCallback(
    async (file: File) => {
      setFileError("");
      if (file.size > 10 * 1024 * 1024) {
        setFileError("ไฟล์มีขนาดใหญ่เกิน 10\u00A0MB กรุณาเลือกไฟล์ขนาดเล็กลง");
        return;
      }

      try {
        const lower = file.name.toLowerCase();
        if (lower.endsWith(".csv") || lower.endsWith(".tsv") || lower.endsWith(".txt")) {
          const text = await file.text();
          const parsed = parseCsvText(text, file.name);
          if (!parsed.rawRows.length) throw new Error("EMPTY");
          setSheets([parsed]);
          setSheetIdx(0);
          setColIdx(0);
          setHasHeaderRow(parsed.hasHeaderDefault);
          setLoadedFileName(file.name);
          applySheetSelection(parsed, 0, parsed.hasHeaderDefault);
          setAnnouncement(`นำเข้าไฟล์ ${file.name} สำเร็จ`);
        } else if (lower.endsWith(".xlsx")) {
          const parsedSheets = await parseXlsxInBrowser(await file.arrayBuffer());
          const first = parsedSheets[0];
          setSheets(parsedSheets);
          setSheetIdx(0);
          setColIdx(0);
          setHasHeaderRow(first.hasHeaderDefault);
          setLoadedFileName(file.name);
          applySheetSelection(first, 0, first.hasHeaderDefault);
          setAnnouncement(`นำเข้าไฟล์ ${file.name} (${parsedSheets.length} ชีต) สำเร็จ`);
        } else {
          setFileError("รองรับเฉพาะไฟล์ .xlsx, .csv, .tsv และ .txt เท่านั้น");
        }
      } catch {
        setFileError(
          "ไม่สามารถอ่านไฟล์นี้ได้ กรุณาตรวจสอบว่าเป็นไฟล์ .xlsx หรือ .csv ที่ไม่เสียหายและไม่ได้ตั้งรหัสผ่าน",
        );
      }
    },
    [applySheetSelection],
  );

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void importFile(file);
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
    setIsDraggingFile(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void importFile(file);
  };

  // Smart paste detection when copying rows from Excel / Google Sheets
  const handleTextareaChange = (nextVal: string) => {
    setRawText(nextVal);
    setActivePresetId(null);
    if (nextVal.includes("\t")) {
      const parsed = parseCsvText(nextVal, "ข้อมูลที่วางจากตาราง");
      if (parsed.maxCols > 1 && parsed.rawRows.length > 0) {
        setPastedTableHint(parsed);
        return;
      }
    }
    if (pastedTableHint) setPastedTableHint(null);
  };

  const acceptPastedTable = () => {
    if (!pastedTableHint) return;
    setSheets([pastedTableHint]);
    setSheetIdx(0);
    setColIdx(0);
    setHasHeaderRow(pastedTableHint.hasHeaderDefault);
    setLoadedFileName("วางจากตาราง (TSV)");
    applySheetSelection(pastedTableHint, 0, pastedTableHint.hasHeaderDefault);
  };

  // Record winner cleanly
  const commitWinners = useCallback((picked: string[], sourceMode: "wheel" | "draw") => {
    if (!picked.length) return;
    roundCounterRef.current += 1;
    const record: WinnerRecord = {
      id: `${Date.now()}-${roundCounterRef.current}`,
      round: roundCounterRef.current,
      items: picked,
      mode: sourceMode,
      timestamp: Date.now(),
    };
    setLatestPicked(picked);
    setReelPreview(picked);
    setWinners((prev) => [record, ...prev]);
    if (presentOpenRef.current) {
      setPresentConfettiKey((k) => k + 1);
    } else {
      setInlineConfettiKey((k) => k + 1);
    }
    setAnnouncement(
      picked.length === 1
        ? `ผลการสุ่มรอบที่ ${record.round}: ${picked[0]}`
        : `ผลการสุ่มรอบที่ ${record.round}: ${picked.join(", ")}`,
    );
  }, []);

  // Trigger Wheel spin
  const triggerWheelSpin = useCallback(() => {
    if (availablePool.length === 0 || spinning) return;
    if (presentOpen) {
      setPresentWheelSignal((n) => n + 1);
    } else {
      setInlineWheelSignal((n) => n + 1);
    }
  }, [availablePool.length, presentOpen, spinning]);

  const handleWheelSpinStart = useCallback(() => {
    setSpinning(true);
  }, []);

  const handleWheelSpinComplete = useCallback(
    (winner: string) => {
      setSpinning(false);
      commitWinners([winner], "wheel");
    },
    [commitWinners],
  );

  // Trigger Draw / Multi-pick with smooth decelerating slot-reel rhythm
  const triggerDraw = useCallback(() => {
    if (availablePool.length === 0 || spinning) return;
    const count = Math.min(effectiveDrawCount, availablePool.length);

    if (prefersReducedMotion()) {
      const chosen = pickMultiple(availablePool, count);
      if (soundEnabled) randomizerSound.playWin();
      commitWinners(chosen, "draw");
      return;
    }

    setSpinning(true);
    // Decelerating tick schedule (ms) for suspenseful slot feel
    const delays = [45, 50, 55, 65, 75, 90, 110, 135, 165, 200, 245, 300];
    let step = 0;

    const runStep = () => {
      if (step < delays.length) {
        const preview = Array.from({ length: count }, () => availablePool[secureRandomInt(availablePool.length)]);
        setReelPreview(preview);
        if (soundEnabled) {
          randomizerSound.playTick(1.15 - (step / delays.length) * 0.3);
        }
        const wait = delays[step];
        step += 1;
        drawTimerRef.current = window.setTimeout(runStep, wait);
      } else {
        drawTimerRef.current = null;
        const chosen = pickMultiple(availablePool, count);
        setSpinning(false);
        if (soundEnabled) randomizerSound.playWin();
        commitWinners(chosen, "draw");
      }
    };

    runStep();
  }, [availablePool, commitWinners, effectiveDrawCount, soundEnabled, spinning]);

  // Trigger Team Split
  const triggerTeams = useCallback(() => {
    if (allItems.length < 2) return;
    const result = splitIntoTeams(allItems, effectiveTeamCount);
    setTeams(result);
    if (soundEnabled) randomizerSound.playWin();
    setAnnouncement(`แบ่ง ${allItems.length} รายการออกเป็น ${result.length} ทีมเรียบร้อย`);
  }, [allItems, effectiveTeamCount, soundEnabled]);

  // Trigger Shuffle Order
  const triggerShuffleOrder = useCallback(() => {
    if (allItems.length === 0) return;
    const ordered = shuffleArray(allItems);
    setShuffledOrder(ordered);
    if (soundEnabled) randomizerSound.playWin();
    setAnnouncement(`จัดลำดับสุ่มครบทั้ง ${ordered.length} รายการเรียบร้อย`);
  }, [allItems, soundEnabled]);

  // Primary action dispatcher (also used by Space shortcut)
  const runPrimaryAction = useCallback(() => {
    if (mode === "wheel") triggerWheelSpin();
    else if (mode === "draw") triggerDraw();
    else if (mode === "teams") triggerTeams();
    else if (mode === "order") triggerShuffleOrder();
  }, [mode, triggerDraw, triggerShuffleOrder, triggerTeams, triggerWheelSpin]);

  // Spacebar shortcut when focus is not inside a text/select control
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code !== "Space") return;
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const tag = target.tagName;
      if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT" || tag === "BUTTON" || target.isContentEditable) {
        return;
      }
      e.preventDefault();
      runPrimaryAction();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [runPrimaryAction]);

  // Tab keyboard navigation (ARIA tablist pattern)
  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (spinning) return;
    let nextIdx = idx;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % MODE_TABS.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + MODE_TABS.length) % MODE_TABS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = MODE_TABS.length - 1;
    else return;

    e.preventDefault();
    const nextTab = MODE_TABS[nextIdx];
    setMode(nextTab.id);
    tabRefs.current[nextIdx]?.focus();
  };

  // List utilities with Undo protection
  const handleSortList = () => {
    if (spinning || allItems.length < 2) return;
    const prevText = rawText;
    const sorted = [...allItems].sort((a, b) => a.localeCompare(b, "th", { numeric: true }));
    setRawText(sorted.join("\n"));
    setActivePresetId(null);
    pushUndo({ message: "เรียงลำดับรายการแล้ว", restore: () => setRawText(prevText) });
  };

  const handleShuffleInputList = () => {
    if (spinning || allItems.length < 2) return;
    const prevText = rawText;
    setRawText(shuffleArray(allItems).join("\n"));
    setActivePresetId(null);
    pushUndo({ message: "สลับลำดับรายการในช่องป้อนแล้ว", restore: () => setRawText(prevText) });
  };

  const handleClearList = () => {
    if (spinning || !rawText.trim()) return;
    cancelPendingDraw();
    const prevText = rawText;
    const prevPreset = activePresetId;
    setRawText("");
    setActivePresetId(null);
    setSheets([]);
    setLoadedFileName("");
    setPastedTableHint(null);
    pushUndo({
      message: "ล้างรายการทั้งหมดแล้ว",
      restore: () => {
        setRawText(prevText);
        setActivePresetId(prevPreset);
      },
    });
  };

  const handleClearHistory = () => {
    if (winners.length === 0 && latestPicked.length === 0) return;
    const prevWinners = winners;
    const prevLatest = latestPicked;
    setWinners([]);
    setLatestPicked([]);
    setReelPreview([]);
    pushUndo({
      message: "ล้างประวัติการสุ่มแล้ว",
      restore: () => {
        setWinners(prevWinners);
        setLatestPicked(prevLatest);
      },
    });
  };

  const handleReturnWinnerToPool = (recordId: string) => {
    const target = winners.find((w) => w.id === recordId);
    if (!target) return;
    const prevWinners = winners;
    setWinners((prev) => prev.filter((w) => w.id !== recordId));
    pushUndo({
      message: `คืนสิทธิ์ "${target.items.join(", ")}" กลับเข้ากองแล้ว`,
      restore: () => setWinners(prevWinners),
    });
  };

  const handleRemoveWinnerFromInput = (itemsToRemove: string[]) => {
    const removeSet = new Set(itemsToRemove);
    const prevText = rawText;
    const nextLines = rawLines.filter((line) => !removeSet.has(line));
    setRawText(nextLines.join("\n"));
    setActivePresetId(null);
    pushUndo({
      message: `นำ "${itemsToRemove.join(", ")}" ออกจากรายการแล้ว`,
      restore: () => setRawText(prevText),
    });
  };

  // Export helpers
  const exportWinnersCsv = () => {
    if (!winners.length) return;
    const rows = [...winners]
      .reverse()
      .flatMap((record) =>
        record.items.map((item, idx) => [
          String(record.round),
          String(idx + 1),
          item,
          record.mode === "wheel" ? "วงล้อสุ่ม" : "จับฉลาก",
        ]),
      );
    const csv = buildCsvExport(["รอบที่", "ลำดับในรอบ", "ผลการสุ่ม", "โหมด"], rows);
    triggerTextDownload("randomizer-winners.csv", csv);
  };

  const exportTeamsCsv = () => {
    if (!teams.length) return;
    const rows = teams.flatMap((t) =>
      t.members.map((member, idx) => [t.name, String(idx + 1), member]),
    );
    const csv = buildCsvExport(["ทีม", "ลำดับ", "สมาชิก"], rows);
    triggerTextDownload("randomizer-teams.csv", csv);
  };

  const exportOrderCsv = () => {
    if (!shuffledOrder.length) return;
    const rows = shuffledOrder.map((item, idx) => [String(idx + 1), item]);
    const csv = buildCsvExport(["ลำดับที่", "รายการ"], rows);
    triggerTextDownload("randomizer-order.csv", csv);
  };

  const currentSheet = sheets[sheetIdx] ?? null;
  const columnLabels = useMemo(
    () => (currentSheet ? getSheetColumnLabels(currentSheet, hasHeaderRow) : []),
    [currentSheet, hasHeaderRow],
  );

  const stageWinnerText = latestPicked.join(" · ");
  const isWheelOrDraw = mode === "wheel" || mode === "draw";
  const allExhausted = isWheelOrDraw && availablePool.length === 0 && allItems.length > 0;

  return (
    <div className="tool-workspace rz-studio">
      {/* Screen reader live region — updated only on final outcomes */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      {/* Top Studio Bar: Mode Switcher + Quiet Utilities */}
      <div className="rz-topbar">
        <div className="rz-mode-tabs" role="tablist" aria-label="เลือกโหมดการสุ่ม">
          {MODE_TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`rz-tab-${tab.id}`}
                aria-selected={active}
                aria-controls={`rz-panel-${tab.id}`}
                tabIndex={active ? 0 : -1}
                className={`rz-mode-tab${active ? " is-active" : ""}`}
                onClick={() => {
                  if (!spinning) setMode(tab.id);
                }}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
              >
                <Icon size={16} aria-hidden="true" />
                <span className="rz-tab-full">{tab.label}</span>
                <span className="rz-tab-short">{tab.shortLabel}</span>
              </button>
            );
          })}
        </div>

        <div className="rz-topbar-actions">
          <button
            type="button"
            className={`rz-util-btn${soundEnabled ? " is-on" : ""}`}
            aria-pressed={soundEnabled}
            onClick={() => setSoundEnabled((prev) => !prev)}
          >
            {soundEnabled ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
            <span>{soundEnabled ? "เสียงเปิด" : "เสียงปิด"}</span>
          </button>

          {isWheelOrDraw && (
            <button
              type="button"
              className="rz-util-btn"
              onClick={() => setPresentOpen(true)}
            >
              <Maximize2 size={15} aria-hidden="true" />
              <span>โหมดฉายขึ้นจอ</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace: Stage First (Hero Focus), Input Panel Right */}
      <div className="rz-workspace-grid">
        <section
          id={`rz-panel-${mode}`}
          role="tabpanel"
          aria-labelledby={`rz-tab-${mode}`}
          className="rz-stage-column"
        >
          {/* MODE 1: WHEEL */}
          {mode === "wheel" && (
            <div className="rz-stage-card rz-wheel-stage">
              <WinnerConfetti burstKey={inlineConfettiKey} />

              <div className="rz-stage-meta-row">
                <span className="rz-pool-pill">
                  เหลือในกอง <strong className="rz-num">{availablePool.length.toLocaleString()}</strong> /{" "}
                  <span className="rz-num">{allItems.length.toLocaleString()}</span>
                </span>
                <span className="rz-shortcut-hint">กด Space เพื่อหมุน</span>
              </div>

              <SpinWheel
                items={availablePool}
                spinning={spinning}
                soundEnabled={soundEnabled}
                onSpinStart={handleWheelSpinStart}
                onSpinComplete={handleWheelSpinComplete}
                onRequestSpin={triggerWheelSpin}
                spinSignal={inlineWheelSignal}
              />

              {/* Winner Banner */}
              <div className={`rz-winner-readout${latestPicked.length > 0 && !spinning ? " has-winner" : ""}`}>
                {spinning ? (
                  <p className="rz-winner-status">กำลังหมุนวงล้อ…</p>
                ) : allExhausted ? (
                  <>
                    <p className="rz-winner-label">สุ่มครบทุกรายการแล้ว</p>
                    <p className="rz-winner-sub">กดล้างประวัติเพื่อนำทุกรายการกลับเข้ากองอีกครั้ง</p>
                  </>
                ) : latestPicked.length > 0 ? (
                  <>
                    <span className="rz-winner-label">ผู้ที่ได้รับเลือก</span>
                    <h2 className="rz-winner-name">{stageWinnerText}</h2>
                    <div className="rz-winner-quick-actions">
                      <button
                        type="button"
                        className="rz-micro-btn"
                        onClick={() => void copyText(stageWinnerText, "latest")}
                      >
                        {copiedKey === "latest" ? (
                          <>
                            <Check size={14} aria-hidden="true" /> คัดลอกแล้ว
                          </>
                        ) : (
                          <>
                            <Copy size={14} aria-hidden="true" /> คัดลอกผล
                          </>
                        )}
                      </button>
                      {!excludeWinners && (
                        <button
                          type="button"
                          className="rz-micro-btn"
                          onClick={() => handleRemoveWinnerFromInput(latestPicked)}
                        >
                          <Trash2 size={14} aria-hidden="true" /> นำออกจากรายการ
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="rz-winner-placeholder">
                    {allItems.length === 0
                      ? "เพิ่มรายการด้านข้างเพื่อเริ่มหมุนวงล้อ"
                      : "กดหมุนวงล้อหรือแตะปุ่มกลางวงล้อเพื่อเริ่มสุ่ม"}
                  </p>
                )}
              </div>

              <div className="rz-stage-cta-row">
                <button
                  type="button"
                  className="primary-button rz-spin-cta"
                  disabled={availablePool.length === 0 || spinning}
                  onClick={triggerWheelSpin}
                >
                  <Disc3 size={18} aria-hidden="true" />
                  {spinning ? "กำลังหมุน…" : "หมุนวงล้อ"}
                </button>
                {winners.length > 0 && (
                  <button
                    type="button"
                    className="secondary-button rz-pressable"
                    disabled={spinning}
                    onClick={handleClearHistory}
                  >
                    <RotateCcw size={15} aria-hidden="true" /> ล้างประวัติ
                  </button>
                )}
              </div>
            </div>
          )}

          {/* MODE 2: DRAW / MULTI-PICK */}
          {mode === "draw" && (
            <div className="rz-stage-card rz-draw-stage">
              <WinnerConfetti burstKey={inlineConfettiKey} />

              <div className="rz-stage-meta-row">
                <span className="rz-pool-pill">
                  เหลือในกอง <strong className="rz-num">{availablePool.length.toLocaleString()}</strong> /{" "}
                  <span className="rz-num">{allItems.length.toLocaleString()}</span>
                </span>
                <span className="rz-shortcut-hint">กด Space เพื่อสุ่ม</span>
              </div>

              <div className="rz-count-bar">
                <label htmlFor={drawCountId} className="rz-count-label">
                  สุ่มพร้อมกัน
                </label>
                <div className="rz-chip-row">
                  {QUICK_DRAW_COUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`rz-chip-btn${drawCount === n ? " is-active" : ""}`}
                      onClick={() => {
                        setDrawCount(n);
                        setDrawCountDraft(String(n));
                      }}
                      disabled={spinning}
                    >
                      {n}
                    </button>
                  ))}
                  <input
                    id={drawCountId}
                    type="number"
                    min={1}
                    max={Math.max(1, availablePool.length)}
                    inputMode="numeric"
                    className="rz-count-input"
                    value={drawCountDraft}
                    disabled={spinning}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDrawCountDraft(raw);
                      const val = Number.parseInt(raw, 10);
                      if (Number.isFinite(val) && val >= 1) {
                        setDrawCount(val);
                      }
                    }}
                    onBlur={() => {
                      const parsed = Number.parseInt(drawCountDraft, 10);
                      const clamped = Number.isFinite(parsed)
                        ? Math.max(1, Math.min(parsed, Math.max(1, availablePool.length)))
                        : 1;
                      setDrawCount(clamped);
                      setDrawCountDraft(String(clamped));
                    }}
                    aria-label="กำหนดจำนวนรายการที่จะสุ่มพร้อมกัน"
                  />
                  <span className="rz-count-unit">รายการ</span>
                </div>
              </div>

              {/* Slot Reveal Box */}
              <div className={`rz-slot-box${spinning ? " is-spinning" : ""}`}>
                {reelPreview.length > 0 ? (
                  reelPreview.length === 1 ? (
                    <div className="rz-slot-single">
                      <span className="rz-winner-label">
                        {spinning ? "กำลังสุ่ม…" : "ผลจับฉลาก"}
                      </span>
                      <h2 className="rz-slot-headline">{reelPreview[0]}</h2>
                    </div>
                  ) : (
                    <div className="rz-slot-multi">
                      <span className="rz-winner-label">
                        {spinning ? `กำลังสุ่ม ${reelPreview.length} รายการ…` : `ผลจับฉลาก ${reelPreview.length} รายการ`}
                      </span>
                      <ol className="rz-multi-winner-list">
                        {reelPreview.map((item, idx) => (
                          <li key={`${item}-${idx}`} style={{ animationDelay: `${idx * 45}ms` }}>
                            <span className="rz-rank-badge rz-num">{idx + 1}</span>
                            <strong>{item}</strong>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )
                ) : (
                  <div className="rz-slot-empty">
                    <Sparkles size={26} aria-hidden="true" />
                    <h2>{allExhausted ? "สุ่มครบทุกรายการแล้ว" : "พร้อมจับฉลาก"}</h2>
                    <p>
                      {allExhausted
                        ? "กดล้างประวัติเพื่อเริ่มรอบใหม่"
                        : allItems.length === 0
                          ? "ใส่รายชื่อหรือนำเข้าไฟล์ด้านข้างเพื่อเริ่มสุ่ม"
                          : `เลือกสุ่มได้สูงสุด ${availablePool.length.toLocaleString()} รายการในรอบนี้`}
                    </p>
                  </div>
                )}

                {latestPicked.length > 0 && !spinning && (
                  <div className="rz-winner-quick-actions" style={{ marginTop: 14 }}>
                    <button
                      type="button"
                      className="rz-micro-btn"
                      onClick={() => void copyText(latestPicked.join("\n"), "draw-latest")}
                    >
                      {copiedKey === "draw-latest" ? (
                        <>
                          <Check size={14} aria-hidden="true" /> คัดลอกแล้ว
                        </>
                      ) : (
                        <>
                          <Copy size={14} aria-hidden="true" /> คัดลอกผลรอบนี้
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="rz-stage-cta-row">
                <button
                  type="button"
                  className="primary-button rz-spin-cta"
                  disabled={availablePool.length === 0 || spinning}
                  onClick={triggerDraw}
                >
                  <Shuffle size={18} aria-hidden="true" />
                  {spinning
                    ? "กำลังสุ่ม…"
                    : effectiveDrawCount === 1
                      ? "สุ่มเลย"
                      : `สุ่ม ${effectiveDrawCount} รายการ`}
                </button>
                {winners.length > 0 && (
                  <button
                    type="button"
                    className="secondary-button rz-pressable"
                    disabled={spinning}
                    onClick={handleClearHistory}
                  >
                    <RotateCcw size={15} aria-hidden="true" /> ล้างประวัติ
                  </button>
                )}
              </div>
            </div>
          )}

          {/* MODE 3: TEAM SPLIT */}
          {mode === "teams" && (
            <div className="rz-stage-card rz-teams-stage">
              <div className="rz-stage-meta-row">
                <span className="rz-pool-pill">
                  สมาชิกทั้งหมด <strong className="rz-num">{allItems.length.toLocaleString()}</strong> คน
                </span>
                {allItems.length >= 2 && (
                  <span className="rz-pool-pill">
                    เฉลี่ยทีมละ <strong className="rz-num">~{Math.ceil(allItems.length / effectiveTeamCount)}</strong> คน
                  </span>
                )}
              </div>

              <div className="rz-count-bar">
                <label htmlFor={teamCountId} className="rz-count-label">
                  จำนวนทีม
                </label>
                <div className="rz-chip-row">
                  {QUICK_TEAM_COUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`rz-chip-btn${effectiveTeamCount === n ? " is-active" : ""}`}
                      disabled={allItems.length < n}
                      onClick={() => {
                        setTeamCount(n);
                        setTeamCountDraft(String(n));
                      }}
                    >
                      {n} ทีม
                    </button>
                  ))}
                  <input
                    id={teamCountId}
                    type="number"
                    min={2}
                    max={maxTeamCount}
                    inputMode="numeric"
                    className="rz-count-input"
                    value={teamCountDraft}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setTeamCountDraft(raw);
                      const val = Number.parseInt(raw, 10);
                      if (Number.isFinite(val) && val >= 2) {
                        setTeamCount(Math.min(val, maxTeamCount));
                      }
                    }}
                    onBlur={() => {
                      const parsed = Number.parseInt(teamCountDraft, 10);
                      const clamped = Number.isFinite(parsed)
                        ? Math.max(2, Math.min(parsed, maxTeamCount))
                        : 2;
                      setTeamCount(clamped);
                      setTeamCountDraft(String(clamped));
                    }}
                    aria-label="กำหนดจำนวนทีม"
                  />
                </div>
              </div>

              <div className="rz-stage-cta-row">
                <button
                  type="button"
                  className="primary-button rz-spin-cta"
                  disabled={allItems.length < 2}
                  onClick={triggerTeams}
                >
                  <Users size={18} aria-hidden="true" />
                  {teams.length > 0 ? "สุ่มแบ่งทีมใหม่" : `แบ่งเป็น ${effectiveTeamCount} ทีม`}
                </button>
                {teams.length > 0 && (
                  <>
                    <button
                      type="button"
                      className="secondary-button rz-pressable"
                      onClick={() => {
                        const text = teams
                          .map((t) => `${t.name} (${t.members.length})\n${t.members.map((m, i) => `${i + 1}. ${m}`).join("\n")}`)
                          .join("\n\n");
                        void copyText(text, "teams");
                      }}
                    >
                      {copiedKey === "teams" ? (
                        <>
                          <Check size={15} aria-hidden="true" /> คัดลอกแล้ว
                        </>
                      ) : (
                        <>
                          <Copy size={15} aria-hidden="true" /> คัดลอกทีม
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      className="secondary-button rz-pressable"
                      onClick={exportTeamsCsv}
                    >
                      <Download size={15} aria-hidden="true" /> CSV
                    </button>
                  </>
                )}
              </div>

              {teams.length > 0 ? (
                <div className="rz-teams-grid">
                  {teams.map((team) => (
                    <article key={team.name} className="rz-team-card">
                      <header className="rz-team-head">
                        <h3>{team.name}</h3>
                        <span className="rz-num">{team.members.length} คน</span>
                      </header>
                      <ol>
                        {team.members.map((member, idx) => (
                          <li key={`${member}-${idx}`}>
                            <span className="rz-num">{idx + 1}.</span>
                            <span>{member}</span>
                          </li>
                        ))}
                      </ol>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="rz-empty-box">
                  <Users size={26} aria-hidden="true" />
                  <p>
                    {allItems.length < 2
                      ? "กรุณาเพิ่มรายการอย่างน้อย 2 รายการเพื่อแบ่งทีม"
                      : "เลือกจำนวนทีมที่ต้องการแล้วกด “แบ่งทีม” เพื่อสุ่มกระจายสมาชิกอย่างเท่าเทียม"}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* MODE 4: SHUFFLE ORDER */}
          {mode === "order" && (
            <div className="rz-stage-card rz-order-stage">
              <div className="rz-stage-meta-row">
                <span className="rz-pool-pill">
                  รายการทั้งหมด <strong className="rz-num">{allItems.length.toLocaleString()}</strong> รายการ
                </span>
              </div>

              <div className="rz-stage-cta-row">
                <button
                  type="button"
                  className="primary-button rz-spin-cta"
                  disabled={allItems.length === 0}
                  onClick={triggerShuffleOrder}
                >
                  <ListOrdered size={18} aria-hidden="true" />
                  {shuffledOrder.length > 0 ? "สุ่มลำดับใหม่" : "สุ่มจัดลำดับทั้งหมด"}
                </button>
                {shuffledOrder.length > 0 && (
                  <>
                    <button
                      type="button"
                      className="secondary-button rz-pressable"
                      onClick={() => {
                        const text = shuffledOrder.map((item, idx) => `${idx + 1}. ${item}`).join("\n");
                        void copyText(text, "order");
                      }}
                    >
                      {copiedKey === "order" ? (
                        <>
                          <Check size={15} aria-hidden="true" /> คัดลอกแล้ว
                        </>
                      ) : (
                        <>
                          <Copy size={15} aria-hidden="true" /> คัดลอกลำดับ
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      className="secondary-button rz-pressable"
                      onClick={exportOrderCsv}
                    >
                      <Download size={15} aria-hidden="true" /> CSV
                    </button>
                  </>
                )}
              </div>

              {shuffledOrder.length > 0 ? (
                <ol className="rz-order-list">
                  {shuffledOrder.map((item, idx) => (
                    <li key={`${item}-${idx}`}>
                      <span className="rz-rank-badge rz-num">{idx + 1}</span>
                      <strong>{item}</strong>
                    </li>
                  ))}
                </ol>
              ) : (
                <div className="rz-empty-box">
                  <ListOrdered size={26} aria-hidden="true" />
                  <p>
                    {allItems.length === 0
                      ? "เพิ่มรายการด้านข้างเพื่อเริ่มจัดลำดับสุ่ม"
                      : "เหมาะสำหรับจัดลำดับคิวพรีเซนต์งานหรือจับลำดับก่อน–หลัง กดปุ่มด้านบนเพื่อสุ่มทันที"}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Winner History Card (for Wheel & Draw) */}
          {isWheelOrDraw && winners.length > 0 && (
            <section className="rz-history-card" aria-label="ประวัติผลการสุ่ม">
              <div className="rz-history-head">
                <h3>
                  <Sparkles size={15} aria-hidden="true" /> ประวัติผลการสุ่ม{" "}
                  <span className="rz-num">({winners.length})</span>
                </h3>
                <div className="rz-history-actions">
                  <button
                    type="button"
                    className="rz-micro-btn"
                    onClick={() => {
                      const lines = [...winners]
                        .reverse()
                        .map((w) => `รอบที่ ${w.round}: ${w.items.join(", ")}`);
                      void copyText(lines.join("\n"), "history");
                    }}
                  >
                    {copiedKey === "history" ? (
                      <>
                        <Check size={13} aria-hidden="true" /> คัดลอกแล้ว
                      </>
                    ) : (
                      <>
                        <Copy size={13} aria-hidden="true" /> คัดลอก
                      </>
                    )}
                  </button>
                  <button type="button" className="rz-micro-btn" onClick={exportWinnersCsv}>
                    <Download size={13} aria-hidden="true" /> CSV
                  </button>
                </div>
              </div>

              <ol className="rz-history-list">
                {winners.map((record) => (
                  <li key={record.id}>
                    <span className="rz-history-round rz-num">#{record.round}</span>
                    <div className="rz-history-items">
                      <strong>{record.items.join(" · ")}</strong>
                    </div>
                    <button
                      type="button"
                      className="rz-history-return"
                      onClick={() => handleReturnWinnerToPool(record.id)}
                      aria-label={`คืนสิทธิ์ ${record.items.join(", ")} กลับเข้ากอง`}
                      title="คืนสิทธิ์กลับเข้ากอง"
                    >
                      <Undo2 size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </section>

        {/* Right Column: Input, Presets, Excel/CSV Drag-Drop & Options */}
        <aside
          className={`rz-input-panel${isDraggingFile ? " is-drag-over" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {isDraggingFile && (
            <div className="rz-drop-overlay" aria-hidden="true">
              <Upload size={28} />
              <strong>วางไฟล์ .xlsx หรือ .csv ที่นี่</strong>
              <span>ประมวลผลเฉพาะในเครื่องของคุณ 100%</span>
            </div>
          )}

          {/* Presets */}
          <div className="rz-panel-section">
            <div className="rz-section-title-row">
              <span className="rz-panel-label">ตัวอย่างพร้อมใช้</span>
            </div>
            <div className="rz-presets-row">
              {RANDOMIZER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={spinning}
                  className={`rz-preset-chip${activePresetId === preset.id ? " is-active" : ""}`}
                  onClick={() => {
                    if (spinning) return;
                    cancelPendingDraw();
                    setRawText(preset.items.join("\n"));
                    setActivePresetId(preset.id);
                    setWinners([]);
                    setLatestPicked([]);
                    setReelPreview([]);
                    setTeams([]);
                    setShuffledOrder([]);
                    setSheets([]);
                    setLoadedFileName("");
                    setPastedTableHint(null);
                  }}
                >
                  {preset.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Excel / CSV Dropzone & Picker */}
          <div className="rz-panel-section">
            <label className="rz-upload-dropbar">
              <Upload size={16} aria-hidden="true" />
              <span>
                <strong>นำเข้า Excel (.xlsx) / CSV</strong>
                <small>คลิกเพื่อเลือกไฟล์ หรือลากมาวางที่นี่ (สูงสุด 10&nbsp;MB)</small>
              </span>
              <input
                type="file"
                accept=".xlsx,.csv,.tsv,.txt"
                disabled={spinning}
                onChange={handleFileInputChange}
                className="sr-only"
              />
            </label>

            {fileError && (
              <p className="rz-file-error" role="alert">
                {fileError}
              </p>
            )}

            {pastedTableHint && (
              <div className="rz-smart-paste-bar" role="status">
                <span>ตรวจพบข้อมูลตาราง {pastedTableHint.maxCols} คอลัมน์</span>
                <button type="button" className="rz-micro-btn" onClick={acceptPastedTable}>
                  เลือกคอลัมน์จากตาราง
                </button>
              </div>
            )}

            {currentSheet && (
              <div className="rz-excel-bar">
                <div className="rz-excel-head">
                  <span className="rz-excel-filename">
                    <FileSpreadsheet size={15} aria-hidden="true" />
                    <span>{loadedFileName}</span>
                  </span>
                  <button
                    type="button"
                    className="rz-icon-close"
                    aria-label="ปิดแถบไฟล์ที่นำเข้า"
                    onClick={() => {
                      setSheets([]);
                      setLoadedFileName("");
                    }}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>

                <div className="rz-excel-controls">
                  {sheets.length > 1 && (
                    <div className="rz-select-field">
                      <label htmlFor={sheetSelectId}>ชีต</label>
                      <select
                        id={sheetSelectId}
                        value={sheetIdx}
                        onChange={(e) => {
                          const next = Number(e.target.value);
                          setSheetIdx(next);
                          setColIdx(0);
                          const nextHeader = sheets[next].hasHeaderDefault;
                          setHasHeaderRow(nextHeader);
                          applySheetSelection(sheets[next], 0, nextHeader);
                        }}
                      >
                        {sheets.map((s, i) => (
                          <option key={`${s.name}-${i}`} value={i}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="rz-select-field">
                    <label htmlFor={colSelectId}>คอลัมน์</label>
                    <select
                      id={colSelectId}
                      value={colIdx}
                      onChange={(e) => {
                        const next = Number(e.target.value);
                        setColIdx(next);
                        applySheetSelection(currentSheet, next, hasHeaderRow);
                      }}
                    >
                      {columnLabels.map((label, i) => (
                        <option key={`${label}-${i}`} value={i}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <label className="rz-checkbox-inline">
                  <input
                    type="checkbox"
                    checked={hasHeaderRow}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setHasHeaderRow(next);
                      applySheetSelection(currentSheet, colIdx, next);
                    }}
                  />
                  <span>แถวแรกเป็นหัวตาราง (ไม่นำมารวมในการสุ่ม)</span>
                </label>
              </div>
            )}
          </div>

          {/* Items Textarea */}
          <div className="rz-panel-section">
            <div className="rz-textarea-head">
              <label htmlFor={inputId} className="rz-panel-label">
                รายการทั้งหมด{" "}
                <span className="rz-count-badge rz-num">{allItems.length.toLocaleString()}</span>
              </label>

              <div className="rz-list-tools">
                <button
                  type="button"
                  className="rz-mini-tool-btn"
                  onClick={handleSortList}
                  disabled={spinning || allItems.length < 2}
                  aria-label="เรียงรายการตามตัวอักษร"
                  title="เรียง ก–ฮ / A–Z"
                >
                  <ArrowDownAZ size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="rz-mini-tool-btn"
                  onClick={handleShuffleInputList}
                  disabled={spinning || allItems.length < 2}
                  aria-label="สลับลำดับรายการในช่องป้อน"
                  title="สลับแถว"
                >
                  <Shuffle size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="rz-mini-tool-btn"
                  onClick={handleClearList}
                  disabled={spinning || !rawText.trim()}
                  aria-label="ล้างรายการทั้งหมด"
                  title="ล้างรายการ"
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </div>

            <textarea
              id={inputId}
              rows={11}
              className="rz-textarea"
              value={rawText}
              disabled={spinning}
              onChange={(e) => handleTextareaChange(e.target.value)}
              placeholder="พิมพ์หรือวางรายชื่อ บรรทัดละ 1 รายการ…"
              spellCheck={false}
            />

            <div className="rz-textarea-foot">
              <span>1 บรรทัด = 1 รายการ</span>
              {duplicateRemovedCount > 0 && (
                <span className="rz-dup-note rz-num">ตัดซ้ำแล้ว {duplicateRemovedCount} รายการ</span>
              )}
            </div>
          </div>

          {/* Options */}
          <fieldset className="rz-options-fieldset">
            <legend className="sr-only">ตัวเลือกการสุ่ม</legend>
            <label className="rz-checkbox-inline">
              <input
                type="checkbox"
                checked={deduplicate}
                disabled={spinning}
                onChange={(e) => setDeduplicate(e.target.checked)}
              />
              <span>ตัดรายการซ้ำอัตโนมัติ</span>
            </label>

            {isWheelOrDraw && (
              <label className="rz-checkbox-inline">
                <input
                  type="checkbox"
                  checked={excludeWinners}
                  disabled={spinning}
                  onChange={(e) => setExcludeWinners(e.target.checked)}
                />
                <span>ไม่สุ่มซ้ำผู้ที่ได้รับเลือกแล้ว</span>
              </label>
            )}
          </fieldset>
        </aside>
      </div>

      {/* Undo Toast */}
      {undoPayload && (
        <div className="rz-undo-toast" role="status" aria-live="polite">
          <span>{undoPayload.message}</span>
          <div className="rz-undo-actions">
            <button
              type="button"
              className="rz-undo-btn"
              onClick={() => {
                undoPayload.restore();
                setUndoPayload(null);
                if (undoTimerRef.current !== null) {
                  window.clearTimeout(undoTimerRef.current);
                  undoTimerRef.current = null;
                }
              }}
            >
              <Undo2 size={14} aria-hidden="true" /> เลิกทำ
            </button>
            <button
              type="button"
              className="rz-icon-close"
              aria-label="ปิดการแจ้งเตือน"
              onClick={() => setUndoPayload(null)}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Calm Privacy Trust Strip */}
      <aside className="rz-privacy-strip">
        <ShieldCheck size={17} aria-hidden="true" />
        <p>
          <strong>ประมวลผลในเบราว์เซอร์ 100%</strong> · ไฟล์ Excel/CSV และรายชื่อของคุณไม่ถูกอัปโหลดไปยังเซิร์ฟเวอร์ ไม่บันทึกถาวร และสุ่มด้วยอัลกอริทึม Crypto RNG แบบไม่ลำเอียง
        </p>
      </aside>

      {/* Native Presentation Modal (<dialog>) for Projecting on Screen */}
      <dialog
        ref={dialogRef}
        className="rz-present-dialog"
        aria-labelledby={presentTitleId}
        {...({ closedby: "any" } as Record<string, string>)}
      >
        <div className="rz-present-shell">
          <WinnerConfetti burstKey={presentConfettiKey} />

          <header className="rz-present-head">
            <div>
              <h2 id={presentTitleId} className="rz-present-title">
                {mode === "wheel" ? "วงล้อสุ่มผู้โชคดี" : "จับฉลากผู้โชคดี"}
              </h2>
              <p className="rz-present-sub rz-num">
                เหลือในกอง {availablePool.length.toLocaleString()} / {allItems.length.toLocaleString()} รายการ
              </p>
            </div>
            <div className="rz-present-head-actions">
              <button
                type="button"
                className={`rz-util-btn${soundEnabled ? " is-on" : ""}`}
                aria-pressed={soundEnabled}
                onClick={() => setSoundEnabled((prev) => !prev)}
              >
                {soundEnabled ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
                <span>{soundEnabled ? "เสียงเปิด" : "เสียงปิด"}</span>
              </button>
              <button
                type="button"
                className="secondary-button rz-pressable"
                onClick={() => setPresentOpen(false)}
                aria-label="ปิดโหมดฉายขึ้นจอ"
              >
                <X size={16} aria-hidden="true" /> ปิด
              </button>
            </div>
          </header>

          <div className="rz-present-body">
            {mode === "wheel" ? (
              <SpinWheel
                items={availablePool}
                spinning={spinning}
                soundEnabled={soundEnabled}
                onSpinStart={handleWheelSpinStart}
                onSpinComplete={handleWheelSpinComplete}
                onRequestSpin={triggerWheelSpin}
                spinSignal={presentWheelSignal}
                size="large"
              />
            ) : (
              <div className={`rz-present-slot${spinning ? " is-spinning" : ""}`}>
                {reelPreview.length > 0 ? (
                  <p className="rz-present-winner-big">{reelPreview.join(" · ")}</p>
                ) : (
                  <p className="rz-present-waiting">พร้อมสุ่มแล้ว</p>
                )}
              </div>
            )}

            {mode === "wheel" && latestPicked.length > 0 && !spinning && (
              <div className="rz-present-winner-banner">
                <span>ผู้ที่ได้รับเลือก</span>
                <strong>{stageWinnerText}</strong>
              </div>
            )}

            <div className="rz-stage-cta-row">
              <button
                type="button"
                className="primary-button rz-spin-cta"
                disabled={availablePool.length === 0 || spinning}
                onClick={mode === "wheel" ? triggerWheelSpin : triggerDraw}
              >
                {mode === "wheel" ? <Disc3 size={18} aria-hidden="true" /> : <Shuffle size={18} aria-hidden="true" />}
                {spinning ? "กำลังสุ่ม…" : mode === "wheel" ? "หมุนวงล้อ" : "สุ่มเลย"}
              </button>
            </div>
          </div>
        </div>
      </dialog>
    </div>
  );
}
