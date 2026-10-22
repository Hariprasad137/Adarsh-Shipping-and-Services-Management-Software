"use client";

import { Target } from "lucide-react";
import { LiveMetricTile } from "@/components/data-display/dashboard-live-charts";
import { getCrmLiveMetricsForTile, type CrmLiveMetrics } from "@/modules/crm/actions";

function inr(value: number): string {
  if (!Number.isFinite(value)) return "₹0";
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function CrmPipelineTile({ initial }: { initial: CrmLiveMetrics }) {
  return (
    <LiveMetricTile
      action={getCrmLiveMetricsForTile}
      initial={initial}
      href="/crm/deals"
      label="Pipeline value"
      value={(d) => inr(d.pipelineValue)}
      detail={(d) => `${d.openDeals} open deals`}
      trend={(d) => d.dealTrend}
      icon={Target}
      tone="accent"
      accentColor="#4f46e5"
    />
  );
}
