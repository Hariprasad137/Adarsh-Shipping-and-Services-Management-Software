import { db } from "@/lib/db";

/**
 * The cron tick runs every 15 minutes, but each agent step should run at
 * most once a day per org/campaign — this is the dedupe gate, keyed off
 * BizDevAgentActionLog (any result counts: a BLOCKED attempt an hour ago
 * doesn't need retrying 15 minutes later within the same day).
 */
export async function hasRunToday(
  orgId: string,
  campaignId: string | null,
  agentRole: string,
): Promise<boolean> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const existing = await db.bizDevAgentActionLog.findFirst({
    where: { orgId, campaignId, agentRole, createdAt: { gte: startOfDay } },
  });
  return existing !== null;
}
