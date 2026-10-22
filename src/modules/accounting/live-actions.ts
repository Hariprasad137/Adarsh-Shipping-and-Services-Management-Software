"use server";

import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getAccountingOperationalDashboard } from "./operational-queries";

type ActionResponse = { ok: true; data?: any } | { ok: false; error: string };

export type AccountingLiveMetrics = {
  drafts: number;
  pendingApprovals: number;
  postingAttention: number;
  unappliedPayments: number;
  trend: Array<{ label: string; value: number }>;
};

/** Live-polled headline numbers for the accounting dashboard hero strip. */
export async function getAccountingLiveMetricsAction(): Promise<ActionResponse> {
  try {
    const session = await auth();
    if (!session?.user) return { ok: false, error: "Unauthorized" };
    const orgId = session.user.orgId;
    if (!orgId) return { ok: false, error: "Missing organisation config" };

    const days = 7;
    const now = new Date();
    const since = new Date(now.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
    since.setHours(0, 0, 0, 0);

    const [dashboard, invoicesByDay] = await Promise.all([
      getAccountingOperationalDashboard(orgId),
      db.salesInvoice.findMany({
        where: { orgId, createdAt: { gte: since } },
        select: { createdAt: true },
      }),
    ]);

    const dayBuckets = new Map<string, number>();
    for (let i = 0; i < days; i++) {
      const d = new Date(since.getTime() + i * 24 * 60 * 60 * 1000);
      dayBuckets.set(d.toDateString(), 0);
    }
    for (const inv of invoicesByDay) {
      const key = inv.createdAt.toDateString();
      if (dayBuckets.has(key)) dayBuckets.set(key, (dayBuckets.get(key) ?? 0) + 1);
    }
    const trend = [...dayBuckets.entries()].map(([key, value]) => ({
      label: new Date(key).toLocaleDateString("en-IN", { weekday: "short" }),
      value,
    }));

    const data: AccountingLiveMetrics = {
      drafts: dashboard.metrics.drafts,
      pendingApprovals: dashboard.metrics.pendingApprovals,
      postingAttention: dashboard.metrics.postingAttention,
      unappliedPayments: dashboard.metrics.unappliedPayments,
      trend,
    };
    return { ok: true, data };
  } catch (err: any) {
    return { ok: false, error: err.message || "Failed to load live metrics" };
  }
}
