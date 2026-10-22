"use client";

import { Gauge } from "lucide-react";
import { LiveMetricTile } from "@/components/data-display/dashboard-live-charts";
import { getAdminLiveMetricsAction, type AdminLiveMetrics } from "@/modules/admin/live-actions";

async function refetch(): Promise<AdminLiveMetrics> {
  const res = await getAdminLiveMetricsAction();
  if (!res.ok) throw new Error(res.error);
  return res.data as AdminLiveMetrics;
}

export function AdminKpiTile({ initial }: { initial: AdminLiveMetrics }) {
  return (
    <LiveMetricTile
      action={refetch}
      initial={initial}
      href="/ams/kpi"
      label="Org avg KPI"
      value={(d) => d.orgAvgKpi}
      detail={(d) => `${d.orgAboveTargetPct}% above target`}
      trend={(d) => d.trend}
      icon={Gauge}
      tone="success"
      accentColor="#334155"
    />
  );
}
