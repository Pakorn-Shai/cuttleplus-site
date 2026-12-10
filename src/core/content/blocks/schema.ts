import { z } from "zod";

export const sampleTableSchema = z.object({
  type: z.literal("table"),
  columns: z.array(z.string().trim().min(1).max(200)).min(1).max(20),
  rows: z.array(z.array(z.union([z.string().max(2000), z.number(), z.boolean(), z.null()])).max(20)).max(100),
}).refine((table) => table.rows.every((row) => row.length === table.columns.length), "Each row must have one value per column");

const inlineSpanSchema = z.object({
  text: z.string().max(8000),
  url: z.string().max(2000).optional(),
  style: z.enum(["bold", "italic", "code", "strike"]).optional(),
});

const outputScalarSchema = z.union([z.string().max(10_000), z.number(), z.boolean(), z.null()]);

export const structuredOutputSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("table"), columns: z.array(z.string().max(200)).max(50), rows: z.array(z.array(outputScalarSchema).max(50)).max(500), truncated: z.boolean().optional() }),
  z.object({ type: z.enum(["text", "json", "error"]), value: z.string().max(100_000) }),
]);

export const contentBlockSchema = z.discriminatedUnion("type", [
  z.object({ id: z.string(), type: z.literal("paragraph"), text: z.string() }),
  z.object({ id: z.string(), type: z.literal("rich-paragraph"), spans: z.array(inlineSpanSchema).min(1).max(200) }),
  z.object({ id: z.string(), type: z.literal("math"), tex: z.string().trim().min(1).max(2400) }),
  z.object({ id: z.string(), type: z.literal("diagram"), title: z.string().max(200), steps: z.array(z.string().trim().min(1).max(200)).min(2).max(12) }),
  z.object({ id: z.string(), type: z.literal("chart"), title: z.string().max(200), unit: z.string().max(24).optional(),
    points: z.array(z.object({ label: z.string().max(120), value: z.number().min(0).max(1e12) })).min(1).max(20) }),
  z.object({ id: z.string(), type: z.literal("comparison"), before: z.string().max(10000), after: z.string().max(10000) }),
  z.object({ id: z.string(), type: z.literal("query-example"), language: z.string().trim().min(1).max(80), code: z.string().trim().min(1).max(25000),
    input: sampleTableSchema, output: sampleTableSchema, explanation: z.string().trim().min(1).max(4000) }),
  z.object({ id: z.string(), type: z.literal("heading"), level: z.union([z.literal(2), z.literal(3)]), text: z.string() }),
  z.object({ id: z.string(), type: z.literal("callout"), tone: z.enum(["note", "tip", "warning"]), title: z.string(), text: z.string() }),
  z.object({ id: z.string(), type: z.literal("code"), language: z.string(), filename: z.string().optional(), code: z.string() }),
  z.object({ id: z.string(), type: z.literal("toggle"), title: z.string(), text: z.string(), open: z.boolean().optional() }),
  z.object({ id: z.string(), type: z.literal("quote"), text: z.string(), attribution: z.string().optional() }),
  z.object({ id: z.string(), type: z.literal("image"), src: z.string(), alt: z.string(), caption: z.string().optional(), width: z.number().optional(), height: z.number().optional() }),
  z.object({ id: z.string(), type: z.literal("embed"), url: z.string(), embedType: z.enum(["youtube", "vimeo", "other"]), caption: z.string().optional() }),
  z.object({ id: z.string(), type: z.literal("list"), items: z.array(z.string()), ordered: z.boolean().optional() }),
  z.object({
    id: z.string(), type: z.literal("executable-code"), language: z.enum(["sql", "javascript"]),
    dialect: z.enum(["duckdb", "sqlite", "tsql", "tsql-compatible"]).optional(),
    executionMode: z.enum(["admin-sandbox", "saved-output", "preview-only"]), code: z.string().max(200_000), compatibleCode: z.string().max(200_000).optional(),
    datasetId: z.string().max(160).optional(), datasetVersion: z.string().max(80).optional(), datasetChecksum: z.string().max(100).optional(), runtimeVersion: z.string().max(80).optional(),
    output: structuredOutputSchema.optional(), executedAt: z.string().datetime().optional(),
  }),
  z.object({
    id: z.string(), type: z.literal("formula-example"), engine: z.enum(["dax", "power-query-m", "excel", "google-sheets"]),
    artifactType: z.enum(["measure", "calculated-column", "calculated-table", "query", "cell-formula", "array-formula"]).optional(),
    title: z.string().max(240), expression: z.string().max(200_000), prerequisites: z.array(z.string().max(500)).max(50), compatibility: z.array(z.string().max(200)).max(30), locale: z.string().max(40).optional(),
    input: structuredOutputSchema.optional(), output: structuredOutputSchema.optional(), executionMode: z.enum(["saved-output", "preview-only"]), verifiedAt: z.string().datetime().optional(),
  }),
  z.object({
    id: z.string(), type: z.literal("automation-script"), platform: z.enum(["excel-vba", "word-vba", "outlook-vba", "google-apps-script"]),
    title: z.string().max(240), code: z.string().max(200_000), entryPoint: z.string().max(240).optional(), hostRequirements: z.array(z.string().max(500)).max(50),
    permissions: z.array(z.string().max(500)).max(50).optional(), triggers: z.array(z.string().max(500)).max(50).optional(), input: structuredOutputSchema.optional(), output: structuredOutputSchema.optional(),
    executionMode: z.enum(["saved-output", "preview-only"]), verifiedAt: z.string().datetime().optional(),
  }),
  // AEO blocks (Answer Engine Optimization)
  z.object({ id: z.string(), type: z.literal("summary"), text: z.string().max(5000) }),
  z.object({ id: z.string(), type: z.literal("direct-answer"), text: z.string().max(2000) }),
  z.object({ id: z.string(), type: z.literal("takeaways"), items: z.array(z.string().max(500)).max(20) }),
  z.object({ id: z.string(), type: z.literal("definition"), term: z.string().max(200), text: z.string().max(5000) }),
  z.object({ id: z.string(), type: z.literal("steps"), title: z.string().max(240).optional(), items: z.array(z.object({ step: z.string().max(2000), detail: z.string().max(5000).optional() })).max(50) }),
  z.object({ id: z.string(), type: z.literal("faq"), items: z.array(z.object({ question: z.string().max(500), answer: z.string().max(5000) })).max(50) }),
  z.object({ id: z.string(), type: z.literal("mistakes"), title: z.string().max(240).optional(), items: z.array(z.string().max(2000)).max(30) }),
  z.object({ id: z.string(), type: z.literal("limitations"), title: z.string().max(240).optional(), items: z.array(z.string().max(2000)).max(30) }),
  // Bookmark and attachment blocks
  z.object({ id: z.string(), type: z.literal("bookmark"), url: z.string().max(2000), title: z.string().max(500), description: z.string().max(2000).optional(), favicon: z.string().max(2000).optional() }),
  z.object({ id: z.string(), type: z.literal("attachment"), url: z.string().max(2000), fileName: z.string().max(500), fileSize: z.number().optional(), mimeType: z.string().max(200).optional() }),
  // Table block
  z.object({ id: z.string(), type: z.literal("table"), headers: z.array(z.string().max(500)).max(20), rows: z.array(z.array(z.string().max(5000)).max(20)).max(200) }),
]);
