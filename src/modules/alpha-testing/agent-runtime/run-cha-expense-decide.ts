import { db } from "@/lib/db";
import { getAnthropicClient } from "./anthropic-client";
import { getRolePack, getDeptPack } from "./knowledge-packs";
import { checkAndRecordBudget, logBlocked, logResult } from "./budget";
import { reviewExpenseRequest } from "@/modules/cha/service";

/**
 * Real workflow #3, decision side: the job owner/manager reviews a real
 * ChaExpenseRequest via reviewExpenseRequest() — same function the CHA
 * expenses UI calls. Authorization is enforced inside reviewExpenseRequest
 * itself (assertCanReviewExpenseRequest — job-specific, not a blanket RBAC
 * permission), so there's no separate requirePermission gate here to
 * duplicate; a wrongly-targeted agent gets a real thrown error instead.
 */

const DECIDE_TOOL = {
  name: "decide_expense_request",
  description: "Approve, reject, or request clarification on this expense request, with a remark.",
  input_schema: {
    type: "object" as const,
    properties: {
      decision: { type: "string" as const, enum: ["APPROVED", "REJECTED", "CLARIFICATION_REQUIRED"] },
      remarks: { type: "string" as const, description: "Required for REJECTED and CLARIFICATION_REQUIRED." },
    },
    required: ["decision", "remarks"],
    additionalProperties: false,
  },
  strict: true,
};

export type ChaExpenseDecideResult =
  | { status: "SUCCESS"; decision: string }
  | { status: "BLOCKED"; reason: string }
  | { status: "FAILURE"; reason: string };

const ACTION = "decide_cha_expense_request";

export async function runAgentChaExpenseDecide(agentUserId: string, requestId: string): Promise<ChaExpenseDecideResult> {
  const agentProfile = await db.agentProfile.findUnique({ where: { userId: agentUserId }, include: { user: true } });
  if (!agentProfile || !agentProfile.active || !agentProfile.user.isVirtualAgent) {
    return logBlocked(ACTION, agentUserId, agentProfile?.orgId ?? null, "ChaExpenseRequest", requestId,
      "Agent profile missing, inactive, or not a virtual agent.");
  }

  const budget = await checkAndRecordBudget(agentUserId, agentProfile.tokenBudgetPerDay);
  if (!budget.ok) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", requestId, budget.reason);
  }

  const client = getAnthropicClient();
  if (!client) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", requestId, "ANTHROPIC_API_KEY not configured.");
  }

  const request = await db.chaExpenseRequest.findFirst({
    where: { id: requestId, orgId: agentProfile.orgId },
    include: { lines: true, job: { select: { jobNumber: true } } },
  });
  if (!request) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", requestId, "Expense request not found in agent's org.");
  }
  if (request.status !== "UNDER_REVIEW") {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", requestId,
      `Not actionable — status is ${request.status}, not UNDER_REVIEW.`);
  }

  const startedAt = Date.now();
  try {
    const response = await client.messages.create({
      model: agentProfile.model,
      max_tokens: 512,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      system: [
        `You are reviewing an operational expense request for job ${request.job?.jobNumber}. Approve routine, reasonable amounts; reject or request clarification only if something looks genuinely off (missing purpose, implausible amount). Call decide_expense_request once, then stop.`,
        getRolePack(agentProfile.rolePackKey),
        getDeptPack(agentProfile.deptPackKey),
      ]
        .filter(Boolean)
        .join("\n\n"),
      tools: [DECIDE_TOOL],
      messages: [
        {
          role: "user",
          content: `Expense lines:\n${request.lines.map((l) => `- ${l.category}: ${l.purpose} — ₹${l.amount}`).join("\n")}`,
        },
      ],
    });

    const toolUse = response.content.find((b) => b.type === "tool_use" && b.name === "decide_expense_request");
    const latencyMs = Date.now() - startedAt;

    if (!toolUse || toolUse.type !== "tool_use") {
      await logResult(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", requestId, null, "FAILURE",
        "Model did not call the tool.", agentProfile.model, response.usage.input_tokens,
        response.usage.output_tokens, latencyMs);
      return { status: "FAILURE", reason: "Model did not call the tool." };
    }

    const input = toolUse.input as {
      decision: "APPROVED" | "REJECTED" | "CLARIFICATION_REQUIRED";
      remarks: string;
    };
    await reviewExpenseRequest(agentUserId, agentProfile.orgId, requestId, input.decision, input.remarks);

    await logResult(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", requestId, "cha.expense.decide",
      "SUCCESS", input.decision, agentProfile.model, response.usage.input_tokens, response.usage.output_tokens, latencyMs);

    return { status: "SUCCESS", decision: input.decision };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error.";
    await logResult(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", requestId, null, "FAILURE", reason,
      agentProfile.model, undefined, undefined, Date.now() - startedAt);
    return { status: "FAILURE", reason };
  }
}
