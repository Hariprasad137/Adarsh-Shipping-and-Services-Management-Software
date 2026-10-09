import { db } from "@/lib/db";
import { getAnthropicClient } from "./anthropic-client";
import { getRolePack, getDeptPack } from "./knowledge-packs";
import { checkAndRecordBudget, logBlocked, logResult } from "./budget";
import { createExpenseRequest } from "@/modules/cha/service";

/**
 * Real workflow #3 (Customs Broker department): submits a real
 * ChaExpenseRequest via createExpenseRequest() — the same function the
 * job-expense UI calls. Notifies the job's owner/manager/APPROVAL
 * assignees (kind CHA_EXPENSE_SUBMITTED), which wakes the reviewer via
 * dispatch.ts + run-cha-expense-decide.ts.
 */

const SUBMIT_TOOL = {
  name: "submit_expense_request",
  description: "Submit an operational expense request for this job with one or two line items.",
  input_schema: {
    type: "object" as const,
    properties: {
      category: { type: "string" as const, description: "e.g. Port charges, Transportation, Documentation." },
      purpose: { type: "string" as const, description: "Short purpose for this expense line." },
      amount: { type: "number" as const, description: "Amount in INR, a plausible operational figure (500-25000)." },
    },
    required: ["category", "purpose", "amount"],
    additionalProperties: false,
  },
  strict: true,
};

export type ChaExpenseSubmitResult =
  | { status: "SUCCESS"; requestId: string }
  | { status: "BLOCKED"; reason: string }
  | { status: "FAILURE"; reason: string };

const ACTION = "submit_cha_expense_request";

export async function runAgentChaExpenseSubmit(agentUserId: string, jobId: string): Promise<ChaExpenseSubmitResult> {
  const agentProfile = await db.agentProfile.findUnique({ where: { userId: agentUserId }, include: { user: true } });
  if (!agentProfile || !agentProfile.active || !agentProfile.user.isVirtualAgent) {
    return logBlocked(ACTION, agentUserId, agentProfile?.orgId ?? null, "ChaExpenseRequest", null,
      "Agent profile missing, inactive, or not a virtual agent.");
  }

  const budget = await checkAndRecordBudget(agentUserId, agentProfile.tokenBudgetPerDay);
  if (!budget.ok) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", null, budget.reason);
  }

  const client = getAnthropicClient();
  if (!client) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", null, "ANTHROPIC_API_KEY not configured.");
  }

  const job = await db.chaJob.findFirst({ where: { id: jobId, orgId: agentProfile.orgId }, select: { jobNumber: true } });
  if (!job) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", null, "Job not found in agent's org.");
  }

  const startedAt = Date.now();
  try {
    const response = await client.messages.create({
      model: agentProfile.model,
      max_tokens: 512,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      system: [
        `You are a virtual Customs Broker employee submitting an operational expense for job ${job.jobNumber}. Pick a realistic single expense line (category, purpose, amount). Call submit_expense_request once, then stop.`,
        getRolePack(agentProfile.rolePackKey),
        getDeptPack(agentProfile.deptPackKey),
      ]
        .filter(Boolean)
        .join("\n\n"),
      tools: [SUBMIT_TOOL],
      messages: [{ role: "user", content: `Submit an expense request for job ${job.jobNumber}.` }],
    });

    const toolUse = response.content.find((b) => b.type === "tool_use" && b.name === "submit_expense_request");
    const latencyMs = Date.now() - startedAt;

    if (!toolUse || toolUse.type !== "tool_use") {
      await logResult(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", null, null, "FAILURE",
        "Model did not call the tool.", agentProfile.model, response.usage.input_tokens,
        response.usage.output_tokens, latencyMs);
      return { status: "FAILURE", reason: "Model did not call the tool." };
    }

    const input = toolUse.input as { category: string; purpose: string; amount: number };
    const requiredDate = new Date();
    requiredDate.setDate(requiredDate.getDate() + 7);

    const request = await createExpenseRequest(agentUserId, agentProfile.orgId, jobId, {
      isUrgent: false,
      lines: [{ category: input.category, purpose: input.purpose, amount: input.amount, requiredDate }],
    });

    await logResult(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", request.id, "cha.expense.submit",
      "SUCCESS", undefined, agentProfile.model, response.usage.input_tokens, response.usage.output_tokens, latencyMs);

    return { status: "SUCCESS", requestId: request.id };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error.";
    await logResult(ACTION, agentUserId, agentProfile.orgId, "ChaExpenseRequest", null, null, "FAILURE", reason,
      agentProfile.model, undefined, undefined, Date.now() - startedAt);
    return { status: "FAILURE", reason };
  }
}
