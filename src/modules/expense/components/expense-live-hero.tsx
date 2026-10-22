"use client";

import { Clock3 } from "lucide-react";
import { LiveMetricTile } from "@/components/data-display/dashboard-live-charts";
import { getExpenseLiveMetricsAction } from "@/modules/expense/live-actions";
import type { ExpenseDashboardMetrics } from "@/modules/expense/server/expense-dashboard";

function inr(value: number): string {
  if (!Number.isFinite(value)) return "₹0";
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

async function refetch(): Promise<ExpenseDashboardMetrics> {
  const res = await getExpenseLiveMetricsAction();
  if (!res.ok) throw new Error(res.error);
  return res.data as ExpenseDashboardMetrics;
}

/** Single live tile — deliberately not a full panel, to avoid duplicating the
 * status breakdown already shown by the expenses queue filters below. */
export function ExpenseLiveHero({ initial }: { initial: ExpenseDashboardMetrics }) {
  return (
    <div className="max-w-xs">
      <LiveMetricTile
        action={refetch}
        initial={initial}
        label="Pending requests"
        value={(d) => d.pendingCount}
        detail={(d) => `${d.urgentCount} urgent · ${inr(d.paidThisMonthTotal)} paid this month`}
        trend={(d) => d.trend}
        icon={Clock3}
        tone="warning"
        accentColor="#f43f5e"
      />
    </div>
  );
}
