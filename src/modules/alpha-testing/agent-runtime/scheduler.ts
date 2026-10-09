import { db } from "@/lib/db";

/**
 * Phase 7 scheduler (spec §7/§8): deterministic only — no LLM call here. Finds
 * what actually needs an agent's attention right now, and advances a RUNNING
 * SimulationRun's simulated clock. The actual reasoning for each pending item
 * happens in a spawned Claude Code subagent (see ALPHA_TESTING_PHASE2_ARCHITECTURE.md
 * §6b) that then calls scripts/agent-act.ts — this module only decides WHAT
 * needs attention, never WHAT TO DO about it.
 */

export type PendingItem =
  | { kind: "alpha_test_thread"; agentUserId: string; threadId: string; role: "triage" | "develop" }
  | { kind: "leave_decide"; agentUserId: string; requestId: string }
  | { kind: "workreport_decide"; agentUserId: string; reportId: string }
  | { kind: "cha_expense_decide"; agentUserId: string; requestId: string };

/** Everything a real human/agent approver currently has sitting in their queue,
 *  across every workflow wired so far. Ordered oldest-first (process backlog
 *  in submission order, like a real inbox). */
export async function getPendingWork(orgId: string): Promise<PendingItem[]> {
  const items: PendingItem[] = [];

  const threads = await db.alphaTestThread.findMany({
    where: {
      orgId,
      status: { in: ["OPEN", "IN_PROGRESS"] },
      assignedDeveloperUserId: { not: null },
    },
    orderBy: { createdAt: "asc" },
    select: { id: true, assignedDeveloperUserId: true, status: true, comments: { select: { id: true }, take: 1 } },
  });
  for (const t of threads) {
    if (!t.assignedDeveloperUserId) continue;
    items.push({
      kind: "alpha_test_thread",
      agentUserId: t.assignedDeveloperUserId,
      threadId: t.id,
      role: t.comments.length === 0 ? "triage" : "develop",
    });
  }

  const leaves = await db.leaveRequest.findMany({
    where: { status: "PENDING_APPROVAL", user: { orgId } },
    orderBy: { createdAt: "asc" },
    include: { approvalSteps: { where: { status: "PENDING" }, take: 1 } },
  });
  for (const l of leaves) {
    const approverId = l.approvalSteps[0]?.approverUserId ?? l.approverId;
    if (approverId) items.push({ kind: "leave_decide", agentUserId: approverId, requestId: l.id });
  }

  const reports = await db.workReport.findMany({
    where: { orgId, status: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: { approvals: { where: { status: "PENDING" }, take: 1 } },
  });
  for (const r of reports) {
    const approverId = r.approvals[0]?.approverId;
    if (approverId) items.push({ kind: "workreport_decide", agentUserId: approverId, reportId: r.id });
  }

  const expenses = await db.chaExpenseRequest.findMany({
    where: { orgId, status: "UNDER_REVIEW" },
    orderBy: { createdAt: "asc" },
    include: {
      job: { select: { primaryOwnerId: true, assignedManagerId: true } },
    },
  });
  for (const e of expenses) {
    const reviewerId = e.job?.assignedManagerId ?? e.job?.primaryOwnerId;
    if (reviewerId) items.push({ kind: "cha_expense_decide", agentUserId: reviewerId, requestId: e.id });
  }

  return items;
}

/** Advances simDayIndex/simClockAt off real elapsed time × speedMultiplier.
 *  Auto-completes the run once dayCount is reached. Deterministic — no LLM. */
export async function tickSimulationClock(runId: string) {
  const run = await db.simulationRun.findUniqueOrThrow({ where: { id: runId } });
  if (run.status !== "RUNNING" || !run.startedAt) return run;

  const config = run.config as { dayCount?: number; speedMultiplier?: number };
  const speedMultiplier = config.speedMultiplier ?? 24;
  const dayCount = config.dayCount ?? 5;

  const realElapsedMs = Date.now() - run.startedAt.getTime();
  const simulatedElapsedMs = realElapsedMs * speedMultiplier;
  const simDayIndex = Math.min(Math.floor(simulatedElapsedMs / (24 * 60 * 60 * 1000)), dayCount);
  const simClockAt = new Date(run.startedAt.getTime() + simulatedElapsedMs);

  const isComplete = simDayIndex >= dayCount;
  return db.simulationRun.update({
    where: { id: runId },
    data: {
      simDayIndex,
      simClockAt,
      status: isComplete ? "COMPLETED" : run.status,
      completedAt: isComplete ? new Date() : undefined,
    },
  });
}
