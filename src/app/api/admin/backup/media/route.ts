import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getOwnerSession } from "@/lib/auth";
import { hasTrustedOrigin } from "@/lib/request-security";
import { consumeRateLimit } from "@/lib/rate-limit";
import { boundedBody, IntakeError, intakeErrorResponse } from "@/core/intake/http";
import { createMediaArchive, mediaArchiveLimit, restoreMediaArchive } from "@/core/backup/media";

export const runtime = "nodejs";

export async function GET() {
  try {
    const owner = await getOwnerSession();
    if (!owner) throw new IntakeError(401, "Sign in as owner");
    const limit = await consumeRateLimit("media-backup", owner.id, 5, 3600);
    if (!limit.allowed) throw new IntakeError(429, "Too many backups");
    const archive = await createMediaArchive();
    return new NextResponse(new Uint8Array(archive), { headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="knowledge-hub-media-${new Date().toISOString().slice(0, 10)}.zip"`,
      "Cache-Control": "private, no-store",
    } });
  } catch (error) { return intakeErrorResponse(error); }
}

export async function POST(request: Request) {
  try {
    const owner = await getOwnerSession();
    if (!owner) throw new IntakeError(401, "Sign in as owner");
    if (!hasTrustedOrigin(request)) throw new IntakeError(403, "Untrusted origin");
    const limit = await consumeRateLimit("media-restore", owner.id, 8, 3600);
    if (!limit.allowed) throw new IntakeError(429, "Too many restore requests");
    const dryRun = request.headers.get("x-restore-mode") !== "restore";
    const bytes = await boundedBody(request, mediaArchiveLimit + 1_048_576);
    const report = await restoreMediaArchive(bytes, dryRun, owner.id);
    if (!dryRun) revalidatePath("/", "layout");
    return NextResponse.json({ dryRun, ...report });
  } catch (error) { return intakeErrorResponse(error); }
}
