import { db } from "@/lib/db";
import { getAnthropicClient } from "./anthropic-client";
import { getRolePack, getDeptPack } from "./knowledge-packs";
import { checkAndRecordBudget, logBlocked, logResult } from "./budget";
import { addComment } from "../service";

/**
 * The smallest real vertical slice of the agent runtime (Phase 4/5): one
 * virtual agent reads one Alpha Testing thread and posts a short triage
 * comment via a single tool call. Deterministic checks (agent exists, is
 * active, budget) happen in code — the LLM is invoked only for the actual
 * reasoning/writing step. Every call (including blocked ones) produces one
 * AgentAction row — the audit trail (spec §21).
 */

const TRIAGE_TOOL = {
  name: "post_triage_comment",
  description:
    "Post a short triage comment on this Alpha Testing thread summarizing your assessment and next step.",
  input_schema: {
    type: "object" as const,
    properties: {
      body: { type: "string" as const, description: "The comment text, 1-3 sentences." },
    },
    required: ["body"],
    additionalProperties: false,
  },
  strict: true,
};

const ACTION = "triage_alpha_test_thread";

export type TriageResult =
  | { status: "SUCCESS"; commentId: string }
  | { status: "BLOCKED"; reason: string }
  | { status: "FAILURE"; reason: string };

export async function runAgentTriage(agentUserId: string, threadId: string): Promise<TriageResult> {
  const agentProfile = await db.agentProfile.findUnique({
    where: { userId: agentUserId },
    include: { user: true },
  });
  if (!agentProfile || !agentProfile.active || !agentProfile.user.isVirtualAgent) {
    return logBlocked(ACTION, agentUserId, agentProfile?.orgId ?? null, "AlphaTestThread", threadId,
      "Agent profile missing, inactive, or not a virtual agent.");
  }

  const thread = await db.alphaTestThread.findFirst({
    where: { id: threadId, orgId: agentProfile.orgId },
    include: { comments: { orderBy: { createdAt: "asc" }, take: 20 } },
  });
  if (!thread) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "AlphaTestThread", threadId, "Thread not found in agent's org.");
  }

  const client = getAnthropicClient();
  if (!client) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "AlphaTestThread", threadId, "ANTHROPIC_API_KEY not configured.");
  }

  const budget = await checkAndRecordBudget(agentUserId, agentProfile.tokenBudgetPerDay);
  if (!budget.ok) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "AlphaTestThread", threadId, budget.reason);
  }

  const startedAt = Date.now();
  try {
    const response = await client.messages.create({
      model: agentProfile.model,
      max_tokens: 512,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      system: [
        `You are a virtual employee reviewing an Alpha Testing issue thread in an ERP system. Post one short, useful triage comment via the post_triage_comment tool, then stop. Do not fabricate technical detail you cannot see in the thread.`,
        getRolePack(agentProfile.rolePackKey),
        getDeptPack(agentProfile.deptPackKey),
      ]
        .filter(Boolean)
        .join("\n\n"),
      tools: [TRIAGE_TOOL],
      messages: [
        {
          role: "user",
          content: `Thread: ${thread.title}\nCategory: ${thread.category} | Priority: ${thread.priority} | Severity: ${thread.severity} | Status: ${thread.status}\nDescription: ${thread.description}\n\nExisting comments:\n${
            thread.comments.map((c) => `- ${c.body}`).join("\n") || "(none)"
          }`,
        },
      ],
    });

    const toolUse = response.content.find((b) => b.type === "tool_use" && b.name === "post_triage_comment");
    const latencyMs = Date.now() - startedAt;

    if (!toolUse || toolUse.type !== "tool_use") {
      await logResult(ACTION, agentUserId, agentProfile.orgId, "AlphaTestThread", threadId, null, "FAILURE",
        "Model did not call the triage tool.", agentProfile.model, response.usage.input_tokens,
        response.usage.output_tokens, latencyMs);
      return { status: "FAILURE", reason: "Model did not call the triage tool." };
    }

    const input = toolUse.input as { body: string };
    const comment = await addComment(
      { id: agentUserId, orgId: agentProfile.orgId },
      threadId,
      { body: input.body, authorIsAgent: true },
    );

    await logResult(ACTION, agentUserId, agentProfile.orgId, "AlphaTestThread", threadId, "alpha_testing.triage",
      "SUCCESS", undefined, agentProfile.model, response.usage.input_tokens, response.usage.output_tokens, latencyMs);

    return { status: "SUCCESS", commentId: comment.id };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error.";
    await logResult(ACTION, agentUserId, agentProfile.orgId, "AlphaTestThread", threadId, null, "FAILURE", reason,
      agentProfile.model, undefined, undefined, Date.now() - startedAt);
    return { status: "FAILURE", reason };
  }
}
