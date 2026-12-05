import { getSession } from "@/lib/auth";
import { getPreviewClockStrip, getPreviewSalesData } from "@/modules/preview-erp/service";
import { PreviewPageHeader } from "../_components/preview-page-header";
import { PulseAvatar, PulsePill, PulseStatCard } from "@/components/cadra/primitives";
import { Layers } from "lucide-react";

const COLUMN_TONE: Record<string, string> = {
  lead: "border-t-slate-400",
  pricing: "border-t-amber-500",
  quote: "border-t-sky-500",
  won: "border-t-emerald-500",
  lost: "border-t-rose-400",
};

function formatRelative(value: string) {
  const diffMs = Date.now() - new Date(value).getTime();
  const days = Math.floor(diffMs / 86_400_000);
  if (days < 1) return "today";
  if (days === 1) return "yesterday";
  return `${days}d ago`;
}

export default async function PreviewSalesPage() {
  const session = await getSession();
  const orgId = session!.user.orgId!;
  const [data, clock] = await Promise.all([getPreviewSalesData(orgId), getPreviewClockStrip(orgId)]);

  return (
    <div className="pulse-stagger space-y-6">
      <PreviewPageHeader
        crumbs={[{ label: "Adarsh Shipping", href: "/preview/dashboard" }, { label: "Sales", href: "/preview/sales" }, { label: "Pipeline" }]}
        title="Pipeline"
        clock={clock}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <PulseStatCard variant="dark" label="Open enquiries" value={data.totals.open} caption="Across all active stages" />
        <PulseStatCard variant="tint" label="Won / job created" value={data.totals.won} caption="Converted into a job" />
        <PulseStatCard label="Lost / cancelled" value={data.totals.lost} caption="Did not convert" />
      </div>

      <section className="pulse-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <Layers size={16} className="text-(--pulse-ink-soft)" />
          <h2 className="text-sm font-semibold">Enquiry board</h2>
        </div>
        <div className="flex gap-4 overflow-x-auto pulse-scrollbar pb-2">
          {data.columns.map((col) => (
            <div key={col.key} className="w-72 shrink-0">
              <div className={`flex items-center justify-between border-t-2 pt-2 mb-3 ${COLUMN_TONE[col.key]}`}>
                <span className="text-sm font-semibold">{col.label}</span>
                <span className="rounded-full bg-(--pulse-surface-soft) px-2 py-0.5 text-xs font-bold">{col.count}</span>
              </div>
              <div className="space-y-2.5">
                {col.cards.length === 0 ? (
                  <p className="text-xs text-(--pulse-ink-faint) px-1">No enquiries here.</p>
                ) : (
                  col.cards.map((card) => (
                    <div key={card.id} className="pulse-kanban-card pulse-card p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{card.customerName}</p>
                          <p className="text-xs text-(--pulse-ink-faint)">{card.ref}</p>
                        </div>
                        {card.assignee ? <PulseAvatar name={card.assignee} size={24} /> : null}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between">
                        <PulsePill tone="neutral">{card.serviceType}</PulsePill>
                        <span className="text-xs text-(--pulse-ink-faint)">{formatRelative(card.updatedAt)}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
