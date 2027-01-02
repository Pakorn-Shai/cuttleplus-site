import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { publishDueScheduledContent } from "@/core/content/scheduler";
import { getOwnerSession } from "@/lib/auth";
import { consumeRateLimit } from "@/lib/rate-limit";

/**
 * Cron endpoint that publishes content whose `scheduledAt` has passed.
 *
 * Supports both GET (Vercel Schedules / Cron) and POST (manual trigger / external cron).
 * Authentication is one of:
 *   1. A valid owner session (manual trigger from the admin), or
 *   2. `Authorization: Bearer <CRON_SECRET>` (Vercel Schedules / Cron), or
 *   3. `Authorization: Bearer <SCHEDULER_SECRET>` (external cron callers).
 */

import { hasTrustedOrigin } from "@/lib/request-security";

function tokenMatches(supplied: string, expected: string): boolean {
  const suppliedBuffer = Buffer.from(supplied);
  const expectedBuffer = Buffer.from(expected);
  return suppliedBuffer.length === expectedBuffer.length && timingSafeEqual(suppliedBuffer, expectedBuffer);
}

async function handleScheduledPublish(request: Request) {
  const isGet = request.method === "GET";
  const owner = isGet ? null : await getOwnerSession();
  const authorization = request.headers.get("authorization") ?? "";
  const bearerToken = authorization.startsWith("Bearer ") ? authorization.slice("Bearer ".length).trim() : "";

  const hasCronSecret = typeof process.env.CRON_SECRET === "string" && process.env.CRON_SECRET.length >= 16;
  const hasSchedulerSecret = typeof process.env.SCHEDULER_SECRET === "string" && process.env.SCHEDULER_SECRET.length >= 16;
  const validSecrets = [process.env.CRON_SECRET, process.env.SCHEDULER_SECRET].filter(
    (s): s is string => typeof s === "string" && s.length >= 16,
  );
  const authorizedByToken = Boolean(bearerToken && validSecrets.some((secret) => tokenMatches(bearerToken, secret)));
  const scheduleName = request.headers.get("x-vercel-schedule-name") ?? request.headers.get("x-vercel-cron-schedule") ?? null;

  if (!owner && !authorizedByToken) {
    console.warn("[scheduled-publish] Unauthorized request", {
      method: request.method,
      hasBearer: Boolean(bearerToken),
      hasCronSecret,
      hasSchedulerSecret,
      scheduleName,
    });
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (owner && !authorizedByToken && !hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const identity = owner?.id ?? "scheduler-cron";
  const rateLimit = await consumeRateLimit("scheduled-publish", identity, 60, 60);
  if (!rateLimit.allowed) {
    console.warn("[scheduled-publish] Rate limited", { identity: owner ? "owner" : "scheduler-cron", retryAfter: rateLimit.retryAfter });
    return NextResponse.json({ error: "เรียก scheduler ถี่เกินไป กรุณาลองใหม่ภายหลัง" }, { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } });
  }

  try {
    const summary = await publishDueScheduledContent();
    if (summary.published > 0) {
      revalidatePath("/");
      revalidatePath("/knowledge");
      revalidatePath("/categories");
      revalidatePath("/categories/[slug]", "page");
      revalidatePath("/tags");
      revalidatePath("/tags/[slug]", "page");
      revalidatePath("/series");
      revalidatePath("/series/[slug]", "page");
      revalidatePath("/collections");
      revalidatePath("/collections/[slug]", "page");
      revalidatePath("/sitemap.xml");
      revalidatePath("/llms.txt");
      revalidatePath("/admin");
      revalidatePath("/admin/content");
      revalidatePath("/admin/agent");
      revalidatePath("/admin/series");
      for (const item of summary.items) {
        if (item.result === "published") revalidatePath(`/knowledge/${item.slug}`);
      }
    }
    console.info("[scheduled-publish] Completed", {
      trigger: owner ? "owner" : "token",
      scheduleName,
      due: summary.due,
      published: summary.published,
      skipped: summary.skipped,
      failed: summary.failed,
    });
    return NextResponse.json({ status: "ok", summary });
  } catch (error) {
    console.error("[scheduled-publish] Failed", error);
    return NextResponse.json({ error: "Scheduler ล้มเหลว กรุณาลองใหม่หรือตรวจ log" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  return handleScheduledPublish(request);
}

export async function POST(request: Request) {
  return handleScheduledPublish(request);
}