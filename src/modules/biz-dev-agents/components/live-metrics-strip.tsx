"use client";

import { Compass, Target, Users, Mail, Zap, Wallet } from "lucide-react";
import { WorkspaceMetric } from "@/components/layout/workspace";
import { MonolithIcon } from "@/components/ui/monolith-icon";
import { useLiveSnapshot } from "@/components/data-display/use-live-snapshot";
import { getBizDevLiveMetricsAction } from "../actions";

export type BizDevOverviewSnapshot = {
  nichesDiscovered: number;
  activeCampaigns: number;
  prospectsToday: number;
  pitchesToday: number;
  tokensToday: number;
  totalUsdCost: number;
};

/**
 * Live-refreshing KPI strip — the reel's "pastel stat cards with trend
 * visuals" reference, built from the real WorkspaceMetric primitive +
 * MonolithIcon's "soft" surface (genuinely refetches via useLiveSnapshot,
 * not a client-side fake tween).
 */
export function LiveMetricsStrip({ initial }: { initial: BizDevOverviewSnapshot }) {
  const { data } = useLiveSnapshot(getBizDevLiveMetricsAction, initial, 25000);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <WorkspaceMetric
        icon={<MonolithIcon icon={Compass} tone="info" />}
        label="Niches discovered"
        value={data.nichesDiscovered}
      />
      <WorkspaceMetric
        icon={<MonolithIcon icon={Target} tone="violet" />}
        label="Active campaigns"
        value={data.activeCampaigns}
      />
      <WorkspaceMetric
        icon={<MonolithIcon icon={Users} tone="teal" />}
        label="Prospects today"
        value={data.prospectsToday}
      />
      <WorkspaceMetric
        icon={<MonolithIcon icon={Mail} tone="orange" />}
        label="Pitches today"
        value={data.pitchesToday}
      />
      <WorkspaceMetric
        icon={<MonolithIcon icon={Zap} tone="warning" />}
        label="Tokens spent today"
        value={data.tokensToday.toLocaleString("en-IN")}
      />
      <WorkspaceMetric
        icon={<MonolithIcon icon={Wallet} tone="success" />}
        label="AI spend (7d)"
        value={`$${data.totalUsdCost.toFixed(4)}`}
      />
    </div>
  );
}
