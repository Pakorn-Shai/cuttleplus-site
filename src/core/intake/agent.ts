import "server-only";

import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/rate-limit";
import { IntakeError } from "./http";

const scopeSchema = z.enum(["drafts:read", "drafts:write", "media:write"]);
const credentialSchema = z.array(z.object({
  id: z.string().regex(/^[a-zA-Z0-9_-]{1,64}$/),
  tokenSha256: z.string().regex(/^[a-fA-F0-9]{64}$/),
  scopes: z.array(scopeSchema).min(1),
})).max(100);

export async function authorizeAgent(request: Request, scope: z.infer<typeof scopeSchema>) {
  let config: unknown;
  try { config = JSON.parse(process.env.AGENT_API_CREDENTIALS ?? "[]"); }
  catch { throw new IntakeError(503, "Agent intake is unavailable"); }
  const credentials = credentialSchema.safeParse(config);
  if (!credentials.success) throw new IntakeError(503, "Agent intake is unavailable");

  const token = /^Bearer ([a-zA-Z0-9._~-]{32,256})$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) throw new IntakeError(401, "Invalid agent credential");
  const digest = createHash("sha256").update(token).digest();
  const matches = credentials.data.filter((item) => timingSafeEqual(digest, Buffer.from(item.tokenSha256, "hex")));
  if (!matches.length) throw new IntakeError(401, "Invalid agent credential");
  const credential = matches.find((match) => match.scopes.includes(scope));
  if (!credential) throw new IntakeError(403, "Credential lacks this scope");
  const limit = await consumeRateLimit(`agent:${scope}`, credential.id, scope === "media:write" ? 20 : 60, 60);
  if (!limit.allowed) throw new IntakeError(429, "Too many requests", { "Retry-After": String(limit.retryAfter) });
  return credential.id;
}

export function idempotencyKey(request: Request) {
  const key = request.headers.get("idempotency-key")?.trim();
  if (!key || !/^[a-zA-Z0-9_.:-]{1,128}$/.test(key)) throw new IntakeError(400, "A valid Idempotency-Key header is required");
  return key;
}

export function fingerprintRequest(operation: string, data: unknown) {
  return createHash("sha256").update(operation).update("\0").update(JSON.stringify(data)).digest("hex");
}

export async function agentMutation<T extends Prisma.InputJsonObject>(
  agentId: string, requestKey: string, fingerprint: string, write: (tx: Prisma.TransactionClient) => Promise<T>,
) {
  const where = { agentId_requestKey: { agentId, requestKey } };
  function replay(record: { fingerprint: string; response: Prisma.JsonValue }) {
    if (record.fingerprint !== fingerprint) throw new IntakeError(409, "Idempotency-Key was used with a different request");
    return { replayed: true, value: record.response as T };
  }

  const previous = await prisma.agentRequest.findUnique({ where });
  if (previous) return replay(previous);
  try {
    const value = await prisma.$transaction(async (tx) => {
      // Reserve the key before any write so overlapping requests serialize here.
      await tx.agentRequest.create({ data: { agentId, requestKey, fingerprint, response: {} } });
      const response = await write(tx);
      await tx.agentRequest.update({ where, data: { response } });
      return response;
    }, { timeout: 20000 });
    return { replayed: false, value };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const committed = await prisma.agentRequest.findUnique({ where });
      if (committed) return replay(committed);
      throw new IntakeError(409, "Requested slug or series position is already in use");
    }
    throw error;
  }
}
