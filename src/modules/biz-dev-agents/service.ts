import { db } from "@/lib/db";

export async function listNiches(orgId: string) {
  return db.bizDevNiche.findMany({
    where: { orgId },
    include: {
      complianceReports: { orderBy: { createdAt: "desc" }, take: 1 },
      ratings: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { discoveredAt: "desc" },
  });
}

export async function listCampaigns(orgId: string) {
  return db.bizDevCampaign.findMany({
    where: { orgId },
    include: { niche: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function createCampaignFromNiche(params: {
  orgId: string;
  nicheId: string;
  name: string;
  startMonth: Date;
  createdById: string;
}) {
  return db.bizDevCampaign.create({
    data: {
      orgId: params.orgId,
      nicheId: params.nicheId,
      name: params.name,
      startMonth: params.startMonth,
      createdById: params.createdById,
    },
  });
}

export async function getCampaignDetail(orgId: string, campaignId: string) {
  return db.bizDevCampaign.findFirst({
    where: { id: campaignId, orgId },
    include: {
      niche: { include: { complianceReports: true, ratings: true } },
      prospects: { orderBy: { createdAt: "desc" } },
      touches: { orderBy: { createdAt: "desc" } },
      threads: { orderBy: { createdAt: "desc" } },
      budgets: { orderBy: { createdAt: "desc" } },
    },
  });
}

export async function getDashboardOverview(orgId: string) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [nichesDiscovered, activeCampaigns, prospectsToday, pitchesToday, actionsToday] = await Promise.all([
    db.bizDevNiche.count({ where: { orgId } }),
    db.bizDevCampaign.count({ where: { orgId, status: "ACTIVE" } }),
    db.bizDevProspect.count({ where: { orgId, createdAt: { gte: startOfDay } } }),
    db.bizDevSalesThread.count({ where: { orgId, createdAt: { gte: startOfDay } } }),
    db.bizDevAgentActionLog.findMany({ where: { orgId, createdAt: { gte: startOfDay } } }),
  ]);

  const tokensToday = actionsToday.reduce((sum, a) => sum + (a.tokensIn ?? 0) + (a.tokensOut ?? 0), 0);

  const sevenDaysAgo = new Date(startOfDay);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const recentBudgets = await db.bizDevStrategyBudget.findMany({
    where: { orgId, updatedAt: { gte: sevenDaysAgo } },
    select: { usdCostEstimate: true, updatedAt: true },
  });

  const spendByDay = new Map<string, number>();
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setDate(d.getDate() + i);
    spendByDay.set(d.toISOString().slice(0, 10), 0);
  }
  for (const b of recentBudgets) {
    const key = b.updatedAt.toISOString().slice(0, 10);
    if (spendByDay.has(key)) spendByDay.set(key, (spendByDay.get(key) ?? 0) + b.usdCostEstimate);
  }
  const spendTrend = [...spendByDay.entries()].map(([date, value]) => ({
    label: new Date(date).toLocaleDateString("en-IN", { weekday: "short" }),
    value,
  }));

  const totalUsdCost = recentBudgets.reduce((sum, b) => sum + b.usdCostEstimate, 0);

  return { nichesDiscovered, activeCampaigns, prospectsToday, pitchesToday, tokensToday, totalUsdCost, spendTrend };
}

export async function listAgentMessages(orgId: string, campaignId: string | null, afterId?: string) {
  return db.bizDevAgentMessage.findMany({
    where: {
      orgId,
      campaignId: campaignId ?? undefined,
      ...(afterId ? { id: { gt: afterId } } : {}),
    },
    orderBy: { createdAt: "asc" },
    take: 200,
  });
}
