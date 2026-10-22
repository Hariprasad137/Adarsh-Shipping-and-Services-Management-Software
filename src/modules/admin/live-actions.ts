"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getOrgKpiDashboard } from "@/modules/kpi/service";

type ActionResponse = { ok: true; data?: any } | { ok: false; error: string };

export type AdminLiveMetrics = {
  activeUsers: number;
  roleCount: number;
  orgAvgKpi: number;
  orgAboveTargetPct: number;
  trend: Array<{ label: string; value: number }>;
};

/** Live-polled headline numbers for the Admin dashboard hero strip. */
export async function getAdminLiveMetricsAction(): Promise<ActionResponse> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Missing organisation config" };

    const now = new Date();
    const months: Array<{ year: number; month: number; label: string }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        label: d.toLocaleDateString("en-IN", { month: "short" }),
      });
    }

    const [activeUsers, roleCount, ...kpiDashboards] = await Promise.all([
      db.user.count({ where: { orgId, active: true } }),
      db.role.count({ where: { orgId } }),
      ...months.map((m) => getOrgKpiDashboard(orgId, m.year, m.month)),
    ]);

    const trend = months.map((m, i) => ({
      label: m.label,
      value: kpiDashboards[i]?.totals?.avgPoints ?? 0,
    }));
    const latest = kpiDashboards[kpiDashboards.length - 1];
    const latestTotals = latest?.totals ?? null;

    const data: AdminLiveMetrics = {
      activeUsers,
      roleCount,
      orgAvgKpi: latestTotals?.avgPoints ?? 0,
      orgAboveTargetPct: latestTotals?.aboveTargetPct ?? 0,
      trend,
    };
    return { ok: true, data };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to load live metrics" };
  }
}
