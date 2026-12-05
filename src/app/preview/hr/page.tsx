import { getSession } from "@/lib/auth";
import { getPreviewClockStrip, getPreviewHrData } from "@/modules/preview-erp/service";
import { PreviewPageHeader } from "../_components/preview-page-header";
import { PulseAvatar, PulsePill, PulseStatCard } from "@/components/cadra/primitives";

const STATUS_TONE: Record<string, "neutral" | "good" | "warn"> = {
  CHECKED_IN: "good",
  CHECKED_OUT: "neutral",
  YET_TO_CHECK_IN: "warn",
};

const STATUS_LABEL: Record<string, string> = {
  CHECKED_IN: "Working",
  CHECKED_OUT: "Checked out",
  YET_TO_CHECK_IN: "Not started",
};

export default async function PreviewHrPage() {
  const session = await getSession();
  const orgId = session!.user.orgId!;
  const [data, clock] = await Promise.all([getPreviewHrData(orgId), getPreviewClockStrip(orgId)]);

  return (
    <div className="pulse-stagger space-y-6">
      <PreviewPageHeader
        crumbs={[{ label: "Adarsh Shipping", href: "/preview/dashboard" }, { label: "HR", href: "/preview/hr" }, { label: "Directory" }]}
        title="Directory"
        clock={clock}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <PulseStatCard variant="dark" label="People on the team" value={data.totalEmployees} />
        <PulseStatCard variant="tint" label="In the building today" value={data.inBuilding} caption={`${Math.round((data.inBuilding / Math.max(1, data.totalEmployees)) * 100)}%`} />
        <PulseStatCard label="On the floor now" value={clock.onTheFloor} caption={`${clock.late} running behind`} />
        <PulseStatCard label="On track" value={clock.onTrack} caption="Checked in, not yet out" />
      </div>

      <section className="pulse-card p-5">
        <h2 className="text-sm font-semibold mb-4">Everyone</h2>
        <div className="pulse-stagger grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {data.employees.map((e) => (
            <div key={e.id} className="pulse-card pulse-hover-lift p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PulseAvatar name={e.name} size={36} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{e.name}</p>
                    <p className="text-xs text-(--pulse-ink-faint) truncate">{e.designation}</p>
                  </div>
                </div>
                <PulsePill tone={STATUS_TONE[e.status]}>{STATUS_LABEL[e.status]}</PulsePill>
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs text-(--pulse-ink-faint)">
                <PulsePill tone="neutral">{e.department}</PulsePill>
                <span>{e.branch}</span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
