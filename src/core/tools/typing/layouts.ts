import type { FingerId, LanguageId, LanguageMeta } from "./types";

export const LANGUAGE_LIST: LanguageMeta[] = [
  {
    id: "th",
    shortLabel: "TH",
    nativeName: "ภาษาไทย",
    thaiName: "ไทย (เกดมณี)",
    htmlLang: "th",
    layoutLabel: "Kedmanee",
    supportsCjkModes: false,
  },
  {
    id: "en",
    shortLabel: "EN",
    nativeName: "English",
    thaiName: "อังกฤษ (QWERTY)",
    htmlLang: "en",
    layoutLabel: "QWERTY",
    supportsCjkModes: false,
  },
  {
    id: "hk",
    shortLabel: "HK",
    nativeName: "廣東話",
    thaiName: "ฮ่องกง (กวางตุ้ง)",
    htmlLang: "zh-HK",
    layoutLabel: "粵拼 Jyutping / IME",
    supportsCjkModes: true,
    romanizationLabel: "粵拼 Jyutping",
    imeLabel: "OS IME (倉頡/速成)",
  },
  {
    id: "cn",
    shortLabel: "CN",
    nativeName: "普通话",
    thaiName: "จีนกลาง",
    htmlLang: "zh-CN",
    layoutLabel: "拼音 Pinyin / IME",
    supportsCjkModes: true,
    romanizationLabel: "拼音 Pinyin",
    imeLabel: "OS IME (拼音/五笔)",
  },
];

export const LANGUAGE_MAP: Record<LanguageId, LanguageMeta> = {
  th: LANGUAGE_LIST[0],
  en: LANGUAGE_LIST[1],
  hk: LANGUAGE_LIST[2],
  cn: LANGUAGE_LIST[3],
};

export interface VirtualKeyDef {
  /** Physical KeyboardEvent.code (e.g. "KeyA", "Digit1", "Space") */
  code: string;
  normal: string;
  shift: string;
  finger: FingerId;
  /** Relative width multiplier (default 1) */
  width?: number;
  /** Special label for modifier/action keys */
  label?: string;
  isModifier?: boolean;
  /** Home row bump indicator (F/J or ด/่) */
  homeBump?: boolean;
}

export const FINGER_LABELS_TH: Record<FingerId, string> = {
  "l-pinky": "นิ้วก้อยซ้าย",
  "l-ring": "นิ้วนางซ้าย",
  "l-middle": "นิ้วกลางซ้าย",
  "l-index": "นิ้วชี้ซ้าย",
  "r-index": "นิ้วชี้ขวา",
  "r-middle": "นิ้วกลางขวา",
  "r-ring": "นิ้วนางขวา",
  "r-pinky": "นิ้วก้อยขวา",
  thumb: "นิ้วโป้ง",
};

