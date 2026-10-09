import { db } from "@/lib/db";
import type { Notification } from "@/generated/prisma/client";

/**
 * Event-driven agent wake (spec §19): called non-blocking from
 * notifications/service.ts createNotification() for every notification.
 * Cheap no-op for the overwhelming majority (human recipients, unregistered
 * kinds) — one indexed lookup, then an early return.
 *
 * Registered kinds map to a handler that receives the agent's own userId and
 * the triggering notification. Add a new kind here as each workflow gets a
 * real agent handler — do not build speculative handlers for workflows that
 * don't have one yet (see ALPHA_TESTING_PHASE1_DISCOVERY.md for what's real).
 */
type AgentWakeHandler = (agentUserId: string, notification: Notification) => Promise<void>;

const HANDLERS: Record<string, AgentWakeHandler> = {
  ALPHA_TEST_THREAD_ASSIGNED: async (agentUserId, notification) => {
    const payload = notification.payload as { threadId?: string } | null;
    if (!payload?.threadId) return;
    const { runAgentTriage } = await import("./run-triage");
    await runAgentTriage(agentUserId, payload.threadId);
  },
  // Real workflow (spec §6): fires from leave/request.ts submitLeaveRequest()
  // notifyMany() to every resolved approver — usually just the requester's
  // manager, via the real managerId hierarchy wired in seed-alpha-testing-agents.ts.
  LEAVE_REQUEST_SUBMITTED: async (agentUserId, notification) => {
    const payload = notification.payload as { leaveRequestId?: string } | null;
    if (!payload?.leaveRequestId) return;
    const { runAgentLeaveDecide } = await import("./run-leave-decide");
    await runAgentLeaveDecide(agentUserId, payload.leaveRequestId);
  },
  // Real workflow (spec §6): fires from hrms/service.ts createWorkReport() /
  // submitWorkReportApproval() to the next approver in the (up to 2-level)
  // chain, via requester.managerId / .tlId.
  WORK_REPORT_APPROVAL_REQUIRED: async (agentUserId, notification) => {
    const payload = notification.payload as { reportId?: string } | null;
    const reportId = payload?.reportId ?? extractReportIdFromLink(notification.link);
    if (!reportId) return;
    const { runAgentWorkReportDecide } = await import("./run-workreport-decide");
    await runAgentWorkReportDecide(agentUserId, reportId);
  },
  // Real workflow (Customs Broker): fires from cha/service.ts
  // createExpenseRequest() to the job's owner/manager/APPROVAL assignees.
  // No requestId in the notification payload or link (see createExpenseRequest
  // call site) — look up the newest UNDER_REVIEW request on a job this
  // reviewer actually owns/manages/is assigned to, same scoping
  // reviewExpenseRequest's own authorization check uses.
  CHA_EXPENSE_SUBMITTED: async (agentUserId) => {
    const pending = await db.chaExpenseRequest.findFirst({
      where: {
        status: "UNDER_REVIEW",
        job: {
          OR: [
            { primaryOwnerId: agentUserId },
            { assignedManagerId: agentUserId },
            { assignments: { some: { userId: agentUserId, responsibility: "APPROVAL" } } },
          ],
        },
      },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (!pending) return;
    const { runAgentChaExpenseDecide } = await import("./run-cha-expense-decide");
    await runAgentChaExpenseDecide(agentUserId, pending.id);
  },
};

/** sendWorkReportNotification (hrms/service.ts) doesn't set payload — the
 *  report id is only in the link query string (?report=<id>). Fall back to
 *  parsing it rather than changing that call site's established shape. */
function extractReportIdFromLink(link: string | null): string | null {
  if (!link) return null;
  const match = link.match(/[?&]report=([^&]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function dispatchAgentWake(userId: string, kind: string, notification: Notification): Promise<void> {
  const handler = HANDLERS[kind];
  if (!handler) return;

  const user = await db.user.findUnique({ where: { id: userId }, select: { isVirtualAgent: true } });
  if (!user?.isVirtualAgent) return;

  await handler(userId, notification);
}
