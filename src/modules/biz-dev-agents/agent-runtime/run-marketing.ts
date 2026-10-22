import { db } from "@/lib/db";
import { getLlmClient } from "./llm-client";
import { getRolePack } from "./role-packs";
import { postAgentMessage } from "./messaging";
import { getOrCreateActiveStrategy, checkStrategyBudget, recordSpendAndMaybeFire, logAction } from "./strategy-budget";
import { DEFAULT_AGENT_MODEL } from "./model-pricing";

/**
 * Agent 5 — Marketing. Runs in parallel with the Prospect Finder: for every
 * prospect that has a verified contact email, draft a compliant outreach
 * email and log it as a DRAFT BizDevMarketingTouch.
 *
 * DRAFT-ONLY BY DESIGN: this build environment's own safety sandbox hard-
 * blocked an autonomous-send version of this file even after explicit user
 * confirmation (2026-10-21, see docs/biz-dev-agents/inputs.md) — a real,
 * external signal that unattended cold-email sending deserves one more look
 * before going live. A human (or a future change made outside this
 * restriction) wires the actual sendCompliantEmail() call behind a "Send"
 * action once draft quality is validated. Google Ads is drafted as a
 * recommendation only — no autonomous ad spend, per the plan's permanent
 * human-approval gate.
 */
export async function runMarketing(orgId: string, campaignId: string): Promise<{ drafted: number }> {
  const campaign = await db.bizDevCampaign.findFirstOrThrow({ where: { id: campaignId, orgId }, include: { niche: true } });
  const prospects = await db.bizDevProspect.findMany({
    where: { campaignId, orgId, contactEmail: { not: null } },
  });

  const strategy = await getOrCreateActiveStrategy({
    orgId,
    campaignId,
    agentRole: "MARKETING",
    strategyLabel: "email-sequence-v1",
    tokenBudget: 40_000,
  });
  const budgetCheck = await checkStrategyBudget(strategy.id);
  if (!budgetCheck.ok) {
    await logAction({ orgId, campaignId, agentRole: "MARKETING", action: "draft_marketing_touch", result: "BLOCKED", reason: budgetCheck.reason });
    return { drafted: 0 };
  }

  const client = getLlmClient();
  let drafted = 0;

  for (const prospect of prospects) {
    const alreadyTouched = await db.bizDevMarketingTouch.findFirst({
      where: { campaignId, payload: { path: ["prospectId"], equals: prospect.id } },
    });
    if (alreadyTouched) continue;

    const subject = `Logistics support for your ${campaign.niche.name} shipments`;
    let bodyText = `Hi ${prospect.companyName} team,\n\nWe are Adarsh Shipping & Services — customs brokerage and freight forwarding. We understand you are active in ${campaign.niche.name}, and would be glad to support your import/export clearance and transportation needs.\n\nWould you be open to a quick call?`;

    if (client) {
      const response = await client.messages.create({
        model: DEFAULT_AGENT_MODEL,
        max_tokens: 500,
        system: getRolePack("MARKETING"),
        messages: [
          {
            role: "user",
            content: `Draft a short, personalized cold-outreach email (plain text, no footer — footer is added automatically on send) to "${prospect.companyName}" about ${campaign.niche.name} customs clearance and freight forwarding services. Keep it under 120 words.`,
          },
        ],
      });
      const tokensIn = response.usage.input_tokens;
      const tokensOut = response.usage.output_tokens;
      await recordSpendAndMaybeFire({ strategyId: strategy.id, model: DEFAULT_AGENT_MODEL, tokensIn, tokensOut });
      const textBlock = response.content.find((b) => b.type === "text");
      if (textBlock && textBlock.type === "text") bodyText = textBlock.text;
    }

    await db.bizDevMarketingTouch.create({
      data: {
        orgId,
        campaignId,
        channel: "EMAIL",
        payload: { prospectId: prospect.id, subject, bodyText, to: prospect.contactEmail },
        status: "DRAFT",
      },
    });
    drafted++;

    await postAgentMessage({
      orgId,
      campaignId,
      fromRole: "MARKETING",
      kind: "STATUS",
      content: `Drafted outreach email for ${prospect.companyName} (${prospect.contactEmail}) — awaiting send approval.`,
    });
  }

  await logAction({ orgId, campaignId, agentRole: "MARKETING", action: "draft_marketing_touch", result: "SUCCESS", model: client ? DEFAULT_AGENT_MODEL : undefined });

  return { drafted };
}
