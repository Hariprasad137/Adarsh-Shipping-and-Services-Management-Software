import { getSession } from "@/lib/auth";
import { getPreviewClockStrip, getPreviewStockData } from "@/modules/preview-erp/service";
import { PreviewPageHeader } from "../_components/preview-page-header";
import { PulsePanel, PulseProgressBar, PulseStatCard } from "@/components/cadra/primitives";
import { AlertTriangle, Boxes } from "lucide-react";

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
}

export default async function PreviewStockPage() {
  const session = await getSession();
  const orgId = session!.user.orgId!;
  const [data, clock] = await Promise.all([getPreviewStockData(orgId), getPreviewClockStrip(orgId)]);

  return (
    <div className="pulse-stagger space-y-6">
      <PreviewPageHeader
        crumbs={[{ label: "Adarsh Shipping", href: "/preview/dashboard" }, { label: "Stock" }]}
        title="Stock"
        clock={clock}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <PulseStatCard variant="dark" label="Stock value" value={formatMoney(data.totalValue)} caption={`${data.tracked.length} tracked items`} />
        <PulseStatCard variant="tint" label="Units on hand" value={data.totalUnits} caption="Across tracked items" />
        <PulseStatCard label="At or below reorder" value={data.lowStock.length} caption="Needs restocking" />
        <PulseStatCard label="Catalog size" value={data.items.length} caption="Active items in the master" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <PulsePanel icon={<Boxes size={16} />} title="Where the value sits">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-(--pulse-surface-soft)">
            {data.byType.map((t, i) => (
              <span
                key={t.type}
                className="h-full"
                style={{
                  width: `${(t.value / Math.max(data.totalValue, 1)) * 100}%`,
                  background: ["var(--pulse-accent)", "#e5a33b", "#1f8a52", "#c0432f", "#6b6456"][i % 5],
                }}
              />
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs">
            {data.byType.map((t, i) => (
              <span key={t.type} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: ["var(--pulse-accent)", "#e5a33b", "#1f8a52", "#c0432f", "#6b6456"][i % 5] }} />
                {t.type} · {formatMoney(t.value)}
              </span>
            ))}
          </div>
        </PulsePanel>

        <PulsePanel icon={<AlertTriangle size={16} />} title="Below reorder point" bodyClassName="p-0">
          {data.lowStock.length === 0 ? (
            <p className="p-5 text-sm text-(--pulse-ink-faint)">Everything is above its reorder point.</p>
          ) : (
            <div>
              {data.lowStock.slice(0, 8).map((item) => (
                <div key={item.id} className="pulse-row flex items-center gap-3 px-5 py-3 border-b border-(--pulse-border) last:border-b-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{item.name}</p>
                    <p className="text-xs text-(--pulse-ink-faint)">{item.sku} · reorder at {item.reorderPoint}</p>
                  </div>
                  <span className="text-sm font-bold">{item.onHand}</span>
                </div>
              ))}
            </div>
          )}
        </PulsePanel>
      </div>

      <PulsePanel icon={<Boxes size={16} />} title="Catalog" bodyClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-(--pulse-border) text-xs uppercase tracking-wide text-(--pulse-ink-faint)">
                <th className="px-5 py-3 font-semibold">Item</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Level</th>
                <th className="px-4 py-3 font-semibold text-right">Rate</th>
              </tr>
            </thead>
            <tbody>
              {data.items.slice(0, 20).map((item) => (
                <tr key={item.id} className="pulse-row border-b border-(--pulse-border) last:border-b-0">
                  <td className="px-5 py-3">
                    <p className="font-semibold">{item.name}</p>
                    <p className="text-xs text-(--pulse-ink-faint)">{item.sku}</p>
                  </td>
                  <td className="px-4 py-3 text-(--pulse-ink-soft)">{item.type}</td>
                  <td className="px-4 py-3 w-48">
                    {item.inventoryTracking ? (
                      <div className="flex items-center gap-2">
                        <PulseProgressBar
                          percent={item.reorderPoint > 0 ? (item.onHand / (item.reorderPoint * 2)) * 100 : 100}
                          tone={item.onHand <= item.reorderPoint ? "bad" : "good"}
                          className="w-24"
                        />
                        <span className="text-xs">{item.onHand}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-(--pulse-ink-faint)">Not tracked</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">{formatMoney(item.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </PulsePanel>
    </div>
  );
}
