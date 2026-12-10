import { NextResponse } from "next/server";
import { z } from "zod";
import { agentMutation, authorizeAgent, fingerprintRequest, idempotencyKey } from "@/core/intake/agent";
import { getAgentDraft, parseArticlePackage, writeAgentDraft } from "@/core/intake/drafts";
import { IntakeError, intakeErrorResponse, readJsonBody } from "@/core/intake/http";

type Context = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Context) {
  try {
    const agent = await authorizeAgent(request, "drafts:read");
    const { id } = await params;
    const draft = await getAgentDraft(agent, id);
    return NextResponse.json(draft, { headers: { ETag: JSON.stringify(draft.version) } });
  } catch (error) { return intakeErrorResponse(error); }
}

export async function PATCH(request: Request, { params }: Context) {
  try {
    const agent = await authorizeAgent(request, "drafts:write");
    const key = idempotencyKey(request);
    const { id } = await params;
    const match = /^"([^"]+)"$/.exec(request.headers.get("If-Match") ?? "");
    if (!match || !z.iso.datetime().safeParse(match[1]).success) throw new IntakeError(428, "Send the draft ETag in If-Match");
    const version = new Date(match[1]);
    const pkg = parseArticlePackage(await readJsonBody(request));
    const result = await agentMutation(agent, key, fingerprintRequest(`update-draft:${id}`, [match[1], pkg]), (tx) =>
      writeAgentDraft(tx, agent, pkg, { id, version }));
    return NextResponse.json(result.value, { headers: { ETag: JSON.stringify(result.value.version) } });
  } catch (error) { return intakeErrorResponse(error); }
}
