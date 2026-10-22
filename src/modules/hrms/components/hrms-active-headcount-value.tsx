"use client";

import { useLiveSnapshot } from "@/components/data-display/use-live-snapshot";
import { LiveNumber } from "@/components/data-display/dashboard-live-charts";
import { getHrmsLiveMetricsAction, type HrmsLiveMetrics } from "@/modules/hrms/live-actions";

async function refetch(): Promise<HrmsLiveMetrics> {
  const res = await getHrmsLiveMetricsAction();
  if (!res.ok) throw new Error(res.error);
  return res.data as HrmsLiveMetrics;
}

/** Swaps the static "Active workforce" KPI card value for a live-polled one, same card shell. */
export function HrmsActiveHeadcountValue({ initial }: { initial: HrmsLiveMetrics }) {
  const { data } = useLiveSnapshot(refetch, initial, 25000);
  return <LiveNumber value={data.activeHeadcount} />;
}
