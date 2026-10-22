import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireCronSecret } from "@/lib/security";
import { runDiscoveryOnce } from "@/modules/biz-dev-agents/agent-runtime/run-discovery";
import { runProspectFinder } from "@/modules/biz-dev-agents/agent-runtime/run-prospect-finder";
import { runMarketing } from "@/modules/biz-dev-agents/agent-runtime/run-marketing";
import { runSales } from "@/modules/biz-dev-agents/agent-runtime/run-sales";
import { hasRunToday } from "@/modules/biz-dev-agents/agent-runtime/cron-gate";

// Same shared-tick pattern as /api/cron/justdial-import: one Hostinger cron
// hit every 15 minutes serves every org, but each agent step is gated to run
// at most once/day per org or campaign (see cron-gate.ts) — "no human
// intervention" autonomy, without hammering the same org's budget all day.
export async function GET(req: NextRequest) {
  const cronError = requireCronSecret(req);
  if (cronError) return cronError;

  const activeCampaigns = await db.bizDevCampaign.findMany({ where: { status: "ACTIVE" } });
  const orgIds = [...new Set(activeCampaigns.map((c) => c.orgId))];
  const results: Array<Record<string, unknown>> = [];

  for (const orgId of orgIds) {
    try {
      if (!(await hasRunToday(orgId, null, "NICHE_SCOUT"))) {
        await runDiscoveryOnce(orgId);
      }
    } catch (err) {
      results.push({ orgId, step: "discovery", status: "FAILED", error: (err as Error).message });
    }

    for (const campaign of activeCampaigns.filter((c) => c.orgId === orgId)) {
      try {
        if (!(await hasRunToday(orgId, campaign.id, "PROSPECT_FINDER"))) {
          await runProspectFinder(orgId, campaign.id);
        }
        if (!(await hasRunToday(orgId, campaign.id, "MARKETING"))) {
          await runMarketing(orgId, campaign.id);
        }
        if (!(await hasRunToday(orgId, campaign.id, "SALES"))) {
          await runSales(orgId, campaign.id);
        }
        results.push({ orgId, campaignId: campaign.id, status: "PROCESSED" });
      } catch (err) {
        results.push({ orgId, campaignId: campaign.id, status: "FAILED", error: (err as Error).message });
      }
    }
  }

  return NextResponse.json({ triggered: true, results });
}

// Hostinger cron jobs POST to trigger (hPanel cron command uses curl -X POST);
// alias so the same handler answers both verbs instead of 405ing every tick.
export const POST = GET;
