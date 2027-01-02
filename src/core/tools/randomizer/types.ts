export type RandomizerMode = "wheel" | "draw" | "teams" | "order";

export interface SheetData {
  name: string;
  rawRows: string[][];
  maxCols: number;
  hasHeaderDefault: boolean;
}

export interface WinnerRecord {
  id: string;
  round: number;
  items: string[];
  mode: "wheel" | "draw";
  timestamp: number;
}

export interface TeamGroup {
  index: number;
  name: string;
  members: string[];
}

export interface RandomizerPreset {
  id: string;
  label: string;
  shortLabel: string;
  items: string[];
}

export interface UndoPayload {
  message: string;
  restore: () => void;
}
