import { db } from "@/lib/db";
import { firecrawlSearch, isFirecrawlConfigured } from "./firecrawl-client";
import { getLlmClient } from "./llm-client";
import { getRolePack } from "./role-packs";
import { getOrCreateActiveStrategy, checkStrategyBudget, recordSpendAndMaybeFire, logAction } from "./strategy-budget";
import { DEFAULT_AGENT_MODEL } from "./model-pricing";

const NICHE_SCOUT_QUERIES = [
  "which products India importing most currently trending 2026",
  "India export growth product categories 2026 news",
  "customs clearance demand rising product category India",
];

/**
 * Agent 1 — Market Niche Scout. Firecrawl search first (always); if an LLM
 * key is present, synthesize the raw hits into named niches with a tool
 * call that can only emit {name, evidence[], sourceUrls} — structurally
 * cannot fabricate a source. If no key, falls back to one niche candidate
 * per query grouping raw hits as evidence — honest, lower-polish, never
 * fabricated.
 */
export async function runNicheScout(orgId: string): Promise<{ created: number; blocked?: string }> {
  if (!isFirecrawlConfigured()) {
    await logAction({
      orgId,
      campaignId: null,
      agentRole: "NICHE_SCOUT",
      action: "scout_niches",
      result: "BLOCKED",
      reason: "FIRECRAWL_API_KEY not configured",
    });
    return { created: 0, blocked: "FIRECRAWL_API_KEY not configured" };
  }

  const strategy = await getOrCreateActiveStrategy({
    orgId,
    campaignId: null,
    agentRole: "NICHE_SCOUT",
    strategyLabel: "web-search-scan-v1",
    tokenBudget: 50_000,
  });

  const budgetCheck = await checkStrategyBudget(strategy.id);
  if (!budgetCheck.ok) {
    await logAction({
      orgId,
      campaignId: null,
      agentRole: "NICHE_SCOUT",
      action: "scout_niches",
      result: "BLOCKED",
      reason: budgetCheck.reason,
    });
    return { created: 0, blocked: budgetCheck.reason };
  }

  const allHits: { query: string; url: string; title: string; description?: string }[] = [];
  for (const query of NICHE_SCOUT_QUERIES) {
    const results = await firecrawlSearch(query, 6);
    for (const r of results ?? []) {
      allHits.push({ query, url: r.url, title: r.title, description: r.description });
    }
  }

  if (allHits.length === 0) {
    await logAction({
      orgId,
      campaignId: null,
      agentRole: "NICHE_SCOUT",
      action: "scout_niches",
      result: "FAILURE",
      reason: "No search results returned",
    });
    return { created: 0 };
  }

  const client = getLlmClient();
  let created = 0;

  if (!client) {
    // Rule-based fallback: one niche candidate per query, evidence = raw hits.
    for (const query of NICHE_SCOUT_QUERIES) {
      const hits = allHits.filter((h) => h.query === query);
      if (hits.length === 0) continue;
      await db.bizDevNiche.create({
        data: {
          orgId,
          name: query,
          evidence: hits.map((h) => ({ claim: h.title, sourceUrl: h.url })),
          sourceUrls: hits.map((h) => h.url),
        },
      });
      created++;
    }
    await logAction({
      orgId,
      campaignId: null,
      agentRole: "NICHE_SCOUT",
      action: "scout_niches",
      result: "SUCCESS",
      reason: "Rule-based fallback (no ANTHROPIC_API_KEY)",
    });
    return { created };
  }

  const EXTRACT_NICHES_TOOL = {
    name: "extract_niches",
    description: "Extract distinct product niches from search results, each with cited evidence.",
    input_schema: {
      type: "object" as const,
      properties: {
        niches: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              evidenceSummary: { type: "string" },
              sourceUrls: { type: "array", items: { type: "string" } },
            },
            required: ["name", "evidenceSummary", "sourceUrls"],
            additionalProperties: false,
          },
        },
      },
      required: ["niches"],
      additionalProperties: false,
    },
  };

  const hitsText = allHits
    .map((h, i) => `[${i}] (${h.query}) ${h.title} — ${h.url}\n${h.description ?? ""}`)
    .join("\n\n");

  const response = await client.messages.create({
    model: DEFAULT_AGENT_MODEL,
    max_tokens: 4000,
    system: getRolePack("NICHE_SCOUT"),
    tools: [EXTRACT_NICHES_TOOL],
    tool_choice: { type: "tool", name: "extract_niches" },
    messages: [
      {
        role: "user",
        content: `Here are raw web-search hits. Group them into distinct product niches. Every sourceUrl you cite MUST be copied exactly from this list — never invent one.\n\n${hitsText}`,
      },
    ],
  });

  const tokensIn = response.usage.input_tokens;
  const tokensOut = response.usage.output_tokens;
  await recordSpendAndMaybeFire({ strategyId: strategy.id, model: DEFAULT_AGENT_MODEL, tokensIn, tokensOut });

  const toolUse = response.content.find((b) => b.type === "tool_use");
  const parsed = toolUse && toolUse.type === "tool_use" ? (toolUse.input as { niches: Array<{ name: string; evidenceSummary: string; sourceUrls: string[] }> }) : null;

  if (parsed) {
    const validUrls = new Set(allHits.map((h) => h.url));
    for (const n of parsed.niches) {
      const sourceUrls = n.sourceUrls.filter((u) => validUrls.has(u));
      if (sourceUrls.length === 0) continue; // structural guard: no verified source, no niche
      await db.bizDevNiche.create({
        data: {
          orgId,
          name: n.name,
          evidence: [{ claim: n.evidenceSummary, sourceUrl: sourceUrls[0] }],
          sourceUrls,
        },
      });
      created++;
    }
  }

  await logAction({
    orgId,
    campaignId: null,
    agentRole: "NICHE_SCOUT",
    action: "scout_niches",
    result: "SUCCESS",
    model: DEFAULT_AGENT_MODEL,
    tokensIn,
    tokensOut,
  });

  return { created };
}
