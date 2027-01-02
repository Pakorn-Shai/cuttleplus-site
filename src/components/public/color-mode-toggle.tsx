"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useSyncExternalStore } from "react";

type ColorSchemePref = "system" | "light" | "dark";

const STORAGE_KEY = "kh-color-scheme";
const listeners = new Set<() => void>();

function readPreference(): ColorSchemePref {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    // ignore storage errors
  }
  return "system";
}

function writePreference(next: ColorSchemePref) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // ignore storage errors
  }
  applyColorScheme(next);
  listeners.forEach((cb) => cb());
}

function applyColorScheme(pref: ColorSchemePref) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (pref === "system") {
    delete root.dataset.colorScheme;
  } else {
    root.dataset.colorScheme = pref;
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      applyColorScheme(readPreference());
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

const NEXT_MAP: Record<ColorSchemePref, ColorSchemePref> = {
  system: "dark",
  dark: "light",
  light: "system",
};

const LABEL_MAP: Record<ColorSchemePref, string> = {
  system: "โหมดสี: ตามระบบ (คลิกเพื่อเปลี่ยนเป็นโหมดมืด)",
  dark: "โหมดสี: มืด (คลิกเพื่อเปลี่ยนเป็นโหมดสว่าง)",
  light: "โหมดสี: สว่าง (คลิกเพื่อใช้ตามระบบ)",
};

export function ColorModeToggle() {
  const pref = useSyncExternalStore<ColorSchemePref>(
    subscribe,
    readPreference,
    () => "system",
  );

  useEffect(() => {
    applyColorScheme(pref);
  }, [pref]);

  const Icon = pref === "dark" ? Moon : pref === "light" ? Sun : Monitor;

  return (
    <button
      type="button"
      className="icon-button color-mode-toggle"
      onClick={() => writePreference(NEXT_MAP[pref])}
      aria-label={LABEL_MAP[pref]}
      title={LABEL_MAP[pref]}
    >
      <Icon size={17} aria-hidden="true" />
    </button>
  );
}
