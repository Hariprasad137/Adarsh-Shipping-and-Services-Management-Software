import { db } from "@/lib/db";
import { firecrawlSearch, isFirecrawlConfigured } from "./firecrawl-client";
import { getLlmClient } from "./llm-client";
import { getRolePack } from "./role-packs";
import { getOrCreateActiveStrategy, checkStrategyBudget, recordSpendAndMaybeFire, logAction } from "./strategy-budget";
import { DEFAULT_AGENT_MODEL } from "./model-pricing";

/** Agent 2 — Compliance & Risk Researcher. One run per niche. */
export async function runComplianceResearch(
  orgId: string,
  nicheId: string,
): Promise<{ createdReportId: string | null; blocked?: string }> {
  const niche = await db.bizDevNiche.findFirstOrThrow({ where: { id: nicheId, orgId } });

  if (!isFirecrawlConfigured()) {
    await logAction({ orgId, campaignId: null, agentRole: "COMPLIANCE_RESEARCHER", action: "research_compliance", result: "BLOCKED", reason: "FIRECRAWL_API_KEY not configured" });
    return { createdReportId: null, blocked: "FIRECRAWL_API_KEY not configured" };
  }

  const strategy = await getOrCreateActiveStrategy({
    orgId,
    campaignId: null,
    agentRole: "COMPLIANCE_RESEARCHER",
    strategyLabel: `compliance-${nicheId}-v1`,
    tokenBudget: 60_000,
  });
  const budgetCheck = await checkStrategyBudget(strategy.id);
  if (!budgetCheck.ok) {
    await logAction({ orgId, campaignId: null, agentRole: "COMPLIANCE_RESEARCHER", action: "research_compliance", result: "BLOCKED", reason: budgetCheck.reason });
    return { createdReportId: null, blocked: budgetCheck.reason };
  }

  const results = await firecrawlSearch(
    `${niche.name} India import export compliance documentation customs authority requirements`,
    8,
  );
  if (!results || results.length === 0) {
    await logAction({ orgId, campaignId: null, agentRole: "COMPLIANCE_RESEARCHER", action: "research_compliance", result: "FAILURE", reason: "No search results" });
    return { createdReportId: null };
  }

  const client = getLlmClient();

  if (!client) {
    const report = await db.bizDevComplianceReport.create({
      data: {
        orgId,
        nicheId,
        content: { sections: [{ heading: "Raw sources (unprocessed, no AI key)", items: results.map((r) => ({ claim: r.title, sourceUrl: r.url, trustTier: "UNVERIFIED" })) }] },
        trustTier: "UNVERIFIED",
        requiredDocs: [],
        authorityActions: [],
      },
    });
    await logAction({ orgId, campaignId: null, agentRole: "COMPLIANCE_RESEARCHER", action: "research_compliance", result: "SUCCESS", reason: "Rule-based fallback (no ANTHROPIC_API_KEY)" });
    return { createdReportId: report.id };
  }

  const RESEARCH_TOOL = {
    name: "submit_compliance_report",
    description: "Submit a structured compliance/risk research report for one product niche.",
    input_schema: {
      type: "object" as const,
      properties: {
        overallTrustTier: { type: "string", enum: ["VERIFIED", "AI_INFERRED", "UNVERIFIED"] },
        claims: {
          type: "array",
          items: {
            type: "object",
            properties: {
              claim: { type: "string" },
              sourceUrl: { type: "string" },
              trustTier: { type: "string", enum: ["VERIFIED", "AI_INFERRED", "UNVERIFIED"] },
            },
            required: ["claim", "sourceUrl", "trustTier"],
            additionalProperties: false,
          },
        },
        requiredDocs: { type: "array", items: { type: "string" } },
        authorityActions: { type: "array", items: { type: "string" } },
      },
      required: ["overallTrustTier", "claims", "requiredDocs", "authorityActions"],
      additionalProperties: false,
    },
  };

  const hitsText = results.map((r, i) => `[${i}] ${r.title} — ${r.url}\n${r.description ?? ""}`).join("\n\n");

  const response = await client.messages.create({
    model: DEFAULT_AGENT_MODEL,
    max_tokens: 4000,
    system: getRolePack("COMPLIANCE_RESEARCHER"),
    tools: [RESEARCH_TOOL],
    tool_choice: { type: "tool", name: "submit_compliance_report" },
    messages: [
      {
        role: "user",
        content: `Niche: "${niche.name}". Research compliance/risk from these sources. Every sourceUrl you cite MUST be copied exactly from this list:\n\n${hitsText}`,
      },
    ],
  });

  const tokensIn = response.usage.input_tokens;
  const tokensOut = response.usage.output_tokens;
  await recordSpendAndMaybeFire({ strategyId: strategy.id, model: DEFAULT_AGENT_MODEL, tokensIn, tokensOut });

  const toolUse = response.content.find((b) => b.type === "tool_use");
  const parsed =
    toolUse && toolUse.type === "tool_use"
      ? (toolUse.input as {
          overallTrustTier: string;
          claims: Array<{ claim: string; sourceUrl: string; trustTier: string }>;
          requiredDocs: string[];
          authorityActions: string[];
        })
      : null;

  if (!parsed) {
    await logAction({ orgId, campaignId: null, agentRole: "COMPLIANCE_RESEARCHER", action: "research_compliance", result: "FAILURE", reason: "Model did not return a tool call", model: DEFAULT_AGENT_MODEL, tokensIn, tokensOut });
    return { createdReportId: null };
  }

  const validUrls = new Set(results.map((r) => r.url));
  const claims = parsed.claims.filter((c) => validUrls.has(c.sourceUrl));

  const report = await db.bizDevComplianceReport.create({
    data: {
      orgId,
      nicheId,
      content: { sections: [{ heading: "Findings", items: claims }] },
      trustTier: parsed.overallTrustTier,
      requiredDocs: parsed.requiredDocs,
      authorityActions: parsed.authorityActions,
    },
  });

  await logAction({ orgId, campaignId: null, agentRole: "COMPLIANCE_RESEARCHER", action: "research_compliance", result: "SUCCESS", model: DEFAULT_AGENT_MODEL, tokensIn, tokensOut });

  return { createdReportId: report.id };
}
