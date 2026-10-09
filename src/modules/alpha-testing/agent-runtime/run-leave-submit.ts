import { db } from "@/lib/db";
import { getAnthropicClient } from "./anthropic-client";
import { getRolePack, getDeptPack } from "./knowledge-packs";
import { checkAndRecordBudget, logBlocked, logResult } from "./budget";
import { submitLeaveRequest } from "@/modules/leave/request";

/**
 * Real workflow #1 (spec §5/§6): an Employee-tier agent applies for its own
 * leave via the actual leave module — submitLeaveRequest() is the same
 * function every human-facing route ultimately calls (Phase 1 discovery
 * §6). This creates a real LeaveRequest row, reserves real balance, and
 * fires the real LEAVE_REQUEST_SUBMITTED notification to the resolved
 * approver — which is what wakes the Manager agent via
 * agent-runtime/dispatch.ts + run-leave-decide.ts, closing the loop with no
 * manual invocation needed on either side.
 */

const SUBMIT_TOOL = {
  name: "submit_leave_request",
  description: "Apply for leave by choosing dates and writing a short reason.",
  input_schema: {
    type: "object" as const,
    properties: {
      fromDate: { type: "string" as const, description: "ISO date (YYYY-MM-DD), must be in the future." },
      toDate: { type: "string" as const, description: "ISO date (YYYY-MM-DD), on or after fromDate." },
      halfDay: { type: "boolean" as const, description: "True only if fromDate === toDate and it's a half-day." },
      notes: { type: "string" as const, description: "Short reason for the leave (required)." },
    },
    required: ["fromDate", "toDate", "halfDay", "notes"],
    additionalProperties: false,
  },
  strict: true,
};

export type LeaveSubmitResult =
  | { status: "SUCCESS"; requestId: string }
  | { status: "BLOCKED"; reason: string }
  | { status: "FAILURE"; reason: string };

export async function runAgentLeaveSubmit(agentUserId: string, leaveTypeId: string): Promise<LeaveSubmitResult> {
  const agentProfile = await db.agentProfile.findUnique({ where: { userId: agentUserId }, include: { user: true } });
  if (!agentProfile || !agentProfile.active || !agentProfile.user.isVirtualAgent) {
    return logBlocked("submit_leave_request", agentUserId, agentProfile?.orgId ?? null, "LeaveRequest", null,
      "Agent profile missing, inactive, or not a virtual agent.");
  }
  if (agentProfile.tier !== "Employee") {
    return logBlocked("submit_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", null,
      `Only Employee-tier agents submit their own leave (this agent is ${agentProfile.tier}).`);
  }

  const budget = await checkAndRecordBudget(agentUserId, agentProfile.tokenBudgetPerDay);
  if (!budget.ok) {
    return logBlocked("submit_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", null, budget.reason);
  }

  const client = getAnthropicClient();
  if (!client) {
    return logBlocked("submit_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", null,
      "ANTHROPIC_API_KEY not configured.");
  }

  const leaveType = await db.leaveType.findUnique({ where: { id: leaveTypeId } });
  if (!leaveType) {
    return logBlocked("submit_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", null,
      "Leave type not found.");
  }

  const startedAt = Date.now();
  try {
    const today = new Date().toISOString().slice(0, 10);
    const response = await client.messages.create({
      model: agentProfile.model,
      max_tokens: 512,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      system: [
        `You are a virtual employee applying for ${leaveType.name}. Today is ${today}. Pick a short leave period 1-14 days from now (not today, not past-dated), 1-2 days long, and write a brief plausible reason. Call submit_leave_request once, then stop.`,
        getRolePack(agentProfile.rolePackKey),
        getDeptPack(agentProfile.deptPackKey),
      ]
        .filter(Boolean)
        .join("\n\n"),
      tools: [SUBMIT_TOOL],
      messages: [{ role: "user", content: `Apply for ${leaveType.name} now.` }],
    });

    const toolUse = response.content.find((b) => b.type === "tool_use" && b.name === "submit_leave_request");
    const latencyMs = Date.now() - startedAt;

    if (!toolUse || toolUse.type !== "tool_use") {
      await logResult("submit_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", null, null,
        "FAILURE", "Model did not call the tool.", agentProfile.model, response.usage.input_tokens,
        response.usage.output_tokens, latencyMs);
      return { status: "FAILURE", reason: "Model did not call the tool." };
    }

    const input = toolUse.input as { fromDate: string; toDate: string; halfDay: boolean; notes: string };
    const { request } = await submitLeaveRequest({
      orgId: agentProfile.orgId,
      userId: agentUserId,
      leaveTypeId,
      fromDate: new Date(input.fromDate),
      toDate: new Date(input.toDate),
      halfDay: input.halfDay,
      notes: input.notes,
    });

    await logResult("submit_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", request.id,
      "leave.submit", "SUCCESS", undefined, agentProfile.model, response.usage.input_tokens,
      response.usage.output_tokens, latencyMs);

    return { status: "SUCCESS", requestId: request.id };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error.";
    await logResult("submit_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", null, null,
      "FAILURE", reason, agentProfile.model, undefined, undefined, Date.now() - startedAt);
    return { status: "FAILURE", reason };
  }
}
