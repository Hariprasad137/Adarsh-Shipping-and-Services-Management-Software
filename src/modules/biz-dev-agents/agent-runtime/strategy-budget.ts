import { db } from "@/lib/db";
import { estimateUsdCost } from "./model-pricing";

/**
 * Strategy-scoped budget ledger — the deliberate fix over alpha-testing's
 * budget.ts, which is keyed on (agent + calendar day) only. Here the budget
 * is keyed on (campaign, agentRole, strategyLabel): when THIS approach runs
 * out of tokens/credits, THAT approach gets fired, not the whole agent for
 * the day. Deterministic checks belong in code, not the LLM — same principle
 * alpha-testing's budget.ts documents, reused here.
 */

export async function getOrCreateActiveStrategy(params: {
  orgId: string;
  campaignId: string | null;
  agentRole: string;
  strategyLabel: string;
  tokenBudget: number;
  creditBudget?: number;
}) {
  const existing = await db.bizDevStrategyBudget.findFirst({
    where: {
      orgId: params.orgId,
      campaignId: params.campaignId,
      agentRole: params.agentRole,
      strategyLabel: params.strategyLabel,
      status: "ACTIVE",
    },
  });
  if (existing) return existing;

  return db.bizDevStrategyBudget.create({
    data: {
      orgId: params.orgId,
      campaignId: params.campaignId,
      agentRole: params.agentRole,
      strategyLabel: params.strategyLabel,
      tokenBudget: params.tokenBudget,
      creditBudget: params.creditBudget ?? 0,
    },
  });
}

export async function checkStrategyBudget(
  strategyId: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const strategy = await db.bizDevStrategyBudget.findUniqueOrThrow({ where: { id: strategyId } });
  if (strategy.status !== "ACTIVE") {
    return { ok: false, reason: `Strategy is ${strategy.status.toLowerCase()}, not active.` };
  }
  if (strategy.tokensSpent >= strategy.tokenBudget) {
    return { ok: false, reason: `Token budget exhausted (${strategy.tokensSpent}/${strategy.tokenBudget}).` };
  }
  if (strategy.creditBudget > 0 && strategy.creditsSpent >= strategy.creditBudget) {
    return { ok: false, reason: `Credit budget exhausted (${strategy.creditsSpent}/${strategy.creditBudget}).` };
  }
  return { ok: true };
}

/** Records spend against a strategy and fires it the instant it breaches either cap. */
export async function recordSpendAndMaybeFire(params: {
  strategyId: string;
  model: string;
  tokensIn: number;
  tokensOut: number;
  creditsSpent?: number;
}): Promise<{ fired: boolean; reason?: string }> {
  const usd = estimateUsdCost(params.model, params.tokensIn, params.tokensOut);
  const updated = await db.bizDevStrategyBudget.update({
    where: { id: params.strategyId },
    data: {
      tokensSpent: { increment: params.tokensIn + params.tokensOut },
      creditsSpent: { increment: params.creditsSpent ?? 0 },
      usdCostEstimate: { increment: usd },
    },
  });

  if (updated.status === "ACTIVE" && updated.tokensSpent >= updated.tokenBudget) {
    const reason = `Token budget exhausted (${updated.tokensSpent}/${updated.tokenBudget}).`;
    await fireStrategy(updated.id, reason);
    return { fired: true, reason };
  }
  if (
    updated.status === "ACTIVE" &&
    updated.creditBudget > 0 &&
    updated.creditsSpent >= updated.creditBudget
  ) {
    const reason = `Credit budget exhausted (${updated.creditsSpent}/${updated.creditBudget}).`;
    await fireStrategy(updated.id, reason);
    return { fired: true, reason };
  }
  return { fired: false };
}

export async function fireStrategy(strategyId: string, reason: string) {
  await db.bizDevStrategyBudget.update({
    where: { id: strategyId },
    data: { status: "EXHAUSTED_FIRED", firedAt: new Date(), firedReason: reason },
  });
}

export async function logAction(params: {
  orgId: string;
  campaignId: string | null;
  agentRole: string;
  action: string;
  reason?: string;
  result: "SUCCESS" | "FAILURE" | "BLOCKED";
  tokensIn?: number;
  tokensOut?: number;
  model?: string;
  tool?: string;
  correlationId?: string;
}) {
  await db.bizDevAgentActionLog.create({
    data: {
      orgId: params.orgId,
      campaignId: params.campaignId,
      agentRole: params.agentRole,
      action: params.action,
      reason: params.reason,
      result: params.result,
      tokensIn: params.tokensIn,
      tokensOut: params.tokensOut,
      model: params.model,
      tool: params.tool,
      correlationId: params.correlationId,
    },
  });
}
