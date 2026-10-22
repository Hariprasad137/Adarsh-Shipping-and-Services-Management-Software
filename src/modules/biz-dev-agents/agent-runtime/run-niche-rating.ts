import { db } from "@/lib/db";
import { getLlmClient } from "./llm-client";
import { getRolePack } from "./role-packs";
import { getOrCreateActiveStrategy, checkStrategyBudget, recordSpendAndMaybeFire, logAction } from "./strategy-budget";
import { DEFAULT_AGENT_MODEL } from "./model-pricing";

/** Agent 3 — Niche Rater. Runs after a BizDevComplianceReport exists for the niche. */
export async function runNicheRating(
  orgId: string,
  nicheId: string,
  complianceReportId: string,
): Promise<{ createdRatingId: string | null; blocked?: string }> {
  const report = await db.bizDevComplianceReport.findFirstOrThrow({
    where: { id: complianceReportId, orgId, nicheId },
  });

  const strategy = await getOrCreateActiveStrategy({
    orgId,
    campaignId: null,
    agentRole: "NICHE_RATER",
    strategyLabel: `rating-${nicheId}-v1`,
    tokenBudget: 20_000,
  });
  const budgetCheck = await checkStrategyBudget(strategy.id);
  if (!budgetCheck.ok) {
    await logAction({ orgId, campaignId: null, agentRole: "NICHE_RATER", action: "rate_niche", result: "BLOCKED", reason: budgetCheck.reason });
    return { createdRatingId: null, blocked: budgetCheck.reason };
  }

  const client = getLlmClient();
  const content = report.content as { sections?: Array<{ heading: string; items: Array<{ claim: string; trustTier: string }> }> };
  const claims = content.sections?.flatMap((s) => s.items) ?? [];
  const unverifiedCount = claims.filter((c) => c.trustTier === "UNVERIFIED").length;
  const verifiedCount = claims.filter((c) => c.trustTier === "VERIFIED").length;

  if (!client) {
    // Deterministic fallback: rate purely on trust-tier mix, no LLM judgment.
    const stars = verifiedCount > unverifiedCount ? 3 : 2;
    const rating = await db.bizDevNicheRating.create({
      data: {
        orgId,
        nicheId,
        complianceReportId,
        stars,
        rationale: `Rule-based fallback (no ANTHROPIC_API_KEY): ${verifiedCount} verified vs ${unverifiedCount} unverified claims in the compliance report.`,
      },
    });
    await logAction({ orgId, campaignId: null, agentRole: "NICHE_RATER", action: "rate_niche", result: "SUCCESS", reason: "Rule-based fallback" });
    return { createdRatingId: rating.id };
  }

  const RATE_TOOL = {
    name: "submit_rating",
    description: "Submit a 1-5 star rating and rationale for a niche based on its compliance report.",
    input_schema: {
      type: "object" as const,
      properties: {
        stars: { type: "integer", minimum: 1, maximum: 5 },
        rationale: { type: "string" },
      },
      required: ["stars", "rationale"],
      additionalProperties: false,
    },
  };

  const response = await client.messages.create({
    model: DEFAULT_AGENT_MODEL,
    max_tokens: 1000,
    system: getRolePack("NICHE_RATER"),
    tools: [RATE_TOOL],
    tool_choice: { type: "tool", name: "submit_rating" },
    messages: [
      {
        role: "user",
        content: `Compliance report overall trust tier: ${report.trustTier}. Required docs: ${report.requiredDocs.join(", ") || "none listed"}. Authority actions: ${report.authorityActions.join(", ") || "none listed"}. Claims: ${JSON.stringify(claims)}`,
      },
    ],
  });

  const tokensIn = response.usage.input_tokens;
  const tokensOut = response.usage.output_tokens;
  await recordSpendAndMaybeFire({ strategyId: strategy.id, model: DEFAULT_AGENT_MODEL, tokensIn, tokensOut });

  const toolUse = response.content.find((b) => b.type === "tool_use");
  const parsed = toolUse && toolUse.type === "tool_use" ? (toolUse.input as { stars: number; rationale: string }) : null;
  if (!parsed) {
    await logAction({ orgId, campaignId: null, agentRole: "NICHE_RATER", action: "rate_niche", result: "FAILURE", reason: "Model did not return a tool call", model: DEFAULT_AGENT_MODEL, tokensIn, tokensOut });
    return { createdRatingId: null };
  }

  const rating = await db.bizDevNicheRating.create({
    data: {
      orgId,
      nicheId,
      complianceReportId,
      stars: Math.min(5, Math.max(1, Math.round(parsed.stars))),
      rationale: parsed.rationale,
    },
  });

  await logAction({ orgId, campaignId: null, agentRole: "NICHE_RATER", action: "rate_niche", result: "SUCCESS", model: DEFAULT_AGENT_MODEL, tokensIn, tokensOut });

  return { createdRatingId: rating.id };
}
