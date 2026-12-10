import { NextResponse } from "next/server";

export class IntakeError extends Error {
  constructor(readonly status: number, message: string, readonly headers?: HeadersInit) { super(message); }
}

export async function boundedBody(request: Request, limit: number) {
  if (Number(request.headers.get("content-length")) > limit) throw new IntakeError(413, "Request body is too large");
  const reader = request.body?.getReader();
  if (!reader) throw new IntakeError(400, "Request body is required");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new IntakeError(413, "Request body is too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks, size);
}

export async function readJsonBody(request: Request, limit = 1_048_576) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new IntakeError(415, "Expected application/json");
  const bytes = await boundedBody(request, limit);
  try { return JSON.parse(bytes.toString("utf8")) as unknown; } catch { throw new IntakeError(400, "Invalid JSON"); }
}

export async function readMultipartBody(request: Request, limit: number) {
  const contentType = request.headers.get("content-type");
  if (!contentType?.toLowerCase().startsWith("multipart/form-data;")) throw new IntakeError(415, "Expected multipart/form-data");
  const bytes = await boundedBody(request, limit);
  try { return await new Response(bytes, { headers: { "Content-Type": contentType } }).formData(); }
  catch { throw new IntakeError(400, "Invalid multipart data"); }
}

export function intakeErrorResponse(error: unknown) {
  if (error instanceof IntakeError) return NextResponse.json({ error: error.message }, { status: error.status, headers: error.headers });
  // Database and storage exceptions can include submitted text or infrastructure details.
  console.error("Publishing request failed", error instanceof Error ? error.name : "UnknownError");
  return NextResponse.json({ error: "Unable to complete request" }, { status: 500 });
}
