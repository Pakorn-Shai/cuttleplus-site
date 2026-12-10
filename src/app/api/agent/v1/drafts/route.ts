import { NextResponse } from "next/server";
import { agentMutation, authorizeAgent, fingerprintRequest, idempotencyKey } from "@/core/intake/agent";
import { parseArticlePackage, writeAgentDraft } from "@/core/intake/drafts";
import { intakeErrorResponse, readJsonBody } from "@/core/intake/http";

export async function POST(request: Request) {
  try {
    const agent = await authorizeAgent(request, "drafts:write");
    const key = idempotencyKey(request);
    const pkg = parseArticlePackage(await readJsonBody(request));
    const result = await agentMutation(agent, key, fingerprintRequest("create-draft", pkg), (tx) => writeAgentDraft(tx, agent, pkg));
    return NextResponse.json(result.value, {
      status: result.replayed ? 200 : 201,
      headers: { Location: `/api/agent/v1/drafts/${result.value.id}`, ETag: JSON.stringify(result.value.version) },
    });
  } catch (error) { return intakeErrorResponse(error); }
}
