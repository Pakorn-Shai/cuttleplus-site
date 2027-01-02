"use client";

import { useMemo } from "react";
import {
  FINGER_LABELS_TH,
  findKeyForChar,
  getKeyboardRows,
} from "@/core/tools/typing/layouts";
import type { KeyErrorStat } from "@/core/tools/typing/types";

interface VirtualKeyboardProps {
  layout: "th" | "en";
  expectedChar?: string;
  pressedCodes: Set<string>;
  isShiftHeld?: boolean;
  heatmapStats?: Record<string, KeyErrorStat>;
  showFingerGuide?: boolean;
}

export function VirtualKeyboard({
  layout,
  expectedChar,
  pressedCodes,
  isShiftHeld = false,
  heatmapStats,
  showFingerGuide = true,
}: VirtualKeyboardProps) {
  const rows = useMemo(() => getKeyboardRows(layout), [layout]);
  const target = useMemo(
    () => findKeyForChar(expectedChar, layout),
    [expectedChar, layout],
  );

  const showShiftLayer = isShiftHeld || Boolean(target?.needsShift);

  function getHeatLevel(charNormal: string, charShift: string): "ok" | "warn" | "hot" | null {
    if (!heatmapStats) return null;
    const s1 = charNormal ? heatmapStats[charNormal] : undefined;
    const s2 = charShift ? heatmapStats[charShift] : undefined;
    const hits = (s1?.hits ?? 0) + (s2?.hits ?? 0);
    const misses = (s1?.misses ?? 0) + (s2?.misses ?? 0);
    const total = hits + misses;
    if (total === 0) return null;
    const rate = misses / total;
    if (misses >= 3 || rate >= 0.35) return "hot";
    if (misses >= 1) return "warn";
    return "ok";
  }

  return (
    <div className="ts-keyboard-shell" aria-label="แป้นพิมพ์จำลองและตำแหน่งนิ้ว">
      {showFingerGuide && (
        <div className="ts-finger-bar">
          {target ? (
            <>
              <span className={`ts-finger-dot finger-${target.key.finger}`} aria-hidden="true" />
              <span className="ts-finger-hint">
                {target.needsShift ? (
                  <>
                    กด <strong>Shift ({target.shiftSide === "ShiftLeft" ? "ซ้าย" : "ขวา"})</strong> +{" "}
                    <strong>{FINGER_LABELS_TH[target.key.finger]}</strong>
                  </>
                ) : (
                  <>
                    ใช้ <strong>{FINGER_LABELS_TH[target.key.finger]}</strong>
                  </>
                )}
              </span>
              <span className="ts-next-key-chip" aria-live="off">
                ปุ่มถัดไป: <kbd>{expectedChar === " " ? "Space" : expectedChar}</kbd>
              </span>
            </>
          ) : (
            <span className="ts-finger-hint">วางนิ้วบนแป้นเหย้าแล้วเริ่มพิมพ์ได้เลย</span>
          )}
        </div>
      )}

      <div className="ts-keyboard-grid" role="presentation">
        {rows.map((row, rowIdx) => (
          <div className="ts-kb-row" key={rowIdx}>
            {row.map((keyDef) => {
              const isTargetKey = target?.key.code === keyDef.code;
              const isShiftTarget =
                Boolean(target?.needsShift) && target?.shiftSide === keyDef.code;
              const isPressed = pressedCodes.has(keyDef.code);
              const heat = keyDef.isModifier
                ? null
                : getHeatLevel(keyDef.normal, keyDef.shift);

              const primaryGlyph = keyDef.label
                ? keyDef.label
                : showShiftLayer
                  ? keyDef.shift
                  : keyDef.normal;
              const secondaryGlyph =
                !keyDef.label && keyDef.normal !== keyDef.shift
                  ? showShiftLayer
                    ? keyDef.normal
                    : keyDef.shift
                  : "";

              const classes = [
                "ts-key",
                `finger-${keyDef.finger}`,
                keyDef.isModifier ? "is-mod" : "",
                keyDef.homeBump ? "has-bump" : "",
                isTargetKey ? "is-target" : "",
                isShiftTarget ? "is-shift-target" : "",
                isPressed ? "is-pressed" : "",
                heat ? `heat-${heat}` : "",
              ]
                .filter(Boolean)
                .join(" ");

              return (
                <div
                  key={keyDef.code}
                  className={classes}
                  style={{ flex: keyDef.width ?? 1 }}
                  aria-hidden="true"
                >
                  {secondaryGlyph && <span className="ts-key-sub">{secondaryGlyph}</span>}
                  <span className="ts-key-main">{primaryGlyph}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
