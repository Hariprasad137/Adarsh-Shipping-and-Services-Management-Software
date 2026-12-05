import Link from "next/link";
import {
  AlertTriangle,
  BarChart3,
  CircleDollarSign,
  ClipboardList,
  Landmark,
  PackageCheck,
  Radio,
  Tag,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPreviewDashboardData } from "@/modules/preview-erp/service";
import { PreviewPageHeader } from "../_components/preview-page-header";
import {
  PulseAvatar,
  PulseCountUp,
  PulseDayTimeline,
  PulsePanel,
  PulsePill,
  PulseProgressBar,
  PulseStatCard,
} from "@/components/cadra/primitives";

const TILE_ACCENTS = ["#2563a8", "#c9542b", "#2a7f4d", "#8f6243"];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const STAGE_LABEL: Record<string, string> = {
  DOCUMENT_COLLECTION: "Document collection",
  CHECKLIST_PREPARATION: "Checklist prep",
  CHECKLIST_APPROVAL: "Checklist approval",
  FILING: "Filing",
  FILED: "Filed",
};

const PRIORITY_TONE: Record<string, "neutral" | "warn" | "bad"> = {
  LOW: "neutral",
  MEDIUM: "neutral",
  HIGH: "warn",
  URGENT: "bad",
};

export default async function PreviewDashboardPage() {
  const session = await getSession();
  const orgId = session!.user.orgId!;
  const data = await getPreviewDashboardData(orgId, session!.user.name ?? "there");
  const firstName = data.userName.split(/\s+/)[0];
  const moneyMax = Math.max(data.cash.in, data.cash.out, 1);

  return (
    <div className="pulse-stagger space-y-6">
      <PreviewPageHeader
        crumbs={[{ label: "Adarsh Shipping", href: "/preview/dashboard" }, { label: "Dashboard" }]}
        title="Dashboard"
        clock={data.clock}
      />

      {/* Hero + cash */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.6fr_1fr] gap-5">
        <section className="pulse-card pulse-hover-lift p-7 flex flex-col justify-between">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-(--pulse-ink-faint)">
                {new Date(data.now).toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "long" })}
              </p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight">
                {getGreeting()}, {firstName}.
              </h2>
              <p className="mt-2 max-w-xl text-sm text-(--pulse-ink-soft)">
                <strong className="text-(--pulse-ink)">{data.floorJobs.length} jobs</strong> moving through operations,{" "}
                <strong className="text-(--pulse-ink)">{data.inTransit.length} shipments</strong> on the road.{" "}
                {data.pendingApprovals > 0 ? (
                  <Link href="/preview/accounting" className="font-semibold text-(--pulse-accent) hover:underline">
                    {data.pendingApprovals} approvals need a look.
                  </Link>
                ) : (
                  "Nothing waiting on approval right now."
                )}
              </p>
            </div>
            <div className="flex gap-2 shrink-0">
              <Link href="/preview/operations" className="pulse-press rounded-xl bg-(--pulse-ink) px-4 py-2.5 text-sm font-semibold text-(--pulse-canvas)">
                Open operations
              </Link>
              <Link href="/preview/sales" className="pulse-press rounded-xl bg-(--pulse-surface-soft) px-4 py-2.5 text-sm font-semibold">
                Pipeline
              </Link>
            </div>
          </div>
          <PulseDayTimeline events={data.timelineEvents} nowIso={data.now} />
        </section>

        <div className="pulse-card-dark pulse-hover-lift p-6 flex flex-col">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-medium opacity-70">
              <Landmark size={14} />
              Cash movement
            </span>
            <PulsePill tone={data.cash.net >= 0 ? "good" : "bad"} className="bg-white/10 text-inherit">
              {data.cash.net >= 0 ? "+" : ""}₹{Math.round(data.cash.net).toLocaleString("en-IN")} in 14 days
            </PulsePill>
          </div>
          <span className="mt-2 text-2xl font-bold tracking-tight">
            <PulseCountUp value={data.cash.in} prefix="₹" />
          </span>
          <div className="mt-5 flex-1 flex items-center gap-1">
            {data.cashDaily.map((day) => {
              const max = Math.max(...data.cashDaily.map((d) => Math.max(d.in, d.out)), 1);
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center justify-center h-16" title={`${day.date}: in ₹${day.in}, out ₹${day.out}`}>
                  <span className="w-full rounded-t-sm bg-(--pulse-good)" style={{ height: `${(day.in / max) * 32}px` }} />
                  <span className="w-full rounded-b-sm bg-(--pulse-coral)/70" style={{ height: `${(day.out / max) * 32}px` }} />
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-4 text-xs opacity-70">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-(--pulse-good)" />Money in</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-(--pulse-coral)" />Money out</span>
          </div>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <PulseStatCard
          variant="dark"
          icon={<CircleDollarSign />}
          accentColor={TILE_ACCENTS[0]}
          label="Revenue this month"
          value={<PulseCountUp value={data.kpis.revenueThisMonth} prefix="₹" />}
          spark={data.sparkline}
          caption="Invoiced to date, this calendar month"
        />
        <PulseStatCard
          icon={<PackageCheck />}
          accentColor={TILE_ACCENTS[1]}
          label="Jobs filed (14 days)"
          value={<PulseCountUp value={data.kpis.jobsFiled14d} />}
          spark={data.sparkline}
          caption="CHA jobs completed filing"
        />
        <PulseStatCard
          icon={<Tag />}
          accentColor={TILE_ACCENTS[2]}
          label="Open order book"
          value={<PulseCountUp value={data.kpis.openOrderBook} prefix="₹" />}
          spark={data.sparkline}
          caption={`${data.kpis.jobsOpen} invoices still outstanding`}
        />
        <PulseStatCard
          icon={<TrendingUp />}
          accentColor={TILE_ACCENTS[3]}
          label="On-time filing"
          value={<PulseCountUp value={data.kpis.onTimePercent} suffix="%" />}
          spark={data.sparkline}
          caption="Filed jobs closed on or before target"
        />
      </div>

      {/* Chart + funnel */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.7fr_1fr] gap-5">
        <PulsePanel icon={<BarChart3 size={16} />} title="Year at a glance">
          <svg viewBox="0 0 600 200" className="w-full h-52" preserveAspectRatio="none">
            {(() => {
              const max = Math.max(...data.revenueSeries.map((m) => m.total), ...data.costSeries, 1);
              const toPoints = (series: number[]) =>
                series.map((v, i) => {
                  const x = (i / (series.length - 1)) * 580 + 10;
                  const y = 170 - (v / max) * 150;
                  return `${x},${y}`;
                });
              const revenuePoints = toPoints(data.revenueSeries.map((m) => m.total));
              const costPoints = toPoints(data.costSeries);
              const revenuePath = `M${revenuePoints.join(" L")}`;
              const costPath = `M${costPoints.join(" L")}`;
              const areaPath = `${revenuePath} L590,170 L10,170 Z`;
              return (
                <>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--pulse-accent)" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="var(--pulse-accent)" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  {[0, 0.5, 1].map((f) => (
                    <g key={f}>
                      <line x1="10" x2="590" y1={20 + f * 150} y2={20 + f * 150} stroke="var(--pulse-border)" strokeDasharray="3 3" />
                      <text x="4" y={24 + f * 150} fontSize="9" fill="var(--pulse-ink-faint)" textAnchor="start">
                        ₹{Math.round((max * (1 - f)) / 1000)}k
                      </text>
                    </g>
                  ))}
                  <path d={areaPath} fill="url(#revGrad)" />
                  <path d={revenuePath} fill="none" stroke="var(--pulse-accent)" strokeWidth="2.5" className="pulse-draw-line" style={{ ["--pulse-dash" as string]: 1600 }} />
                  <path d={costPath} fill="none" stroke="var(--pulse-coral)" strokeWidth="2" strokeDasharray="5 4" className="pulse-draw-line" style={{ ["--pulse-dash" as string]: 1600 }} />
                </>
              );
            })()}
          </svg>
          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-4 text-xs text-(--pulse-ink-faint)">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-(--pulse-accent)" />Revenue</span>
              <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-(--pulse-coral)" />Costs</span>
            </div>
          </div>
          <div className="mt-1 flex justify-between text-xs text-(--pulse-ink-faint)">
            {data.revenueSeries.map((m) => (
              <span key={m.label}>{m.label}</span>
            ))}
          </div>
        </PulsePanel>

        <PulsePanel icon={<Tag size={16} />} title="Sales funnel" action={<Link href="/preview/sales" className="text-xs font-semibold text-(--pulse-accent)">Board →</Link>}>
          <ol className="space-y-4">
            {data.pipeline.map((stage) => (
              <li key={stage.label}>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold">{stage.label}</span>
                  <span className="font-mono text-(--pulse-ink-soft)">{stage.count}</span>
                </div>
                <PulseProgressBar percent={stage.percent} className="mt-1.5" />
              </li>
            ))}
          </ol>
        </PulsePanel>
      </div>

      {/* On the floor + pending */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <PulsePanel
          icon={<ClipboardList size={16} />}
          title="On the floor today"
          action={<Link href="/preview/operations" className="text-xs font-semibold text-(--pulse-accent)">Schedule →</Link>}
          bodyClassName="p-0"
        >
          {data.floorJobs.length === 0 ? (
            <p className="p-5 text-sm text-(--pulse-ink-faint)">No jobs mid-flow right now.</p>
          ) : (
            <div>
              {data.floorJobs.map((job) => (
                <div key={job.id} className="pulse-row flex items-center gap-3 px-5 py-3 border-b border-(--pulse-border) last:border-b-0">
                  <span className="w-1 self-stretch rounded-full bg-(--pulse-accent)" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{STAGE_LABEL[job.stage] ?? job.stage}</p>
                    <p className="text-xs text-(--pulse-ink-faint) truncate">{job.jobNumber} · {job.title}</p>
                  </div>
                  <PulseAvatar name={job.ownerName} size={28} />
                  <PulsePill tone={PRIORITY_TONE[job.priority] ?? "neutral"}>{job.priority}</PulsePill>
                </div>
              ))}
            </div>
          )}
        </PulsePanel>

        <PulsePanel icon={<AlertTriangle size={16} />} title="Needs attention" bodyClassName="p-0">
          <div className="p-5 flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold">{data.pendingApprovals}</p>
              <p className="text-xs text-(--pulse-ink-faint)">documents pending approval</p>
            </div>
            <Link href="/preview/accounting" className="pulse-press rounded-xl bg-(--pulse-surface-soft) px-3 py-2 text-xs font-semibold">
              Review
            </Link>
          </div>
        </PulsePanel>
      </div>

      {/* Road + team */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <PulsePanel icon={<Truck size={16} />} title="On the road" bodyClassName="p-0">
          {data.inTransit.length === 0 ? (
            <p className="p-5 text-sm text-(--pulse-ink-faint)">Nothing filing right now.</p>
          ) : (
            <div>
              {data.inTransit.map((job) => (
                <div key={job.id} className="pulse-row flex items-center gap-3 px-5 py-3 border-b border-(--pulse-border) last:border-b-0">
                  <PulseAvatar name={job.customerName} size={30} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold truncate">{job.customerName}</p>
                    <p className="text-xs text-(--pulse-ink-faint)">{job.jobNumber}</p>
                  </div>
                  <PulsePill tone="accent">Filing</PulsePill>
                </div>
              ))}
            </div>
          )}
        </PulsePanel>

        <PulsePanel icon={<Users size={16} />} title="Team today" action={<Radio size={12} className="text-(--pulse-good) pulse-live-dot" />}>
          <p className="text-2xl font-bold">
            <PulseCountUp value={data.clock.onTheFloor} /> <span className="text-sm font-medium text-(--pulse-ink-faint)">on the floor of {data.clock.totalActive}</span>
          </p>
          <PulseProgressBar percent={(data.clock.onTheFloor / Math.max(1, data.clock.totalActive)) * 100} className="mt-3" />
          <p className="mt-2 text-xs text-(--pulse-ink-faint)">{data.clock.late} running behind · {data.clock.onTrack} on track</p>
        </PulsePanel>
      </div>
    </div>
  );
}
