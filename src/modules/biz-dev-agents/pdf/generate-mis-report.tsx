import { renderToBuffer } from "@react-pdf/renderer";
import { db } from "@/lib/db";
import { MisReportDocument } from "./mis-report-document";

export async function generateDailyMisReport(orgId: string, reportDate: Date) {
  const org = await db.organisation.findUnique({ where: { id: orgId }, select: { name: true } });

  const startOfDay = new Date(reportDate);
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const [nichesDiscovered, activeCampaigns, prospectsToday, touchesToday, threadsToday, firedToday, actionsToday] =
    await Promise.all([
      db.bizDevNiche.count({ where: { orgId } }),
      db.bizDevCampaign.findMany({ where: { orgId, status: "ACTIVE" } }),
      db.bizDevProspect.count({ where: { orgId, createdAt: { gte: startOfDay, lt: endOfDay } } }),
      db.bizDevMarketingTouch.count({ where: { orgId, createdAt: { gte: startOfDay, lt: endOfDay } } }),
      db.bizDevSalesThread.count({ where: { orgId, createdAt: { gte: startOfDay, lt: endOfDay } } }),
      db.bizDevStrategyBudget.count({ where: { orgId, status: "EXHAUSTED_FIRED", firedAt: { gte: startOfDay, lt: endOfDay } } }),
      db.bizDevAgentActionLog.findMany({ where: { orgId, createdAt: { gte: startOfDay, lt: endOfDay } } }),
    ]);

  const totalTokens = actionsToday.reduce((sum, a) => sum + (a.tokensIn ?? 0) + (a.tokensOut ?? 0), 0);

  const budgetsToday = await db.bizDevStrategyBudget.findMany({
    where: { orgId, updatedAt: { gte: startOfDay, lt: endOfDay } },
  });
  const totalUsdCost = budgetsToday.reduce((sum, b) => sum + b.usdCostEstimate, 0);

  const perCampaign = await Promise.all(
    activeCampaigns.map(async (c) => {
      const [prospects, pitches, budgets] = await Promise.all([
        db.bizDevProspect.count({ where: { campaignId: c.id } }),
        db.bizDevSalesThread.count({ where: { campaignId: c.id } }),
        db.bizDevStrategyBudget.findMany({ where: { campaignId: c.id } }),
      ]);
      return { name: c.name, prospects, pitches, usdCost: budgets.reduce((s, b) => s + b.usdCostEstimate, 0) };
    }),
  );

  const buffer = await renderToBuffer(
    <MisReportDocument
      data={{
        org: org?.name ?? "Organisation",
        dateLabel: startOfDay.toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" }),
        generatedOn: new Date().toISOString(),
        nichesDiscovered,
        campaignsActive: activeCampaigns.length,
        prospectsFound: prospectsToday,
        outreachDrafted: touchesToday,
        pitchesSent: threadsToday,
        strategiesFired: firedToday,
        totalTokens,
        totalUsdCost,
        perCampaign,
      }}
    />,
  );

  return {
    buffer,
    fileName: `BizDev-MIS-${startOfDay.toISOString().slice(0, 10)}.pdf`,
    metrics: {
      nichesDiscovered,
      campaignsActive: activeCampaigns.length,
      prospectsFound: prospectsToday,
      outreachDrafted: touchesToday,
      pitchesSent: threadsToday,
      strategiesFired: firedToday,
      totalTokens,
      totalUsdCost,
    },
  };
}
