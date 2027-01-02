"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { randomizerSound, secureRandomInt } from "@/core/tools/randomizer/engine";

interface WheelSliceStyle {
  bg: string;
  fg: string;
}

const WHEEL_PALETTE: WheelSliceStyle[] = [
  { bg: "#F28C38", fg: "#FFFFFF" }, // Terracotta orange (brand accent)
  { bg: "#3A7D6B", fg: "#FFFFFF" }, // Deep sage
  { bg: "#E6B84C", fg: "#252525" }, // Warm ochre
  { bg: "#3F5E78", fg: "#FFFFFF" }, // Slate blue
  { bg: "#D6634B", fg: "#FFFFFF" }, // Rust coral
  { bg: "#6F8F54", fg: "#FFFFFF" }, // Olive leaf
  { bg: "#DFC9A6", fg: "#252525" }, // Warm paper sand
  { bg: "#7A4F6A", fg: "#FFFFFF" }, // Earth plum
];

const MAX_VISUAL_SLICES = 28;
const SPIN_DURATION_MS = 3800;

interface SpinWheelProps {
  items: string[];
  spinning: boolean;
  soundEnabled: boolean;
  onSpinStart: () => void;
  onSpinComplete: (winner: string) => void;
  onRequestSpin?: () => void;
  spinSignal: number;
  size?: "default" | "large";
}

function getSliceStyle(index: number, total: number): WheelSliceStyle {
  let colorIdx = index % WHEEL_PALETTE.length;
  // Prevent the last slice from colliding with slice 0
  if (total > 1 && index === total - 1 && colorIdx === 0) {
    colorIdx = 2;
  }
  return WHEEL_PALETTE[colorIdx];
}

function fitLabelToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const chars = Array.from(text);
  let low = 1;
  let high = chars.length;
  let best = "…";
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const candidate = `${chars.slice(0, mid).join("")}…`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      best = candidate;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return best;
}

