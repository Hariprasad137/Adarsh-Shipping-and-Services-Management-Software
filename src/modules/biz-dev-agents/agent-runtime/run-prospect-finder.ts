import { db } from "@/lib/db";
import { firecrawlSearch, isFirecrawlConfigured } from "./firecrawl-client";
import { enrichWorkEmail, isEnrichmentConfigured } from "../enrichment/contact-enrichment.service";
import { getLlmClient } from "./llm-client";
import { getRolePack } from "./role-packs";
import { getOrCreateActiveStrategy, checkStrategyBudget, recordSpendAndMaybeFire, logAction } from "./strategy-budget";
import { DEFAULT_AGENT_MODEL } from "./model-pricing";

/**
 * Agent 4 — Importer/Exporter Finder. Every prospect written requires a real
 * sourceUrl (enforced by the DB column being non-nullable) — a candidate
 * with no source is simply never inserted, never silently relaxed.
 */
export async function runProspectFinder(
  orgId: string,
  campaignId: string,
): Promise<{ created: number; blocked?: string }> {
  const campaign = await db.bizDevCampaign.findFirstOrThrow({
    where: { id: campaignId, orgId },
    include: { niche: true },
  });

  if (!isFirecrawlConfigured()) {
    await logAction({ orgId, campaignId, agentRole: "PROSPECT_FINDER", action: "find_prospects", result: "BLOCKED", reason: "FIRECRAWL_API_KEY not configured" });
    return { created: 0, blocked: "FIRECRAWL_API_KEY not configured" };
  }

  const strategy = await getOrCreateActiveStrategy({
    orgId,
    campaignId,
    agentRole: "PROSPECT_FINDER",
    strategyLabel: "web-search-prospecting-v1",
    tokenBudget: 60_000,
    creditBudget: 20, // enrichment calls
  });
  const budgetCheck = await checkStrategyBudget(strategy.id);
  if (!budgetCheck.ok) {
    await logAction({ orgId, campaignId, agentRole: "PROSPECT_FINDER", action: "find_prospects", result: "BLOCKED", reason: budgetCheck.reason });
    return { created: 0, blocked: budgetCheck.reason };
  }

  const results = await firecrawlSearch(
    `${campaign.niche.name} importer OR exporter company India site:linkedin.com OR site:indiamart.com OR official website`,
    10,
  );
  if (!results || results.length === 0) {
    await logAction({ orgId, campaignId, agentRole: "PROSPECT_FINDER", action: "find_prospects", result: "FAILURE", reason: "No search results" });
    return { created: 0 };
  }

  const client = getLlmClient();
  let candidates: Array<{ companyName: string; country?: string; website?: string; sourceUrl: string }> = [];

  if (!client) {
    // Rule-based fallback: one candidate per search hit, company name = page title.
    candidates = results.map((r) => ({ companyName: r.title, website: r.url, sourceUrl: r.url }));
  } else {
    const EXTRACT_TOOL = {
      name: "extract_companies",
      description: "Extract distinct company names that plausibly import/export this product from search results.",
      input_schema: {
        type: "object" as const,
        properties: {
          companies: {
            type: "array",
            items: {
              type: "object",
              properties: {
                companyName: { type: "string" },
                country: { type: "string" },
                website: { type: "string" },
                sourceUrl: { type: "string" },
              },
              required: ["companyName", "sourceUrl"],
              additionalProperties: false,
            },
          },
        },
        required: ["companies"],
        additionalProperties: false,
      },
    };

    const hitsText = results.map((r, i) => `[${i}] ${r.title} — ${r.url}\n${r.description ?? ""}`).join("\n\n");
    const response = await client.messages.create({
      model: DEFAULT_AGENT_MODEL,
      max_tokens: 4000,
      system: getRolePack("PROSPECT_FINDER"),
      tools: [EXTRACT_TOOL],
      tool_choice: { type: "tool", name: "extract_companies" },
      messages: [
        {
          role: "user",
          content: `Niche: "${campaign.niche.name}". Extract candidate companies. Every sourceUrl MUST be copied exactly from this list:\n\n${hitsText}`,
        },
      ],
    });

    const tokensIn = response.usage.input_tokens;
    const tokensOut = response.usage.output_tokens;
    await recordSpendAndMaybeFire({ strategyId: strategy.id, model: DEFAULT_AGENT_MODEL, tokensIn, tokensOut });

    const toolUse = response.content.find((b) => b.type === "tool_use");
    const parsed =
      toolUse && toolUse.type === "tool_use"
        ? (toolUse.input as { companies: Array<{ companyName: string; country?: string; website?: string; sourceUrl: string }> })
        : null;

    const validUrls = new Set(results.map((r) => r.url));
    candidates = (parsed?.companies ?? []).filter((c) => validUrls.has(c.sourceUrl));
  }

  let created = 0;
  for (const candidate of candidates) {
    let contactEmail: string | undefined;
    let enrichmentProvider: string | undefined;

    if (isEnrichmentConfigured()) {
      try {
        const enriched = await enrichWorkEmail({ name: candidate.companyName, employer: candidate.companyName });
        if (enriched?.email) {
          contactEmail = enriched.email;
          enrichmentProvider = enriched.provider;
          await recordSpendAndMaybeFire({ strategyId: strategy.id, model: DEFAULT_AGENT_MODEL, tokensIn: 0, tokensOut: 0, creditsSpent: 1 });
        }
      } catch {
        // Enrichment is best-effort — a failed lookup still leaves a valid,
        // sourced prospect with no contact email, never a fabricated one.
      }
    }

    await db.bizDevProspect.create({
      data: {
        orgId,
        campaignId,
        companyName: candidate.companyName,
        country: candidate.country,
        website: candidate.website,
        contactEmail,
        sourceUrl: candidate.sourceUrl,
        dataTrustTier: client ? "AI_INFERRED" : "UNVERIFIED",
        enrichmentProvider,
      },
    });
    created++;
  }

  await logAction({ orgId, campaignId, agentRole: "PROSPECT_FINDER", action: "find_prospects", result: "SUCCESS", model: client ? DEFAULT_AGENT_MODEL : undefined });

  return { created };
}
