import { timingSafeEqual } from "node:crypto";
import { type NextRequest, NextResponse } from "next/server";
import { createSiteBackup, serializeSiteBackup } from "@/core/backup/service";
import { getOwnerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit";
import { hasTrustedOrigin } from "@/lib/request-security";

function tokenMatches(supplied: string, expected: string): boolean {
  const suppliedBuf = Buffer.from(supplied);
  const expectedBuf = Buffer.from(expected);
  return suppliedBuf.length === expectedBuf.length && timingSafeEqual(suppliedBuf, expectedBuf);
}

function isAuthorizedByBearer(request: NextRequest): boolean {
  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return false;
  const token = authorization.slice("Bearer ".length).trim();
  if (!token) return false;
  const validSecrets = [process.env.CRON_SECRET, process.env.SCHEDULER_SECRET].filter(
    (s): s is string => typeof s === "string" && s.length >= 16,
  );
  return validSecrets.some((secret) => tokenMatches(token, secret));
}

async function uploadToS3(bucket: string, key: string, body: string): Promise<void> {
  const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");
  const endpoint = process.env.STORAGE_ENDPOINT || process.env.S3_ENDPOINT;
  const region = process.env.STORAGE_REGION || process.env.S3_REGION || "auto";
  const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID || process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY || process.env.S3_SECRET_ACCESS_KEY;
  const forcePathStyle = (process.env.STORAGE_FORCE_PATH_STYLE || process.env.S3_FORCE_PATH_STYLE) === "true";

  if (!accessKeyId || !secretAccessKey) {
    throw new Error("S3 credentials not configured");
  }

  const client = new S3Client({
    region,
    endpoint: endpoint || undefined,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle,
  });

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: "application/json",
      Metadata: {
        "backup-format": "knowledge-hub-backup",
        "backup-version": "2",
        "created-at": new Date().toISOString(),
      },
    }),
  );
}

export async function POST(request: NextRequest) {
  const authorizedByToken = isAuthorizedByBearer(request);
  const session = authorizedByToken ? null : await getOwnerSession();

  if (!session && !authorizedByToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session && !authorizedByToken && !hasTrustedOrigin(request)) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const rateLimit = await consumeRateLimit("automated-backup", session?.id ?? "backup-cron", 6, 3600);
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Too many backup requests" },
      { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
    );
  }

  const startTime = Date.now();

  try {
    const backup = await createSiteBackup();
    const serialized = serializeSiteBackup(backup);

    const timestamp = backup.createdAt.slice(0, 19).replace(/:/g, "-");
    const filename = `knowledge-hub-backup-${timestamp}.json`;
    const recordCount = Object.values(backup.counts).reduce((sum, c) => sum + c, 0);

    const backupBucket = process.env.BACKUP_S3_BUCKET || process.env.STORAGE_BUCKET;
    const backupPrefix = process.env.BACKUP_S3_PREFIX ?? "backups/";
    let s3Uploaded = false;
    let s3Key: string | null = null;

    if (backupBucket) {
      s3Key = `${backupPrefix}${filename}`;
      await uploadToS3(backupBucket, s3Key, serialized);
      s3Uploaded = true;
      logger.info("Automated backup uploaded to S3", {
        bucket: backupBucket,
        key: s3Key,
        recordCount,
      });
    }

    await prisma.auditLog.create({
      data: {
        userId: session?.id ?? null,
        action: "AUTOMATED_BACKUP_CREATED",
        entityType: "System",
        entityId: null,
        metadataJson: {
          filename,
          recordCount,
          tableCounts: backup.counts,
          s3Uploaded,
          s3Key,
          durationMs: Date.now() - startTime,
          createdAt: backup.createdAt,
        },
      },
    });

    logger.info("Automated backup completed", {
      filename,
      recordCount,
      s3Uploaded,
      s3Key,
      durationMs: Date.now() - startTime,
    });

    return NextResponse.json({
      success: true,
      filename,
      recordCount,
      tableCounts: backup.counts,
      s3Uploaded,
      s3Key,
      durationMs: Date.now() - startTime,
    });
  } catch (error) {
    logger.error("Automated backup failed", error instanceof Error ? error : undefined);

    await prisma.auditLog
      .create({
        data: {
          userId: session?.id ?? null,
          action: "AUTOMATED_BACKUP_FAILED",
          entityType: "System",
          entityId: null,
          metadataJson: {
            error: error instanceof Error ? error.message.slice(0, 500) : "Unknown backup error",
            durationMs: Date.now() - startTime,
          },
        },
      })
      .catch(() => {});

    return NextResponse.json(
      { success: false, error: "Automated backup failed" },
      { status: 500 },
    );
  }
}
