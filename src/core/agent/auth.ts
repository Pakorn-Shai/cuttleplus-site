import "server-only";

import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/rate-limit";

export const AGENT_SCOPES = ["draft:write", "media:upload"] as const;
export type AgentScope = (typeof AGENT_SCOPES)[number];

export function hashAgentApiKey(rawKey: string): string {
  return createHash("sha256").update(rawKey).digest("hex");
}

export function generateAgentApiKey(): { rawKey: string; keyPrefix: string; keyHash: string } {
  const secretPart = randomBytes(28).toString("hex");
  const rawKey = `kha_${secretPart}`;
  return {
    rawKey,
    keyPrefix: rawKey.slice(0, 12),
    keyHash: hashAgentApiKey(rawKey),
  };
}

export async function authenticateAgentRequest(
  request: Request,
  requiredScope: AgentScope,
): Promise<
  | { ok: true; agentKey: { id: string; name: string; scopes: string[] } }
  | { ok: false; response: NextResponse }
> {
  const authorization = request.headers.get("authorization") ?? "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice("Bearer ".length).trim() : "";
  if (!token || !token.startsWith("kha_")) {
    return { ok: false, response: NextResponse.json({ error: "Missing or invalid Agent API key" }, { status: 401 }) };
  }

  const keyHash = hashAgentApiKey(token);
  const agentKey = await prisma.agentApiKey.findUnique({
    where: { keyHash },
    select: { id: true, name: true, scopes: true, active: true, revokedAt: true },
  });

  if (!agentKey || !agentKey.active || agentKey.revokedAt) {
    return { ok: false, response: NextResponse.json({ error: "Invalid or revoked Agent API key" }, { status: 401 }) };
  }

  if (!agentKey.scopes.includes(requiredScope)) {
    return { ok: false, response: NextResponse.json({ error: `Agent key lacks required scope: ${requiredScope}` }, { status: 403 }) };
  }

  const rateLimit = await consumeRateLimit(`agent:${requiredScope}`, agentKey.id, requiredScope === "media:upload" ? 40 : 120, 60 * 60);
  if (!rateLimit.allowed) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Rate limit exceeded for Agent API" },
        { status: 429, headers: { "Retry-After": String(rateLimit.retryAfter) } },
      ),
    };
  }

  // Update lastUsedAt asynchronously (non-fatal)
  void prisma.agentApiKey.update({
    where: { id: agentKey.id },
    data: { lastUsedAt: new Date() },
  }).catch(() => {});

  return { ok: true, agentKey: { id: agentKey.id, name: agentKey.name, scopes: agentKey.scopes } };
}