export const QWERTY_ROWS: VirtualKeyDef[][] = [
  [
    { code: "Backquote", normal: "`", shift: "~", finger: "l-pinky" },
    { code: "Digit1", normal: "1", shift: "!", finger: "l-pinky" },
    { code: "Digit2", normal: "2", shift: "@", finger: "l-ring" },
    { code: "Digit3", normal: "3", shift: "#", finger: "l-middle" },
    { code: "Digit4", normal: "4", shift: "$", finger: "l-index" },
    { code: "Digit5", normal: "5", shift: "%", finger: "l-index" },
    { code: "Digit6", normal: "6", shift: "^", finger: "r-index" },
    { code: "Digit7", normal: "7", shift: "&", finger: "r-index" },
    { code: "Digit8", normal: "8", shift: "*", finger: "r-middle" },
    { code: "Digit9", normal: "9", shift: "(", finger: "r-ring" },
    { code: "Digit0", normal: "0", shift: ")", finger: "r-pinky" },
    { code: "Minus", normal: "-", shift: "_", finger: "r-pinky" },
    { code: "Equal", normal: "=", shift: "+", finger: "r-pinky" },
    { code: "Backspace", normal: "", shift: "", finger: "r-pinky", width: 1.8, label: "⌫", isModifier: true },
  ],
  [
    { code: "Tab", normal: "", shift: "", finger: "l-pinky", width: 1.4, label: "Tab", isModifier: true },
    { code: "KeyQ", normal: "q", shift: "Q", finger: "l-pinky" },
    { code: "KeyW", normal: "w", shift: "W", finger: "l-ring" },
    { code: "KeyE", normal: "e", shift: "E", finger: "l-middle" },
    { code: "KeyR", normal: "r", shift: "R", finger: "l-index" },
    { code: "KeyT", normal: "t", shift: "T", finger: "l-index" },
    { code: "KeyY", normal: "y", shift: "Y", finger: "r-index" },
    { code: "KeyU", normal: "u", shift: "U", finger: "r-index" },
    { code: "KeyI", normal: "i", shift: "I", finger: "r-middle" },
    { code: "KeyO", normal: "o", shift: "O", finger: "r-ring" },
    { code: "KeyP", normal: "p", shift: "P", finger: "r-pinky" },
    { code: "BracketLeft", normal: "[", shift: "{", finger: "r-pinky" },
    { code: "BracketRight", normal: "]", shift: "}", finger: "r-pinky" },
    { code: "Backslash", normal: "\\", shift: "|", finger: "r-pinky", width: 1.4 },
  ],
  [
    { code: "CapsLock", normal: "", shift: "", finger: "l-pinky", width: 1.7, label: "Caps", isModifier: true },
    { code: "KeyA", normal: "a", shift: "A", finger: "l-pinky" },
    { code: "KeyS", normal: "s", shift: "S", finger: "l-ring" },
    { code: "KeyD", normal: "d", shift: "D", finger: "l-middle" },
    { code: "KeyF", normal: "f", shift: "F", finger: "l-index", homeBump: true },
    { code: "KeyG", normal: "g", shift: "G", finger: "l-index" },
    { code: "KeyH", normal: "h", shift: "H", finger: "r-index" },
    { code: "KeyJ", normal: "j", shift: "J", finger: "r-index", homeBump: true },
    { code: "KeyK", normal: "k", shift: "K", finger: "r-middle" },
    { code: "KeyL", normal: "l", shift: "L", finger: "r-ring" },
    { code: "Semicolon", normal: ";", shift: ":", finger: "r-pinky" },
    { code: "Quote", normal: "'", shift: "\"", finger: "r-pinky" },
    { code: "Enter", normal: "", shift: "", finger: "r-pinky", width: 2.1, label: "Enter", isModifier: true },
  ],
  [
    { code: "ShiftLeft", normal: "", shift: "", finger: "l-pinky", width: 2.2, label: "Shift", isModifier: true },
    { code: "KeyZ", normal: "z", shift: "Z", finger: "l-pinky" },
    { code: "KeyX", normal: "x", shift: "X", finger: "l-ring" },
    { code: "KeyC", normal: "c", shift: "C", finger: "l-middle" },
    { code: "KeyV", normal: "v", shift: "V", finger: "l-index" },
    { code: "KeyB", normal: "b", shift: "B", finger: "l-index" },
    { code: "KeyN", normal: "n", shift: "N", finger: "r-index" },
    { code: "KeyM", normal: "m", shift: "M", finger: "r-index" },
    { code: "Comma", normal: ",", shift: "<", finger: "r-middle" },
    { code: "Period", normal: ".", shift: ">", finger: "r-ring" },
    { code: "Slash", normal: "/", shift: "?", finger: "r-pinky" },
    { code: "ShiftRight", normal: "", shift: "", finger: "r-pinky", width: 2.6, label: "Shift", isModifier: true },
  ],
  [
    { code: "Space", normal: " ", shift: " ", finger: "thumb", width: 6.4, label: "Space" },
  ],
];

