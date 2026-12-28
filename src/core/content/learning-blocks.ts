import type { ContentBlock } from "./types";

export type LearningBlock = Extract<ContentBlock, { type: "executable-code" | "formula-example" | "automation-script" }>;

export function nativeLearningBlockType(type: LearningBlock["type"]) {
  if (type === "executable-code") return "executableCode";
  if (type === "formula-example") return "formulaExample";
  return "automationScript";
}

