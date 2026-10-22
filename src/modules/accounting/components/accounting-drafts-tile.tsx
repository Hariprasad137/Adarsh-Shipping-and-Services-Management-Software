"use client";

import { FileStack } from "lucide-react";
import { LiveMetricTile } from "@/components/data-display/dashboard-live-charts";
import { getAccountingLiveMetricsAction, type AccountingLiveMetrics } from "@/modules/accounting/live-actions";

async function refetch(): Promise<AccountingLiveMetrics> {
  const res = await getAccountingLiveMetricsAction();
  if (!res.ok) throw new Error(res.error);
  return res.data as AccountingLiveMetrics;
}

export function AccountingDraftsTile({ initial }: { initial: AccountingLiveMetrics }) {
  return (
    <LiveMetricTile
      action={refetch}
      initial={initial}
      href="/accounting/sales-invoices"
      label="Drafts requiring action"
      value={(d) => d.drafts.toLocaleString("en-IN")}
      detail={() => "Legacy compatibility drafts awaiting canonical preparation"}
      trend={(d) => d.trend}
      icon={FileStack}
      tone="warning"
      accentColor="#f59e0b"
    />
  );
}