export const KEDMANEE_ROWS: VirtualKeyDef[][] = [
  [
    { code: "Backquote", normal: "_", shift: "%", finger: "l-pinky" },
    { code: "Digit1", normal: "ๅ", shift: "+", finger: "l-pinky" },
    { code: "Digit2", normal: "/", shift: "๑", finger: "l-ring" },
    { code: "Digit3", normal: "-", shift: "๒", finger: "l-middle" },
    { code: "Digit4", normal: "ภ", shift: "๓", finger: "l-index" },
    { code: "Digit5", normal: "ถ", shift: "๔", finger: "l-index" },
    { code: "Digit6", normal: "ุ", shift: "ู", finger: "r-index" },
    { code: "Digit7", normal: "ึ", shift: "฿", finger: "r-index" },
    { code: "Digit8", normal: "ค", shift: "๕", finger: "r-middle" },
    { code: "Digit9", normal: "ต", shift: "๖", finger: "r-ring" },
    { code: "Digit0", normal: "จ", shift: "๗", finger: "r-pinky" },
    { code: "Minus", normal: "ข", shift: "๘", finger: "r-pinky" },
    { code: "Equal", normal: "ช", shift: "๙", finger: "r-pinky" },
    { code: "Backspace", normal: "", shift: "", finger: "r-pinky", width: 1.8, label: "⌫", isModifier: true },
  ],
  [
    { code: "Tab", normal: "", shift: "", finger: "l-pinky", width: 1.4, label: "Tab", isModifier: true },
    { code: "KeyQ", normal: "ๆ", shift: "๐", finger: "l-pinky" },
    { code: "KeyW", normal: "ไ", shift: "\"", finger: "l-ring" },
    { code: "KeyE", normal: "ำ", shift: "ฎ", finger: "l-middle" },
    { code: "KeyR", normal: "พ", shift: "ฑ", finger: "l-index" },
    { code: "KeyT", normal: "ะ", shift: "ธ", finger: "l-index" },
    { code: "KeyY", normal: "ั", shift: "ํ", finger: "r-index" },
    { code: "KeyU", normal: "ี", shift: "๊", finger: "r-index" },
    { code: "KeyI", normal: "ร", shift: "ณ", finger: "r-middle" },
    { code: "KeyO", normal: "น", shift: "ฯ", finger: "r-ring" },
    { code: "KeyP", normal: "ย", shift: "ญ", finger: "r-pinky" },
    { code: "BracketLeft", normal: "บ", shift: "ฐ", finger: "r-pinky" },
    { code: "BracketRight", normal: "ล", shift: ",", finger: "r-pinky" },
    { code: "Backslash", normal: "ฃ", shift: "ฅ", finger: "r-pinky", width: 1.4 },
  ],
  [
    { code: "CapsLock", normal: "", shift: "", finger: "l-pinky", width: 1.7, label: "Caps", isModifier: true },
    { code: "KeyA", normal: "ฟ", shift: "ฤ", finger: "l-pinky" },
    { code: "KeyS", normal: "ห", shift: "ฆ", finger: "l-ring" },
    { code: "KeyD", normal: "ก", shift: "ฏ", finger: "l-middle" },
    { code: "KeyF", normal: "ด", shift: "โ", finger: "l-index", homeBump: true },
    { code: "KeyG", normal: "เ", shift: "ฌ", finger: "l-index" },
    { code: "KeyH", normal: "้", shift: "็", finger: "r-index" },
    { code: "KeyJ", normal: "่", shift: "๋", finger: "r-index", homeBump: true },
    { code: "KeyK", normal: "า", shift: "ษ", finger: "r-middle" },
    { code: "KeyL", normal: "ส", shift: "ศ", finger: "r-ring" },
    { code: "Semicolon", normal: "ว", shift: "ซ", finger: "r-pinky" },
    { code: "Quote", normal: "ง", shift: ".", finger: "r-pinky" },
    { code: "Enter", normal: "", shift: "", finger: "r-pinky", width: 2.1, label: "Enter", isModifier: true },
  ],
  [
    { code: "ShiftLeft", normal: "", shift: "", finger: "l-pinky", width: 2.2, label: "Shift", isModifier: true },
    { code: "KeyZ", normal: "ผ", shift: "(", finger: "l-pinky" },
    { code: "KeyX", normal: "ป", shift: ")", finger: "l-ring" },
    { code: "KeyC", normal: "แ", shift: "ฉ", finger: "l-middle" },
    { code: "KeyV", normal: "อ", shift: "ฮ", finger: "l-index" },
    { code: "KeyB", normal: "ิ", shift: "ฺ", finger: "l-index" },
    { code: "KeyN", normal: "ื", shift: "์", finger: "r-index" },
    { code: "KeyM", normal: "ท", shift: "?", finger: "r-index" },
    { code: "Comma", normal: "ม", shift: "ฒ", finger: "r-middle" },
    { code: "Period", normal: "ใ", shift: "ฬ", finger: "r-ring" },
    { code: "Slash", normal: "ฝ", shift: "ฦ", finger: "r-pinky" },
    { code: "ShiftRight", normal: "", shift: "", finger: "r-pinky", width: 2.6, label: "Shift", isModifier: true },
  ],
  [
    { code: "Space", normal: " ", shift: " ", finger: "thumb", width: 6.4, label: "Space" },
  ],
];

export interface KeyLookupResult {
  key: VirtualKeyDef;
  needsShift: boolean;
  shiftSide?: "ShiftLeft" | "ShiftRight";
}

export function getKeyboardRows(layout: "th" | "en"): VirtualKeyDef[][] {
  return layout === "th" ? KEDMANEE_ROWS : QWERTY_ROWS;
}

export function findKeyForChar(
  char: string | undefined,
  layout: "th" | "en",
): KeyLookupResult | null {
  if (!char) return null;
  const rows = getKeyboardRows(layout);
  for (const row of rows) {
    for (const key of row) {
      if (key.isModifier) continue;
      if (key.normal === char) {
        return { key, needsShift: false };
      }
      if (key.shift === char) {
        const isLeftHand =
          key.finger === "l-pinky" ||
          key.finger === "l-ring" ||
          key.finger === "l-middle" ||
          key.finger === "l-index";
        return {
          key,
          needsShift: true,
          shiftSide: isLeftHand ? "ShiftRight" : "ShiftLeft",
        };
      }
    }
  }
  return null;
}

/** Check if user is likely typing on the wrong OS keyboard layout */
export function detectLayoutMismatch(
  typedChar: string,
  expectedChar: string | undefined,
  language: LanguageId,
  isCjkIme: boolean,
): string | null {
  if (!typedChar || !expectedChar || isCjkIme) return null;

  const isThaiExpected = /[\u0E00-\u0E7F]/.test(expectedChar);
  const isThaiTyped = /[\u0E00-\u0E7F]/.test(typedChar);
  const isAsciiLetterTyped = /^[a-zA-Z;,'./[\]\\`]$/.test(typedChar);
  const isAsciiExpected = /^[a-zA-Z0-9\s]$/.test(expectedChar);

  if (language === "th" && isThaiExpected && isAsciiLetterTyped) {
    return "แป้นพิมพ์ยังเป็นภาษาอังกฤษอยู่ — กรุณาสลับภาษาเป็นไทย (Kedmanee)";
  }
  if (language !== "th" && isAsciiExpected && isThaiTyped) {
    return "แป้นพิมพ์ยังเป็นภาษาไทยอยู่ — กรุณาสลับภาษาเป็นอังกฤษ (EN)";
  }
  return null;
}
