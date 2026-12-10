import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { importNotionArchive, notionArchiveLimit } from "@/core/intake/notion";
import { IntakeError, intakeErrorResponse, readMultipartBody } from "@/core/intake/http";
import { getOwnerSession } from "@/lib/auth";
import { hasTrustedOrigin } from "@/lib/request-security";
import { consumeRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const owner = await getOwnerSession();
    if (!owner) throw new IntakeError(401, "Sign in as owner");
    if (!hasTrustedOrigin(request)) throw new IntakeError(403, "Untrusted origin");
    const limit = await consumeRateLimit("notion-import", owner.id, 15, 3600);
    if (!limit.allowed) throw new IntakeError(429, "Too many imports", { "Retry-After": String(limit.retryAfter) });
    const form = await readMultipartBody(request, notionArchiveLimit + 65536);
    const archive = form.get("archive");
    const rawMapping = form.get("mapping");
    if (!(archive instanceof File) || typeof rawMapping !== "string" || rawMapping.length > 30000) throw new IntakeError(400, "ZIP and JSON mapping are required");
    let mapping: unknown;
    try { mapping = JSON.parse(rawMapping); } catch { throw new IntakeError(400, "Mapping must be valid JSON"); }
    const dryRun = form.get("mode") !== "import";
    const articles = await importNotionArchive({ archive: new Uint8Array(await archive.arrayBuffer()), mapping, dryRun, ownerId: owner.id });
    if (!dryRun) revalidatePath("/admin/content");
    return NextResponse.json({ dryRun, articles });
  } catch (error) { return intakeErrorResponse(error); }
}
