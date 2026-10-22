import { db } from "@/lib/db";
import * as crmService from "@/modules/crm/service";
import { getLlmClient } from "./llm-client";
import { getRolePack } from "./role-packs";
import { postAgentMessage } from "./messaging";
import { getOrCreateActiveStrategy, checkStrategyBudget, recordSpendAndMaybeFire, logAction } from "./strategy-budget";
import { DEFAULT_AGENT_MODEL } from "./model-pricing";

/**
 * Agent 6 — Sales. Consumes prospects that Marketing has drafted/sent an
 * outreach to and have no sales thread yet: drafts a personalized pitch,
 * opens a BizDevSalesThread, requests a meeting, and hands the prospect to
 * the real CRM pipeline (a new CrmLead) so a human can take the meeting and
 * close. Does not attempt to detect or parse an actual reply — Phase 3 has
 * no inbound-email ingestion yet; replyReceived is filled in manually or by
 * a later phase.
 *
 * ponytail: sales-rep assignment is a placeholder (the campaign creator),
 * not the real round-robin "sales pool" concept Justdial's config uses.
 * Upgrade to a proper pool/role assignment when more than one org needs this.
 */
export async function runSales(orgId: string, campaignId: string): Promise<{ pitched: number }> {
  const campaign = await db.bizDevCampaign.findFirstOrThrow({ where: { id: campaignId, orgId }, include: { niche: true } });
  const touchedProspects = await db.bizDevProspect.findMany({
    where: {
      campaignId,
      orgId,
      threads: { none: {} },
      OR: [{ contactEmail: { not: null } }],
    },
  });

  const strategy = await getOrCreateActiveStrategy({
    orgId,
    campaignId,
    agentRole: "SALES",
    strategyLabel: "pitch-and-handoff-v1",
    tokenBudget: 40_000,
  });
  const budgetCheck = await checkStrategyBudget(strategy.id);
  if (!budgetCheck.ok) {
    await logAction({ orgId, campaignId, agentRole: "SALES", action: "pitch_and_handoff", result: "BLOCKED", reason: budgetCheck.reason });
    return { pitched: 0 };
  }

  const client = getLlmClient();
  let pitched = 0;

  for (const prospect of touchedProspects) {
    let pitchDraft = `Hi, following up on our note about ${campaign.niche.name} — happy to walk through how we can support your customs clearance and freight forwarding on your upcoming shipments. Would a short call work this week?`;

    if (client) {
      const response = await client.messages.create({
        model: DEFAULT_AGENT_MODEL,
        max_tokens: 400,
        system: getRolePack("SALES"),
        messages: [
          {
            role: "user",
            content: `Draft a short, specific sales follow-up pitch for "${prospect.companyName}" (niche: ${campaign.niche.name}), requesting a short meeting. Under 100 words.`,
          },
        ],
      });
      const tokensIn = response.usage.input_tokens;
      const tokensOut = response.usage.output_tokens;
      await recordSpendAndMaybeFire({ strategyId: strategy.id, model: DEFAULT_AGENT_MODEL, tokensIn, tokensOut });
      const textBlock = response.content.find((b) => b.type === "text");
      if (textBlock && textBlock.type === "text") pitchDraft = textBlock.text;
    }

    const crmLead = await crmService.createLead(orgId, campaign.createdById, {
      ownerId: campaign.createdById,
      lastName: prospect.companyName,
      company: prospect.companyName,
      email: prospect.contactEmail ?? undefined,
      website: prospect.website ?? undefined,
      source: `AI Lead Gen — ${campaign.name}`,
      status: "NEW",
      tags: ["biz-dev-agent-pod"],
    });

    await db.bizDevProspect.update({ where: { id: prospect.id }, data: { crmLeadId: crmLead.id } });

    await db.bizDevSalesThread.create({
      data: {
        orgId,
        campaignId,
        prospectId: prospect.id,
        pitchDraft,
        meetingRequestedAt: new Date(),
        assignedSalesUserId: campaign.createdById,
      },
    });

    await postAgentMessage({
      orgId,
      campaignId,
      fromRole: "SALES",
      kind: "DECISION",
      content: `Pitched ${prospect.companyName}, requested a meeting, created CRM lead ${crmLead.id}, assigned for human follow-up.`,
    });
    pitched++;
  }

  await logAction({ orgId, campaignId, agentRole: "SALES", action: "pitch_and_handoff", result: "SUCCESS", model: client ? DEFAULT_AGENT_MODEL : undefined });

  return { pitched };
}
