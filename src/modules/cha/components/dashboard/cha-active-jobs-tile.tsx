"use client";

import { BriefcaseBusiness } from "lucide-react";
import { LiveMetricTile } from "@/components/data-display/dashboard-live-charts";
import { getChaLiveMetricsAction, type ChaLiveMetrics } from "@/modules/cha/dashboard/live-actions";

async function refetch(): Promise<ChaLiveMetrics> {
  const res = await getChaLiveMetricsAction();
  if (!res.ok) throw new Error(res.error);
  return res.data as ChaLiveMetrics;
}

export function ChaActiveJobsTile({ initial }: { initial: ChaLiveMetrics }) {
  return (
    <LiveMetricTile
      action={refetch}
      initial={initial}
      href="/cha/jobs"
      label="Active Clearance Jobs"
      value={(d) => d.activeJobs}
      detail={() => "Jobs currently in operations"}
      trend={(d) => d.trend}
      icon={BriefcaseBusiness}
      tone="info"
      accentColor="#0ea5e9"
    />
  );
}
