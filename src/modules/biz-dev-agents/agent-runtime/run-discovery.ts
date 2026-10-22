import { db } from "@/lib/db";
import { runNicheScout } from "./run-niche-scout";
import { runComplianceResearch } from "./run-compliance-research";
import { runNicheRating } from "./run-niche-rating";

/**
 * Orchestrates discovery-stage agents 1-3 for one manual "Run discovery now"
 * trigger: scout new niches, then research + rate every niche that doesn't
 * already have a rating yet. Phase 1 manual-trigger only — Phase 4 wires this
 * into the biz-dev-tick cron instead.
 */
export async function runDiscoveryOnce(orgId: string) {
  const scoutResult = await runNicheScout(orgId);

  const unratedNiches = await db.bizDevNiche.findMany({
    where: { orgId, ratings: { none: {} } },
  });

  let researched = 0;
  let rated = 0;
  for (const niche of unratedNiches) {
    const { createdReportId } = await runComplianceResearch(orgId, niche.id);
    if (!createdReportId) continue;
    researched++;
    const { createdRatingId } = await runNicheRating(orgId, niche.id, createdReportId);
    if (createdRatingId) rated++;
  }

  return { nichesScouted: scoutResult.created, researched, rated, blocked: scoutResult.blocked };
}
