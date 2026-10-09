import { db } from "@/lib/db";

/** Deterministic checks belong in code, not the LLM (spec §18). Shared by every
 *  agent tool so budget enforcement and the AgentAction audit trail (spec §21)
 *  are consistent across workflows. */

export async function checkAndRecordBudget(
  agentUserId: string,
  tokenBudgetPerDay: number,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const usedToday = await db.agentAction.aggregate({
    where: { agentUserId, createdAt: { gte: startOfDay } },
    _sum: { tokensIn: true, tokensOut: true },
  });
  const tokensUsedToday = (usedToday._sum.tokensIn ?? 0) + (usedToday._sum.tokensOut ?? 0);
  if (tokensUsedToday >= tokenBudgetPerDay) {
    return { ok: false, reason: `Daily token budget exhausted (${tokensUsedToday}/${tokenBudgetPerDay}).` };
  }
  return { ok: true };
}

export async function logResult(
  action: string,
  agentUserId: string,
  orgId: string,
  relatedRecordType: string,
  relatedRecordId: string | null,
  relatedWorkflow: string | null | undefined,
  result: "SUCCESS" | "FAILURE" | "BLOCKED",
  reason: string | undefined,
  model: string | undefined,
  tokensIn: number | undefined,
  tokensOut: number | undefined,
  latencyMs: number | undefined,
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
      model,
      tokensIn,
      tokensOut,
      latencyMs,
    },
  });
}

export async function logBlocked(
  action: string,
  agentUserId: string,
  orgId: string | null,
  relatedRecordType: string,
  relatedRecordId: string | null,
  reason: string,
): Promise<{ status: "BLOCKED"; reason: string }> {
  if (orgId) {
    await logResult(action, agentUserId, orgId, relatedRecordType, relatedRecordId, undefined, "BLOCKED", reason,
      undefined, undefined, undefined, undefined);
  }
  return { status: "BLOCKED", reason };
}
