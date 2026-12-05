import { getSession } from "@/lib/auth";
import { getPreviewClockStrip, getPreviewOperationsData } from "@/modules/preview-erp/service";
import { PreviewPageHeader } from "../_components/preview-page-header";
import { PulseAvatar, PulsePill, PulseStatCard } from "@/components/cadra/primitives";
import { GanttChartSquare } from "lucide-react";

const PRIORITY_TONE: Record<string, "neutral" | "warn" | "bad"> = {
  LOW: "neutral",
  MEDIUM: "neutral",
  HIGH: "warn",
  URGENT: "bad",
};

const STAGE_TONE: Record<string, string> = {
  DOCUMENT_COLLECTION: "border-t-slate-400",
  CHECKLIST_PREPARATION: "border-t-amber-500",
  CHECKLIST_APPROVAL: "border-t-sky-500",
  FILING: "border-t-(--pulse-accent)",
  FILED: "border-t-emerald-500",
};

export default async function PreviewOperationsPage() {
  const session = await getSession();
  const orgId = session!.user.orgId!;
  const [data, clock] = await Promise.all([getPreviewOperationsData(orgId), getPreviewClockStrip(orgId)]);

  return (
    <div className="pulse-stagger space-y-6">
      <PreviewPageHeader
        crumbs={[{ label: "Adarsh Shipping", href: "/preview/dashboard" }, { label: "Operations", href: "/preview/operations" }, { label: "Scheduling" }]}
        title="Scheduling"
        clock={clock}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <PulseStatCard variant="dark" label="Active jobs" value={data.totalActive} caption="Across every stage" />
        <PulseStatCard variant="tint" label="Filed (14 days)" value={data.completedLast14} caption="Closed out in the last two weeks" />
      </div>

      <section className="pulse-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <GanttChartSquare size={16} className="text-(--pulse-ink-soft)" />
          <h2 className="text-sm font-semibold">Job stages</h2>
        </div>
        <div className="flex gap-4 overflow-x-auto pulse-scrollbar pb-2">
          {data.columns.map((col) => (
            <div key={col.key} className="w-72 shrink-0">
              <div className={`flex items-center justify-between border-t-2 pt-2 mb-3 ${STAGE_TONE[col.key]}`}>
                <span className="text-sm font-semibold">{col.label}</span>
                <span className="rounded-full bg-(--pulse-surface-soft) px-2 py-0.5 text-xs font-bold">{col.jobs.length}</span>
              </div>
              <div className="space-y-2.5">
                {col.jobs.length === 0 ? (
                  <p className="text-xs text-(--pulse-ink-faint) px-1">Nothing here.</p>
                ) : (
                  col.jobs.map((job) => (
                    <div key={job.id} className="pulse-kanban-card pulse-card p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{job.customerName}</p>
                          <p className="text-xs text-(--pulse-ink-faint)">{job.jobNumber} · {job.jobTypeName}</p>
                        </div>
                        <PulseAvatar name={job.ownerName} size={24} />
                      </div>
                      <div className="mt-2.5">
                        <PulsePill tone={PRIORITY_TONE[job.priority] ?? "neutral"}>{job.priority}</PulsePill>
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
