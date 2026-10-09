import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { getAnthropicClient } from "./anthropic-client";
import { getRolePack, getDeptPack } from "./knowledge-packs";
import { checkAndRecordBudget, logBlocked, logResult } from "./budget";
import { decideLeaveRequest } from "@/modules/leave/request";

/**
 * Real workflow #2: the resolved approver (spec §6's "Manager approves")
 * decides a real LeaveRequest via decideLeaveRequest() — the same function
 * /api/attendance/leaves/[id] calls. Gated by the real
 * "attendance.leave.approve" permission, same as a human approver hitting
 * that route — an agent without it is rejected by requirePermission()
 * before any LLM call, not by convention.
 */

const DECIDE_TOOL = {
  name: "decide_leave_request",
  description: "Approve or reject this leave request, with a short comment explaining why.",
  input_schema: {
    type: "object" as const,
    properties: {
      decision: { type: "string" as const, enum: ["APPROVED", "REJECTED"] },
      comment: { type: "string" as const, description: "Short reason for the decision." },
    },
    required: ["decision", "comment"],
    additionalProperties: false,
  },
  strict: true,
};

export type LeaveDecideResult =
  | { status: "SUCCESS"; decision: "APPROVED" | "REJECTED" }
  | { status: "BLOCKED"; reason: string }
  | { status: "FAILURE"; reason: string };

export async function runAgentLeaveDecide(agentUserId: string, leaveRequestId: string): Promise<LeaveDecideResult> {
  const agentProfile = await db.agentProfile.findUnique({ where: { userId: agentUserId }, include: { user: true } });
  if (!agentProfile || !agentProfile.active || !agentProfile.user.isVirtualAgent) {
    return logBlocked("decide_leave_request", agentUserId, agentProfile?.orgId ?? null, "LeaveRequest", leaveRequestId,
      "Agent profile missing, inactive, or not a virtual agent.");
  }

  try {
    await requirePermission(agentUserId, "attendance.leave.approve");
  } catch {
    return logBlocked("decide_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", leaveRequestId,
      "Agent lacks attendance.leave.approve — same gate a human approver hits.");
  }

  const budget = await checkAndRecordBudget(agentUserId, agentProfile.tokenBudgetPerDay);
  if (!budget.ok) {
    return logBlocked("decide_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", leaveRequestId, budget.reason);
  }

  const client = getAnthropicClient();
  if (!client) {
    return logBlocked("decide_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", leaveRequestId,
      "ANTHROPIC_API_KEY not configured.");
  }

  const request = await db.leaveRequest.findFirst({
    where: { id: leaveRequestId, user: { orgId: agentProfile.orgId } },
    include: { leaveType: { select: { name: true } }, user: { select: { name: true, designation: true } } },
  });
  if (!request) {
    return logBlocked("decide_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", leaveRequestId,
      "Leave request not found in agent's org.");
  }
  if (request.userId === agentUserId) {
    return logBlocked("decide_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", leaveRequestId,
      "Self-approval blocked (same rule decideLeaveRequest enforces server-side).");
  }

  const startedAt = Date.now();
  try {
    const response = await client.messages.create({
      model: agentProfile.model,
      max_tokens: 512,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      system: [
        `You are reviewing a real leave request as the approver. Decide APPROVED or REJECTED with a short, professional comment. Default to approving routine short leave requests unless something in the request looks genuinely wrong (e.g. no reason given, dates in the past). Call decide_leave_request once, then stop.`,
        getRolePack(agentProfile.rolePackKey),
        getDeptPack(agentProfile.deptPackKey),
      ]
        .filter(Boolean)
        .join("\n\n"),
      tools: [DECIDE_TOOL],
      messages: [
        {
          role: "user",
          content: `Requester: ${request.user.name} (${request.user.designation ?? "no designation"})\nLeave type: ${request.leaveType.name}\nDates: ${request.fromDate.toISOString().slice(0, 10)} to ${request.toDate.toISOString().slice(0, 10)}\nReason given: ${request.notes ?? "(none)"}`,
        },
      ],
    });

    const toolUse = response.content.find((b) => b.type === "tool_use" && b.name === "decide_leave_request");
    const latencyMs = Date.now() - startedAt;

    if (!toolUse || toolUse.type !== "tool_use") {
      await logResult("decide_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", leaveRequestId,
        null, "FAILURE", "Model did not call the tool.", agentProfile.model, response.usage.input_tokens,
        response.usage.output_tokens, latencyMs);
      return { status: "FAILURE", reason: "Model did not call the tool." };
    }

    const input = toolUse.input as { decision: "APPROVED" | "REJECTED"; comment: string };
    await decideLeaveRequest({
      requestId: leaveRequestId,
      approverId: agentUserId,
      decision: input.decision,
      comment: input.comment,
    });

    await logResult("decide_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", leaveRequestId,
      "leave.decide", "SUCCESS", input.decision, agentProfile.model, response.usage.input_tokens,
      response.usage.output_tokens, latencyMs);

    return { status: "SUCCESS", decision: input.decision };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error.";
    await logResult("decide_leave_request", agentUserId, agentProfile.orgId, "LeaveRequest", leaveRequestId,
      null, "FAILURE", reason, agentProfile.model, undefined, undefined, Date.now() - startedAt);
    return { status: "FAILURE", reason };
  }
}
