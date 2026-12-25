import { spawnSync } from "node:child_process";

const LEGACY_BASELINE_MIGRATIONS = [
  "0_init",
  "20260802181000_add_rate_limit_bucket",
  "20260811233200_add_series_cover",
  "20260812112441_add_page_view",
  "20260812120333_add_content_embedding",
];

function runPrisma(args) {
  const result = spawnSync("npx", ["prisma", ...args], {
    encoding: "utf8",
    stdio: "pipe",
    env: process.env,
  });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  return result;
}

if (!process.env.DATABASE_URL) {
  console.log("[deploy-migrate] DATABASE_URL is not set; skipping Prisma migration.");
  process.exit(0);
}

console.log("[deploy-migrate] Running prisma migrate deploy...");
const firstRun = runPrisma(["migrate", "deploy"]);

if (firstRun.status === 0) {
  console.log("[deploy-migrate] Prisma migrations are up to date.");
  process.exit(0);
}

const combinedOutput = `${firstRun.stdout ?? ""}\n${firstRun.stderr ?? ""}`;

if (combinedOutput.includes("P3005")) {
  console.log("[deploy-migrate] Detected non-empty database without Prisma migration history (P3005).");
  console.log("[deploy-migrate] Baselining pre-Phase-II migrations before deploying Phase II migration...");
  for (const migration of LEGACY_BASELINE_MIGRATIONS) {
    const res = runPrisma(["migrate", "resolve", "--applied", migration]);
    if (res.status !== 0) {
      const msg = `${res.stdout ?? ""}\n${res.stderr ?? ""}`;
      if (!msg.includes("already recorded as applied")) {
        console.error(`[deploy-migrate] Failed to baseline migration ${migration}`);
        process.exit(res.status ?? 1);
      }
    }
  }
  console.log("[deploy-migrate] Re-running prisma migrate deploy...");
  const secondRun = runPrisma(["migrate", "deploy"]);
  process.exit(secondRun.status ?? 1);
}

process.exit(firstRun.status ?? 1);
