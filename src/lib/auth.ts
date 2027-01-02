import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";

const SESSION_COOKIE = "knowledge_hub_owner_session";
const SESSION_SECONDS = 60 * 60 * 8;

function authConfig() {
  const identifier = process.env.OWNER_EMAIL ?? process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!identifier || !password || !secret || secret.length < 32) return null;
  return { identifier, password, secret };
}

export function isAuthConfigured() {
  return authConfig() !== null;
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function signature(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

const REVOKED_BEFORE_SETTING_KEY = "security.sessionsRevokedBefore";

export async function createOwnerSession(identifier: string, password: string) {
  const config = authConfig();
  if (!config || !safeEqual(identifier, config.identifier) || !safeEqual(password, config.password)) return false;
  const issuedAt = Math.floor(Date.now() / 1000);
  const expiresAt = issuedAt + SESSION_SECONDS;
  const payload = `${config.identifier}.${issuedAt}.${expiresAt}`;
  (await cookies()).set(SESSION_COOKIE, `${payload}.${signature(payload, config.secret)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
  return true;
}

export async function revokeAllOwnerSessions() {
  const nowSec = Math.floor(Date.now() / 1000) + 1;
  await prisma.siteSetting.upsert({
    where: { key: REVOKED_BEFORE_SETTING_KEY },
    update: { valueJson: nowSec },
    create: { key: REVOKED_BEFORE_SETTING_KEY, valueJson: nowSec },
  });
}

async function getSessionsRevokedBefore(): Promise<number> {
  try {
    const row = await prisma.siteSetting.findUnique({ where: { key: REVOKED_BEFORE_SETTING_KEY } });
    return typeof row?.valueJson === "number" && Number.isFinite(row.valueJson) ? row.valueJson : 0;
  } catch {
    return 0;
  }
}

export async function getOwnerSession() {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  const config = authConfig();
  if (!config) return null;
  const parts = value.split(".");
  if (parts.length < 3) return null;
  const suppliedSignature = parts.pop() ?? "";
  const expiresAt = Number(parts.pop());

  // Support both new format (identifier.issuedAt.expiresAt.sig) and legacy (identifier.expiresAt.sig)
  let issuedAt = expiresAt - SESSION_SECONDS;
  let identifier: string;
  let payload: string;

  const maybeIssuedAt = parts.length >= 2 ? Number(parts[parts.length - 1]) : NaN;
  if (Number.isFinite(maybeIssuedAt) && maybeIssuedAt > 1_700_000_000 && maybeIssuedAt <= expiresAt) {
    issuedAt = Number(parts.pop());
    identifier = parts.join(".");
    payload = `${identifier}.${issuedAt}.${expiresAt}`;
  } else {
    identifier = parts.join(".");
    payload = `${identifier}.${expiresAt}`;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(expiresAt) || expiresAt <= nowSec) return null;
  if (!safeEqual(identifier, config.identifier) || !safeEqual(suppliedSignature, signature(payload, config.secret))) return null;

  const revokedBefore = await getSessionsRevokedBefore();
  if (revokedBefore > 0 && issuedAt < revokedBefore) return null;

  return process.env.OWNER_EMAIL
    ? prisma.user.findUnique({ where: { email: process.env.OWNER_EMAIL } })
    : prisma.user.findFirst({ where: { role: "OWNER" }, orderBy: { createdAt: "asc" } });
}

export async function requireOwner() {
  const owner = await getOwnerSession();
  if (!owner) redirect("/login");
  return owner;
}

export async function destroyOwnerSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
