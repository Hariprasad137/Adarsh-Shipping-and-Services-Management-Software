import { getSession } from "@/lib/auth";
import { getPreviewClockStrip, getPreviewReportingData } from "@/modules/preview-erp/service";
import { PreviewPageHeader } from "../_components/preview-page-header";
import { PulseAvatar, PulsePanel, PulseProgressBar, PulseStatCard } from "@/components/cadra/primitives";
import { TrendingUp } from "lucide-react";

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

export default async function PreviewReportingPage() {
  const session = await getSession();
  const orgId = session!.user.orgId!;
  const [data, clock] = await Promise.all([getPreviewReportingData(orgId), getPreviewClockStrip(orgId)]);
  const peak = data.revenueSeries.reduce((best, m) => (m.total > best.total ? m : best), data.revenueSeries[0] ?? { label: "—", total: 0 });

  return (
    <div className="pulse-stagger space-y-6">
      <PreviewPageHeader
        crumbs={[{ label: "Adarsh Shipping", href: "/preview/dashboard" }, { label: "Reporting" }]}
        title="Overview"
        clock={clock}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <PulseStatCard variant="dark" label="Revenue, year to date" value={formatMoney(data.revenueYtd)} caption={`Best month: ${peak.label} · ${formatMoney(peak.total)}`} />
        <PulseStatCard variant="tint" label="Top customers tracked" value={data.topCustomers.length} caption="By invoiced revenue" />
      </div>

      <PulsePanel icon={<TrendingUp size={16} />} title="Revenue">
        <svg viewBox="0 0 600 180" className="w-full h-48" preserveAspectRatio="none">
          {(() => {
            const max = Math.max(...data.revenueSeries.map((m) => m.total), 1);
            const points = data.revenueSeries.map((m, i) => {
              const x = (i / (data.revenueSeries.length - 1)) * 580 + 10;
              const y = 160 - (m.total / max) * 150;
              return `${x},${y}`;
            });
            const linePath = `M${points.join(" L")}`;
            const areaPath = `${linePath} L590,170 L10,170 Z`;
            return (
              <>
                <defs>
                  <linearGradient id="repGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--pulse-accent)" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="var(--pulse-accent)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={areaPath} fill="url(#repGrad)" />
                <path d={linePath} fill="none" stroke="var(--pulse-accent)" strokeWidth="2.5" className="pulse-draw-line" style={{ ["--pulse-dash" as string]: 1600 }} />
              </>
            );
          })()}
        </svg>
        <div className="mt-2 flex justify-between text-xs text-(--pulse-ink-faint)">
          {data.revenueSeries.map((m) => (
            <span key={m.label}>{m.label}</span>
          ))}
        </div>
      </PulsePanel>

      <PulsePanel title="Revenue by customer" bodyClassName="p-0">
        {data.topCustomers.length === 0 ? (
          <p className="p-5 text-sm text-(--pulse-ink-faint)">No invoiced revenue yet.</p>
        ) : (
          <div>
            {data.topCustomers.map((c, i) => (
              <div key={c.id} className="pulse-row flex items-center gap-3 px-5 py-3.5 border-b border-(--pulse-border) last:border-b-0">
                <span className="w-5 text-xs font-bold text-(--pulse-ink-faint)">{i + 1}</span>
                <PulseAvatar name={c.name} size={30} />
                <div className="min-w-0 w-48 shrink-0">
                  <p className="text-sm font-semibold truncate">{c.name}</p>
                  <p className="text-xs text-(--pulse-ink-faint)">{c.orders} orders</p>
                </div>
                <PulseProgressBar percent={c.share} className="flex-1" />
                <span className="w-28 text-right font-mono text-sm font-semibold">{formatMoney(c.revenue)}</span>
              </div>
            ))}
          </div>
        )}
      </PulsePanel>
    </div>
  );
}
