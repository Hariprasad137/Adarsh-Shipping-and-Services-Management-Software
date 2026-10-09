/**
 * CLI executor for virtual-agent actions, designed to be invoked by a Claude
 * Code subagent (Task/Agent tool) acting as the "brain" instead of a metered
 * Anthropic API call — the user wants agent reasoning billed under the
 * existing Claude Code subscription, not a separate pay-per-token API key
 * (ALPHA_TESTING_PHASE2_ARCHITECTURE.md's LLM-wiring assumption changed
 * 2026-09-19; this replaces the Anthropic-SDK-calling run-*.ts files as the
 * actual execution path — those still work standalone if a key is ever added).
 *
 * This script does ONLY the deterministic part: load the agent, check it's
 * real/active, check the real RBAC/authorization gate, call the real service
 * function, write the AgentAction audit row. All reasoning (what to decide,
 * what dates to pick, what to write) happens in the calling subagent, which
 * passes its decision in as --input. This script never calls an LLM itself.
 *
 * Usage:
 *   npx tsx scripts/agent-act.ts --action=<name> --agent=<userId> --input='{...}'
 *
 * Actions: leave_submit, leave_decide, workreport_submit, workreport_decide,
 *          cha_expense_submit, cha_expense_decide, alpha_test_comment
 *
 * Prints one JSON line to stdout: {"ok": true, ...} or {"ok": false, "error": "..."}.
 */
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const db = new PrismaClient({ adapter } as ConstructorParameters<typeof PrismaClient>[0]);

function parseArgs() {
  const args: Record<string, string> = {};
  for (const arg of process.argv.slice(2)) {
    const match = arg.match(/^--([^=]+)=(.*)$/s);
    if (match) args[match[1]] = match[2];
  }
  return args;
}

async function logAction(
  agentUserId: string,
  orgId: string,
  action: string,
  result: "SUCCESS" | "FAILURE" | "BLOCKED",
  relatedRecordType: string,
  relatedRecordId: string | null,
  relatedWorkflow: string | null,
  reason?: string,
) {
  await db.agentAction.create({
    data: {
      orgId,
      agentUserId,
      action,
      result,
      reason,
      relatedRecordType,
      relatedRecordId: relatedRecordId ?? undefined,
      relatedWorkflow: relatedWorkflow ?? undefined,
      model: "claude-code-subagent", // reasoning billed under the Claude Code subscription, not the Anthropic API
    },
  });
}

async function loadAgent(agentUserId: string) {
  const profile = await db.agentProfile.findUnique({ where: { userId: agentUserId }, include: { user: true } });
  if (!profile || !profile.active || !profile.user.isVirtualAgent) {
    throw new Error("Agent profile missing, inactive, or not a virtual agent.");
  }
  return profile;
}

