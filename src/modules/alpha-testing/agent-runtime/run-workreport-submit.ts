import { db } from "@/lib/db";
import { getAnthropicClient } from "./anthropic-client";
import { getRolePack, getDeptPack } from "./knowledge-packs";
import { checkAndRecordBudget, logBlocked, logResult } from "./budget";
import { createWorkReport } from "@/modules/hrms/service";

/**
 * Real workflow #2 (spec §5/§6): an Employee-tier agent submits its own
 * daily work report via the actual HRMS module — createWorkReport() is the
 * same function POST /api/hrms/work-reports calls. This creates a real
 * WorkReport row and fires the real WORK_REPORT_APPROVAL_REQUIRED
 * notification to the resolved approver (requester.managerId), which wakes
 * the TL/Manager agent via dispatch.ts + run-workreport-decide.ts.
 */

const SUBMIT_TOOL = {
  name: "submit_work_report",
  description: "Log today's work report: what was worked on and a short description.",
  input_schema: {
    type: "object" as const,
    properties: {
      jobNoName: { type: "string" as const, description: "Short job/task reference, e.g. a job number or task name." },
      description: { type: "string" as const, description: "1-2 sentence description of the work done." },
    },
    required: ["jobNoName", "description"],
    additionalProperties: false,
  },
  strict: true,
};

export type WorkReportSubmitResult =
  | { status: "SUCCESS"; reportId: string }
  | { status: "BLOCKED"; reason: string }
  | { status: "FAILURE"; reason: string };

const ACTION = "submit_work_report";

export async function runAgentWorkReportSubmit(agentUserId: string): Promise<WorkReportSubmitResult> {
  const agentProfile = await db.agentProfile.findUnique({ where: { userId: agentUserId }, include: { user: true } });
  if (!agentProfile || !agentProfile.active || !agentProfile.user.isVirtualAgent) {
    return logBlocked(ACTION, agentUserId, agentProfile?.orgId ?? null, "WorkReport", null,
      "Agent profile missing, inactive, or not a virtual agent.");
  }

  const budget = await checkAndRecordBudget(agentUserId, agentProfile.tokenBudgetPerDay);
  if (!budget.ok) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "WorkReport", null, budget.reason);
  }

  const client = getAnthropicClient();
  if (!client) {
    return logBlocked(ACTION, agentUserId, agentProfile.orgId, "WorkReport", null, "ANTHROPIC_API_KEY not configured.");
  }

  const startedAt = Date.now();
  try {
    const response = await client.messages.create({
      model: agentProfile.model,
      max_tokens: 512,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      system: [
        `You are a virtual employee logging today's work report. Invent one plausible, department-appropriate task you'd realistically have worked on today. Call submit_work_report once, then stop.`,
        getRolePack(agentProfile.rolePackKey),
        getDeptPack(agentProfile.deptPackKey),
      ]
        .filter(Boolean)
        .join("\n\n"),
      tools: [SUBMIT_TOOL],
      messages: [{ role: "user", content: "Log today's work report." }],
    });

    const toolUse = response.content.find((b) => b.type === "tool_use" && b.name === "submit_work_report");
    const latencyMs = Date.now() - startedAt;

    if (!toolUse || toolUse.type !== "tool_use") {
      await logResult(ACTION, agentUserId, agentProfile.orgId, "WorkReport", null, null, "FAILURE",
        "Model did not call the tool.", agentProfile.model, response.usage.input_tokens,
        response.usage.output_tokens, latencyMs);
      return { status: "FAILURE", reason: "Model did not call the tool." };
    }

    const input = toolUse.input as { jobNoName: string; description: string };
    const report = await createWorkReport(agentUserId, agentProfile.orgId, {
      date: new Date(),
      workedOn: "Office",
      items: [{ jobNoName: input.jobNoName, description: input.description }],
      customValues: {},
      location: { latitude: 0, longitude: 0, address: "Virtual agent — no physical location" },
    });

    await logResult(ACTION, agentUserId, agentProfile.orgId, "WorkReport", report.id, "hrms.workreport.submit",
      "SUCCESS", undefined, agentProfile.model, response.usage.input_tokens, response.usage.output_tokens, latencyMs);

    return { status: "SUCCESS", reportId: report.id };
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error.";
    await logResult(ACTION, agentUserId, agentProfile.orgId, "WorkReport", null, null, "FAILURE", reason,
      agentProfile.model, undefined, undefined, Date.now() - startedAt);
    return { status: "FAILURE", reason };
  }
}
