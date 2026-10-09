import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { getAnthropicClient } from "./anthropic-client";
import { getRolePack, getDeptPack } from "./knowledge-packs";
import { checkAndRecordBudget, logBlocked, logResult } from "./budget";
import { submitWorkReportApproval } from "@/modules/hrms/service";

/**
 * Real workflow #2, decision side: the resolved approver (TL/Manager)
 * reviews a real WorkReport via submitWorkReportApproval() — same function
 * POST /api/hrms/work-reports/[id]/approve calls, gated by the real
 * "hrms.workreport.approve" permission.
 */

const DECIDE_TOOL = {
  name: "decide_work_report",
  description: "Approve or reject this work report, with a short comment.",
  input_schema: {
    type: "object" as const,
    properties: {
      status: { type: "string" as const, enum: ["APPROVED", "REJECTED"] },
      comments: { type: "string" as const, description: "Short reason for the decision." },
    },
    required: ["status", "comments"],
    additionalProperties: false,
  },
  strict: true,
};

export type WorkReportDecideResult =
  | { status: "SUCCESS"; decision: "APPROVED" | "REJECTED" }
  | { status: "BLOCKED"; reason: string }
  | { status: "FAILURE"; reason: string };

const ACTION = "decide_work_report";

export async function runAgentWorkReportDecide(agentUserId: string, reportId: string): Promise<WorkReportDecideResult> {
  const agentProfile = await db.agentProfile.findUnique({ where: { userId: agentUserId }, include: { user: true } });
  if (!agentProfile || !agentProfile.active || !agentProfile.user.isVirtualAgent) {
    return logBlocked(ACTION, agentUserId, agentProfile?.orgId ?? null, "WorkReport", reportId,
      "Agent profile missing, inactive, or not a virtual agent.");
  }

  try {
    await requirePermission(agentUserId, "hrms.workreport.approve");
  } catch {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "WorkReport", reportId,
      "Agent lacks hrms.workreport.approve — same gate a human approver hits.");
  }

  const budget = await checkAndRecordBudget(agentUserId, agentProfile.tokenBudgetPerDay);
  if (!budget.ok) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "WorkReport", reportId, budget.reason);
  }

  const client = getAnthropicClient();
  if (!client) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "WorkReport", reportId, "ANTHROPIC_API_KEY not configured.");
  }

  const report = await db.workReport.findFirst({
    where: { id: reportId, orgId: agentProfile.orgId },
    include: { user: { select: { name: true, designation: true } } },
  });
  if (!report) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "WorkReport", reportId, "Work report not found in agent's org.");
  }

  const startedAt = Date.now();
  try {
    const response = await client.messages.create({
      model: agentProfile.model,
      max_tokens: 512,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      system: [
        `You are reviewing a team member's daily work report. Approve routine, plausible reports; reject only if the description is empty, nonsensical, or clearly not real work. Call decide_work_report once, then stop.`,
        getRolePack(agentProfile.rolePackKey),
        getDeptPack(agentProfile.deptPackKey),
      ]
        .filter(Boolean)
        .join("\n\n"),
      tools: [DECIDE_TOOL],
      messages: [
        {
          role: "user",
          content: `Employee: ${report.user.name} (${report.user.designation ?? "no designation"})\nDate: ${report.date.toISOString().slice(0, 10)}\nWorked on: ${report.workedOn}\nJob/task: ${report.jobNoName}\nDescription: ${report.description}`,
        },
      ],
    });

    const toolUse = response.content.find((b) => b.type === "tool_use" && b.name === "decide_work_report");
    const latencyMs = Date.now() - startedAt;

    if (!toolUse || toolUse.type !== "tool_use") {
      await logResult(ACTION, agentUserId, agentProfile.orgId, "WorkReport", reportId, null, "FAILURE",
        "Model did not call the tool.", agentProfile.model, response.usage.input_tokens,
        response.usage.output_tokens, latencyMs);
      return { status: "FAILURE", reason: "Model did not call the tool." };
    }

    const input = toolUse.input as { status: "APPROVED" | "REJECTED"; comments: string };
    await submitWorkReportApproval(agentUserId, agentProfile.orgId, reportId, input.status, input.comments);

    await logResult(ACTION, agentUserId, agentProfile.orgId, "WorkReport", reportId, "hrms.workreport.decide",
      "SUCCESS", input.status, agentProfile.model, response.usage.input_tokens, response.usage.output_tokens, latencyMs);

    return { status: "SUCCESS", decision: input.status };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error.";
    await logResult(ACTION, agentUserId, agentProfile.orgId, "WorkReport", reportId, null, "FAILURE", reason,
      agentProfile.model, undefined, undefined, Date.now() - startedAt);
    return { status: "FAILURE", reason };
  }
}
