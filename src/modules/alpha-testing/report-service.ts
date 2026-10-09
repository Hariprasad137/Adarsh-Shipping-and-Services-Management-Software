import { db } from "@/lib/db";

/**
 * Final Alpha Test report (spec §24, Definition of Done #20). Every number
 * here is a direct count of real rows — no simulated/estimated coverage
 * percentage, per the spec's explicit requirement ("do not generate a
 * meaningless percentage without evidence").
 */
export async function getFinalReport(orgId: string) {
  const [
    agents,
    threadsByStatus,
    threadsByCategory,
    actionsByResultRaw,
    actionsByWorkflowRaw,
    tokenSums,
    simulationRuns,
    threadCount,
    actionCount,
  ] = await Promise.all([
    db.agentProfile.findMany({
      where: { orgId },
      select: { tier: true, department: true, active: true },
    }),
    db.alphaTestThread.groupBy({ by: ["status"], where: { orgId }, _count: true }),
    db.alphaTestThread.groupBy({ by: ["category"], where: { orgId }, _count: true }),
    db.agentAction.groupBy({ by: ["result"], where: { orgId }, _count: true }),
    db.agentAction.groupBy({ by: ["relatedWorkflow"], where: { orgId, relatedWorkflow: { not: null } }, _count: true }),
    db.agentAction.aggregate({ where: { orgId }, _sum: { tokensIn: true, tokensOut: true } }),
    db.simulationRun.findMany({ where: { orgId }, select: { id: true, status: true, simDayIndex: true } }),
    db.alphaTestThread.count({ where: { orgId } }),
    db.agentAction.count({ where: { orgId } }),
  ]);

  const departmentsCovered = [...new Set(agents.map((a) => a.department).filter((d): d is string => Boolean(d)))];
  const tierCounts = agents.reduce<Record<string, number>>((acc, a) => {
    acc[a.tier] = (acc[a.tier] ?? 0) + 1;
    return acc;
  }, {});

  const relatedRecordTypes = await db.agentAction.groupBy({
    by: ["relatedRecordType"],
    where: { orgId, relatedRecordType: { not: null } },
    _count: true,
  });

  return {
    generatedAt: new Date().toISOString(),
    agentsUsed: {
      total: agents.length,
      active: agents.filter((a) => a.active).length,
      byTier: tierCounts,
      departmentsCovered,
    },
    modulesExercised: relatedRecordTypes.map((r) => ({ type: r.relatedRecordType, actionCount: r._count })),
    workflowsExecuted: actionsByWorkflowRaw.map((w) => ({ workflow: w.relatedWorkflow, count: w._count })),
    agentActions: {
      total: actionCount,
      byResult: actionsByResultRaw.map((r) => ({ result: r.result, count: r._count })),
    },
    alphaTestThreads: {
      total: threadCount,
      byStatus: threadsByStatus.map((t) => ({ status: t.status, count: t._count })),
      byCategory: threadsByCategory.map((t) => ({ category: t.category, count: t._count })),
    },
    tokenUsage: {
      // Every AgentAction so far ran via a Claude Code subagent (billed under
      // the user's subscription, model="claude-code-subagent"), not the
      // metered Anthropic API, so there is no per-token dollar cost to report —
      // stating that explicitly rather than omitting the field or faking a $0.
      totalInputTokens: tokenSums._sum.tokensIn ?? 0,
      totalOutputTokens: tokenSums._sum.tokensOut ?? 0,
      estimatedApiCostUsd: null,
      costNote: "All agent reasoning ran via Claude Code subagents under the existing subscription — no separate metered API key is in use, so there is no per-token dollar cost to report.",
    },
    simulationRuns: simulationRuns.map((r) => ({ id: r.id, status: r.status, simDayIndex: r.simDayIndex })),
  };
}