function normalizeAngle(rad: number): number {
  const twoPi = Math.PI * 2;
  return ((rad % twoPi) + twoPi) % twoPi;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function SpinWheel({
  items,
  spinning,
  soundEnabled,
  onSpinStart,
  onSpinComplete,
  onRequestSpin,
  spinSignal,
  size = "default",
}: SpinWheelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<HTMLDivElement | null>(null);
  const rotationRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastSignalRef = useRef(spinSignal);
  const soundEnabledRef = useRef(soundEnabled);
  // Keep the landed wheel slices visible after a spin finishes even if excludeWinners removes the winner from `items`
  const landedStateRef = useRef<{
    slices: string[];
    expectedPostSpinSignature: string | null;
    consumedPostSpinUpdate: boolean;
  } | null>(null);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  // Representative slices for idle state (caps dense Excel lists to 28 clean segments)
  const idleSlices = useMemo(() => {
    if (items.length <= MAX_VISUAL_SLICES) return items;
    const step = items.length / MAX_VISUAL_SLICES;
    return Array.from({ length: MAX_VISUAL_SLICES }, (_, i) => items[Math.floor(i * step)]);
  }, [items]);

  const itemsSignature = useMemo(
    () => `${items.length}:${items.slice(0, 6).join("|")}:${items.slice(-3).join("|")}`,
    [items],
  );

  const isSampled = items.length > MAX_VISUAL_SLICES;

  const drawWheel = useCallback(
    (angleRad: number, slices: string[]) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssSize = size === "large" ? 440 : 352;
      if (canvas.width !== cssSize * dpr || canvas.height !== cssSize * dpr) {
        canvas.width = cssSize * dpr;
        canvas.height = cssSize * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssSize, cssSize);

      const cx = cssSize / 2;
      const cy = cssSize / 2;
      const outerRadius = cssSize / 2 - 10;
      const wheelRadius = outerRadius - 9;

      // Outer warm editorial rim
      ctx.beginPath();
      ctx.arc(cx, cy, outerRadius, 0, Math.PI * 2);
      ctx.fillStyle = "#E8DFD0";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#D4C6AE";
      ctx.stroke();

      if (slices.length === 0) {
        ctx.beginPath();
        ctx.arc(cx, cy, wheelRadius, 0, Math.PI * 2);
        ctx.fillStyle = "#FBF9F5";
        ctx.fill();

        ctx.fillStyle = "#6E6A63";
        ctx.font = '600 15px "Noto Sans Thai", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("เพิ่มรายการเพื่อเริ่มหมุนวงล้อ", cx, cy);
        ctx.restore();
        return;
      }

      const sliceCount = slices.length;
      const sliceArc = (Math.PI * 2) / sliceCount;

      // Draw slices
      for (let i = 0; i < sliceCount; i++) {
        const startAngle = angleRad + i * sliceArc;
        const endAngle = startAngle + sliceArc;
        const style = getSliceStyle(i, sliceCount);

        ctx.beginPath();
        if (sliceCount === 1) {
          ctx.arc(cx, cy, wheelRadius, 0, Math.PI * 2);
        } else {
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, wheelRadius, startAngle, endAngle);
          ctx.closePath();
        }
        ctx.fillStyle = style.bg;
        ctx.fill();

        // Subtle slice divider (skip radial seam when only 1 slice)
        if (sliceCount > 1) {
          ctx.lineWidth = sliceCount > 18 ? 1 : 1.5;
          ctx.strokeStyle = "rgba(251, 249, 245, 0.72)";
          ctx.stroke();
        }

        // Label
        const midAngle = startAngle + sliceArc / 2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(midAngle);
        ctx.textAlign = "right";
        ctx.textBaseline = "middle";
        ctx.fillStyle = style.fg;

        const fontSize =
          sliceCount <= 6 ? 14 : sliceCount <= 12 ? 12.5 : sliceCount <= 20 ? 11 : 9.5;
        const hubRadius = size === "large" ? 38 : 32;
        const outerPad = 14;
        const innerPad = 12;
        const maxTextWidth = Math.max(44, wheelRadius - outerPad - (hubRadius + innerPad));
        ctx.font = `700 ${fontSize}px "Noto Sans Thai", system-ui, sans-serif`;

        const label = fitLabelToWidth(ctx, slices[i], maxTextWidth);
        ctx.fillText(label, wheelRadius - outerPad, 0);
        ctx.restore();
      }

      // Subtle brass rim pegs at each boundary
      const pegCount = sliceCount === 1 ? 6 : sliceCount;
      const pegArc = (Math.PI * 2) / pegCount;
      for (let i = 0; i < pegCount; i++) {
        const pegAngle = angleRad + i * pegArc;
        const px = cx + Math.cos(pegAngle) * (outerRadius - 4.5);
        const py = cy + Math.sin(pegAngle) * (outerRadius - 4.5);
        ctx.beginPath();
        ctx.arc(px, py, pegCount > 20 ? 2 : 2.7, 0, Math.PI * 2);
        ctx.fillStyle = "#FBF9F5";
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = "#B9A98D";
        ctx.stroke();
      }

      // Center hub ring
      ctx.beginPath();
      ctx.arc(cx, cy, size === "large" ? 36 : 30, 0, Math.PI * 2);
      ctx.fillStyle = "#FBF9F5";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#E2D9C8";
      ctx.stroke();

      ctx.restore();
    },
    [size],
  );

  // Initial / reactive draw when idle
  useEffect(() => {
    if (spinning) return;

    const landed = landedStateRef.current;
    if (landed) {
      // Right after spin completes, keep showing the landed wheel so it doesn't snap to a different slice!
      if (!landed.consumedPostSpinUpdate) {
        landed.expectedPostSpinSignature = itemsSignature;
        landed.consumedPostSpinUpdate = true;
        drawWheel(rotationRef.current, landed.slices);
        return;
      }
      // If `items` hasn't changed since post-spin (e.g. only `size` changed), keep drawing landed slices
      if (landed.expectedPostSpinSignature === itemsSignature) {
        drawWheel(rotationRef.current, landed.slices);
        return;
      }
      // User manually edited items / reset history / switched presets -> clear landed freeze
      landedStateRef.current = null;
    }

    drawWheel(rotationRef.current, idleSlices);
  }, [drawWheel, idleSlices, itemsSignature, size, spinning]);

  // Cancel RAF on unmount
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const kickPointer = () => {
    const el = pointerRef.current;
    if (!el || typeof el.animate !== "function") return;
    el.animate(
      [
        { transform: "translateX(-50%) rotate(0deg)" },
        { transform: "translateX(-50%) rotate(-18deg)", offset: 0.35 },
        { transform: "translateX(-50%) rotate(4deg)", offset: 0.75 },
        { transform: "translateX(-50%) rotate(0deg)" },
      ],
      { duration: 110, easing: "ease-out" },
    );
  };

  // Trigger spin when spinSignal increments
  useEffect(() => {
    if (spinSignal === lastSignalRef.current) return;
    lastSignalRef.current = spinSignal;

    if (items.length === 0 || spinning) return;

    landedStateRef.current = null;

    // 1. Fair cryptographic winner selection across FULL pool
    const winnerPoolIndex = secureRandomInt(items.length);
    const chosenWinner = items[winnerPoolIndex];

    // 2. Build visual slices guaranteeing the winner is present cleanly
    let spinSlices: string[];
    let winnerVisualIndex: number;

    if (items.length <= MAX_VISUAL_SLICES) {
      spinSlices = [...items];
      winnerVisualIndex = winnerPoolIndex;
    } else {
      const sampled: string[] = [chosenWinner];
      const step = items.length / (MAX_VISUAL_SLICES - 1);
      for (let i = 0; i < MAX_VISUAL_SLICES - 1; i++) {
        const idx = Math.floor(i * step);
        if (idx !== winnerPoolIndex) {
          sampled.push(items[idx]);
        } else {
          sampled.push(items[(idx + 1) % items.length]);
        }
      }
      // Put winner in a varied position
      winnerVisualIndex = secureRandomInt(sampled.length);
      const tmp = sampled[0];
      sampled[0] = sampled[winnerVisualIndex];
      sampled[winnerVisualIndex] = tmp;
      spinSlices = sampled;
    }

    onSpinStart();

    const sliceCount = spinSlices.length;
    const sliceArc = (Math.PI * 2) / sliceCount;
    const pointerAngle = -Math.PI / 2; // 12 o'clock

    // Target a slightly randomized spot inside the middle 64% of the winning slice
    const innerJitter = (Math.random() - 0.5) * sliceArc * 0.64;
    const targetSliceCenter = winnerVisualIndex * sliceArc + sliceArc / 2 + innerJitter;
    const desiredFinalMod = normalizeAngle(pointerAngle - targetSliceCenter);

    if (prefersReducedMotion()) {
      rotationRef.current = desiredFinalMod;
      landedStateRef.current = {
        slices: spinSlices,
        expectedPostSpinSignature: null,
        consumedPostSpinUpdate: false,
      };
      drawWheel(desiredFinalMod, spinSlices);
      if (soundEnabledRef.current) randomizerSound.playWin();
      onSpinComplete(chosenWinner);
      return;
    }

    const startRotation = rotationRef.current;
    const currentMod = normalizeAngle(startRotation);
    const deltaToTarget = normalizeAngle(desiredFinalMod - currentMod);
    const extraFullTurns = (5 + secureRandomInt(3)) * Math.PI * 2;
    const totalDelta = extraFullTurns + deltaToTarget;
    const startTime = performance.now();

    let lastPegIndex = Math.floor(normalizeAngle(pointerAngle - startRotation) / sliceArc);

    const stepFrame = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / SPIN_DURATION_MS);
      // Smooth physical deceleration (power 4.2 ease-out)
      const eased = 1 - Math.pow(1 - progress, 4.2);
      const currentAngle = startRotation + totalDelta * eased;

      rotationRef.current = currentAngle;
      drawWheel(currentAngle, spinSlices);

      // Detect slice boundary crossing under top pointer for peg tick
      const currentPegIndex = Math.floor(normalizeAngle(pointerAngle - currentAngle) / sliceArc);
      if (currentPegIndex !== lastPegIndex && progress < 0.995) {
        lastPegIndex = currentPegIndex;
        kickPointer();
        if (soundEnabledRef.current) {
          const pitch = 0.9 + (1 - progress) * 0.35;
          randomizerSound.playTick(pitch);
        }
      }

      if (progress < 1) {
        rafRef.current = window.requestAnimationFrame(stepFrame);
      } else {
        rafRef.current = null;
        landedStateRef.current = {
          slices: spinSlices,
          expectedPostSpinSignature: null,
          consumedPostSpinUpdate: false,
        };
        if (soundEnabledRef.current) randomizerSound.playWin();
        onSpinComplete(chosenWinner);
      }
    };

    rafRef.current = window.requestAnimationFrame(stepFrame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinSignal]);

  const handleHubSpin = () => {
    if (items.length === 0 || spinning) return;
    onRequestSpin?.();
  };

  return (
    <div className={`rz-wheel-wrap${size === "large" ? " is-large" : ""}`}>
      <div
        ref={pointerRef}
        className={`rz-wheel-pointer${spinning ? " is-ticking" : ""}`}
        aria-hidden="true"
      >
        <svg width="30" height="36" viewBox="0 0 30 36" fill="none">
          <path
            d="M15 34L4.5 11.5C3.5 9.3 4.2 6.6 6.2 5.2C8.8 3.3 11.9 2.5 15 2.5C18.1 2.5 21.2 3.3 23.8 5.2C25.8 6.6 26.5 9.3 25.5 11.5L15 34Z"
            fill="#252525"
            stroke="#FBF9F5"
            strokeWidth="2.5"
          />
          <circle cx="15" cy="11" r="3.2" fill="#F28C38" />
        </svg>
      </div>

      <div className="rz-wheel-canvas-frame">
        <canvas
          ref={canvasRef}
          className="rz-wheel-canvas"
          role="img"
          aria-label={`วงล้อสุ่มที่มี ${items.length} รายการ`}
        />
        <button
          type="button"
          className="rz-wheel-hub-btn"
          onClick={handleHubSpin}
          disabled={items.length === 0 || spinning}
          aria-label={spinning ? "กำลังหมุนวงล้อ" : "หมุนวงล้อสุ่ม"}
        >
          <span>{spinning ? "…" : "หมุน"}</span>
        </button>
      </div>

      {isSampled && (
        <p className="rz-wheel-sample-note">
          แสดงบนวงล้อ {MAX_VISUAL_SLICES} ช่องจากทั้งหมด {items.length.toLocaleString()} รายการ · โอกาสสุ่มเท่ากันทุกรายการ
        </p>
      )}
    </div>
  );
}
