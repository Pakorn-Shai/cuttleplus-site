import { spawnSync } from "node:child_process";

const LEGACY_BASELINE_MIGRATIONS = [
  "0_init",
  "20260802181000_add_rate_limit_bucket",
  "20260811233200_add_series_cover",
  "20260812112441_add_page_view",
  "20260812120333_add_content_embedding",
];

const MAX_LOCK_RETRIES = 3;

function resolveMigrationDatabaseUrl() {
  const explicitDirect = process.env.DIRECT_URL || process.env.DATABASE_URL_UNPOOLED;
  if (explicitDirect) {
    return { url: explicitDirect, source: "DIRECT_URL/DATABASE_URL_UNPOOLED" };
  }
  const raw = process.env.DATABASE_URL;
  if (!raw) return null;

  try {
    const parsed = new URL(raw);
    // Neon's transaction-mode PgBouncer pooler (`-pooler.`) breaks session-level
    // pg_advisory_lock used by `prisma migrate deploy`, causing P1002 timeouts.
    if (parsed.hostname.endsWith(".neon.tech") && parsed.hostname.includes("-pooler.")) {
      parsed.hostname = parsed.hostname.replace("-pooler.", ".");
      return { url: parsed.toString(), source: "derived Neon direct endpoint" };
    }
  } catch {
    // Fall back to the raw DATABASE_URL if URL parsing fails.
  }
  return { url: raw, source: "DATABASE_URL" };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function runPrisma(args, migrationUrl) {
  const result = spawnSync("npx", ["prisma", ...args], {
    encoding: "utf8",
    stdio: "pipe",
    env: { ...process.env, DATABASE_URL: migrationUrl },
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  return result;
}

function isTransientLockError(output) {
  return output.includes("P1002") || output.includes("pg_advisory_lock") || output.includes("advisory lock");
}

async function runMigrateDeployWithRetry(migrationUrl) {
  let lastResult;
  for (let attempt = 1; attempt <= MAX_LOCK_RETRIES; attempt += 1) {
    lastResult = runPrisma(["migrate", "deploy"], migrationUrl);
    if (lastResult.status === 0) return lastResult;
    const output = `${lastResult.stdout ?? ""}\n${lastResult.stderr ?? ""}`;
    if (!isTransientLockError(output) || attempt === MAX_LOCK_RETRIES) {
      return lastResult;
    }
    const waitMs = attempt * 3000;
    console.warn(`[deploy-migrate] Transient advisory lock/timeout error (attempt ${attempt}/${MAX_LOCK_RETRIES}); retrying in ${waitMs / 1000}s...`);
    await sleep(waitMs);
  }
  return lastResult;
}

const resolved = resolveMigrationDatabaseUrl();
if (!resolved) {
  console.log("[deploy-migrate] DATABASE_URL is not set; skipping Prisma migration.");
  process.exit(0);
}

console.log(`[deploy-migrate] Running prisma migrate deploy using ${resolved.source}...`);
const firstRun = await runMigrateDeployWithRetry(resolved.url);

if (firstRun.status === 0) {
  console.log("[deploy-migrate] Prisma migrations are up to date.");
  process.exit(0);
}

const combinedOutput = `${firstRun.stdout ?? ""}\n${firstRun.stderr ?? ""}`;

if (combinedOutput.includes("P3005")) {
  console.log("[deploy-migrate] Detected non-empty database without Prisma migration history (P3005).");
  console.log("[deploy-migrate] Baselining pre-Phase-II migrations before deploying Phase II migration...");
  for (const migration of LEGACY_BASELINE_MIGRATIONS) {
    const res = runPrisma(["migrate", "resolve", "--applied", migration], resolved.url);
    if (res.status !== 0) {
      const msg = `${res.stdout ?? ""}\n${res.stderr ?? ""}`;
      if (!msg.includes("already recorded as applied")) {
        console.error(`[deploy-migrate] Failed to baseline migration ${migration}`);
        process.exit(res.status ?? 1);
      }
    }
  }
  console.log("[deploy-migrate] Re-running prisma migrate deploy...");
  const secondRun = await runMigrateDeployWithRetry(resolved.url);
  process.exit(secondRun.status ?? 1);
}

process.exit(firstRun.status ?? 1);
