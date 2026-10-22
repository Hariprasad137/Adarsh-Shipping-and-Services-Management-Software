"use client";

import { useLiveSnapshot } from "@/components/data-display/use-live-snapshot";
import { LiveNumber } from "@/components/data-display/dashboard-live-charts";
import { getFreightForwardingLiveMetricsAction } from "@/modules/freight-forwarding/live-actions";
import type { FreightForwardingDashboard } from "@/modules/freight-forwarding/service";

async function refetch(): Promise<FreightForwardingDashboard> {
  const res = await getFreightForwardingLiveMetricsAction();
  if (!res.ok) throw new Error(res.error);
  return res.data as FreightForwardingDashboard;
}

/** Swaps the static "Active shipments" value for a live-polled one, same FfMetric shell. */
export function FreightActiveShipmentsValue({ initial }: { initial: FreightForwardingDashboard }) {
  const { data } = useLiveSnapshot(refetch, initial, 25000);
  return <LiveNumber value={data.activeShipments} />;
}