async function main() {
  const args = parseArgs();
  const action = args.action;
  const agentUserId = args.agent;
  const input = args.input ? JSON.parse(args.input) : {};
  if (!action || !agentUserId) throw new Error("--action and --agent are required.");

  const agentProfile = await loadAgent(agentUserId);
  const orgId = agentProfile.orgId;

  switch (action) {
    case "leave_submit": {
      const { submitLeaveRequest } = await import("../src/modules/leave/request");
      const { request } = await submitLeaveRequest({
        orgId,
        userId: agentUserId,
        leaveTypeId: input.leaveTypeId,
        fromDate: new Date(input.fromDate),
        toDate: new Date(input.toDate),
        halfDay: Boolean(input.halfDay),
        notes: input.notes,
      });
      await logAction(agentUserId, orgId, "submit_leave_request", "SUCCESS", "LeaveRequest", request.id, "leave.submit");
      console.log(JSON.stringify({ ok: true, requestId: request.id, status: request.status }));
      break;
    }
    case "leave_decide": {
      const { requirePermission } = await import("@/lib/rbac");
      await requirePermission(agentUserId, "attendance.leave.approve");
      const { decideLeaveRequest } = await import("../src/modules/leave/request");
      const result = await decideLeaveRequest({
        requestId: input.requestId,
        approverId: agentUserId,
        decision: input.decision,
        comment: input.comment,
      });
      await logAction(agentUserId, orgId, "decide_leave_request", "SUCCESS", "LeaveRequest", input.requestId, "leave.decide", input.decision);
      console.log(JSON.stringify({ ok: true, requestId: input.requestId, status: result.status }));
      break;
    }
    case "workreport_submit": {
      const { createWorkReport } = await import("../src/modules/hrms/service");
      const report = await createWorkReport(agentUserId, orgId, {
        date: new Date(),
        workedOn: "Office",
        items: [{ jobNoName: input.jobNoName, description: input.description }],
        customValues: {},
        location: { latitude: 0, longitude: 0, address: "Virtual agent — no physical location" },
      });
      await logAction(agentUserId, orgId, "submit_work_report", "SUCCESS", "WorkReport", report.id, "hrms.workreport.submit");
      console.log(JSON.stringify({ ok: true, reportId: report.id, status: report.status }));
      break;
    }
    case "workreport_decide": {
      const { requirePermission } = await import("@/lib/rbac");
      await requirePermission(agentUserId, "hrms.workreport.approve");
      const { submitWorkReportApproval } = await import("../src/modules/hrms/service");
      const outcome = await submitWorkReportApproval(agentUserId, orgId, input.reportId, input.status, input.comments);
      await logAction(agentUserId, orgId, "decide_work_report", "SUCCESS", "WorkReport", input.reportId, "hrms.workreport.decide", input.status);
      console.log(JSON.stringify({ ok: true, reportId: input.reportId, status: outcome.status }));
      break;
    }
    case "cha_expense_submit": {
      const { createExpenseRequest } = await import("../src/modules/cha/service");
      const requiredDate = new Date();
      requiredDate.setDate(requiredDate.getDate() + 7);
      const request = await createExpenseRequest(agentUserId, orgId, input.jobId, {
        isUrgent: false,
        lines: [{ category: input.category, purpose: input.purpose, amount: input.amount, requiredDate }],
      });
      await logAction(agentUserId, orgId, "submit_cha_expense_request", "SUCCESS", "ChaExpenseRequest", request.id, "cha.expense.submit");
      console.log(JSON.stringify({ ok: true, requestId: request.id, status: request.status }));
      break;
    }
    case "cha_expense_decide": {
      const { reviewExpenseRequest } = await import("../src/modules/cha/service");
      const result = await reviewExpenseRequest(agentUserId, orgId, input.requestId, input.decision, input.remarks);
      await logAction(agentUserId, orgId, "decide_cha_expense_request", "SUCCESS", "ChaExpenseRequest", input.requestId, "cha.expense.decide", input.decision);
      console.log(JSON.stringify({ ok: true, requestId: input.requestId, status: result.status }));
      break;
    }
    case "alpha_test_comment": {
      const { addComment } = await import("../src/modules/alpha-testing/service");
      const comment = await addComment({ id: agentUserId, orgId }, input.threadId, { body: input.body, authorIsAgent: true });
      await logAction(agentUserId, orgId, "triage_alpha_test_thread", "SUCCESS", "AlphaTestThread", input.threadId, "alpha_testing.triage");
      console.log(JSON.stringify({ ok: true, commentId: comment.id }));
      break;
    }
    // Developer Agent pipeline (spec §13): call once a fix has been
    // implemented, tested, and verified in an isolated worktree — moves the
    // thread to READY_FOR_VERIFICATION with the fix's provenance recorded.
    case "developer_agent_resolve": {
      const { updateThread, addComment } = await import("../src/modules/alpha-testing/service");
      await updateThread({ id: agentUserId, orgId }, input.threadId, {
        status: "READY_FOR_VERIFICATION",
        resolutionDetails: input.resolutionDetails,
        fixReference: input.fixReference,
        verificationStatus: input.verificationStatus ?? "PASSED",
      });
      if (input.comment) {
        await addComment({ id: agentUserId, orgId }, input.threadId, { body: input.comment, authorIsAgent: true });
      }
      await logAction(agentUserId, orgId, "resolve_alpha_test_thread", "SUCCESS", "AlphaTestThread", input.threadId, "developer_agent.fix");
      console.log(JSON.stringify({ ok: true, threadId: input.threadId, status: "READY_FOR_VERIFICATION" }));
      break;
    }
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

main()
  .catch(async (e) => {
    const message = e instanceof Error ? e.message : String(e);
    console.log(JSON.stringify({ ok: false, error: message }));
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
