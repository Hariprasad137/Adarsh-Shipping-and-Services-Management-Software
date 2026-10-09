import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { startOfMonth, startOfYear, differenceInCalendarDays } from "date-fns";
import {
  TrendingUp,
  UserCheck,
  DollarSign,
  Calendar,
  Target,
  Clock,
  PhoneCall,
  ChevronRight,
  CheckSquare,
  Percent,
  AlertTriangle,
  Ship,
  LayoutDashboard,
} from "lucide-react";
import { requirePermission } from "@/lib/rbac";
import { DemoDataButton } from "./demo-data-button";
import {
  DashboardInsightCard,
  DashboardInsightGrid,
  DashboardMiniBarChart,
  DashboardSegmentList,
} from "@/components/data-display/dashboard-insights";

const STAGE_LIST = ["PROSPECTING", "QUALIFICATION", "PROPOSAL", "NEGOTIATION", "WON", "LOST"];
const ENQUIRY_STAGES: { key: string; label: string }[] = [
  { key: "NEW", label: "New" },
  { key: "ASSIGNED", label: "Assigned" },
  { key: "PRICING_IN_PROGRESS", label: "Pricing" },
  { key: "RATES_RECEIVED", label: "Rates in" },
  { key: "QUOTED", label: "Quoted" },
  { key: "CUSTOMER_ACCEPTED", label: "Accepted" },
  { key: "JOB_CREATED", label: "Job created" },
  { key: "LOST", label: "Lost" },
];

function inr(value: number): string {
  if (!Number.isFinite(value)) return "₹0";
  if (Math.abs(value) >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <AlertTriangle size={22} className="text-rose-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

function ActionLink({
  href,
  primary,
  children,
}: {
  href: string;
  primary?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={
        primary
          ? "inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-xl bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white shadow-sm transition-colors"
          : "inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-sm transition-colors"
      }
    >
      {children}
    </Link>
  );
}

const metricToneClass: Record<string, string> = {
  neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  accent: "bg-(--frappe-primary-soft) text-(--frappe-primary)",
  info: "bg-sky-50 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400",
  danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
};

function MetricTile({
  href,
  label,
  value,
  detail,
  icon: Icon,
  tone = "neutral",
}: {
  href: string;
  label: string;
  value: React.ReactNode;
  detail: string;
  icon: React.ComponentType<{ "aria-hidden"?: boolean; size?: number }>;
  tone?: keyof typeof metricToneClass;
}) {
  return (
    <Link
      href={href}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 space-y-3 flex flex-col justify-between hover:border-(--frappe-primary-soft-border) transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
          {label}
        </span>
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${metricToneClass[tone]}`}>
          <Icon aria-hidden size={15} />
        </span>
      </div>
      <div>
        <p className="text-xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
      </div>
    </Link>
  );
}

const panelClass =
  "p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4";
const panelHeaderClass =
  "flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 pb-3";
const panelTitleClass =
  "font-semibold text-sm text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center";
const linkClass =
  "text-xs text-(--frappe-primary) hover:underline flex items-center gap-1 font-semibold";
const rowBorder = "border-b border-slate-200/90 dark:border-slate-800";
const rowDivider = "divide-y divide-slate-100 dark:divide-slate-800";

export default async function CrmDashboardPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context for the current user session." />;
  }

  try {
    await requirePermission(session.user.id, "crm.access");
  } catch {
    return <GuardState title="Access restricted" description="You do not have the required permissions to view the CRM module." />;
  }

  const now = new Date();
  const monthStart = startOfMonth(now);
  const yearStart = startOfYear(now);
  const staleBefore = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [
    totalLeads,
    newLeadsThisMonth,
    convertedLeadsThisMonth,
    deals,
    activities,
    invoices,
    recentLeads,
    enquiryGroups,
    openEnquiryCount,
    leadStatusGroups,
  ] = await Promise.all([
    db.crmLead.count({ where: { orgId, isConverted: false } }),
    db.crmLead.count({ where: { orgId, createdAt: { gte: monthStart } } }),
    db.crmLead.count({ where: { orgId, isConverted: true, convertedAt: { gte: monthStart } } }),
    db.crmDeal.findMany({
      where: { orgId },
      include: {
        account: { select: { name: true } },
        owner: { select: { name: true } },
      },
    }),
    db.crmActivity.findMany({
      where: { orgId, status: { not: "COMPLETED" } },
      orderBy: { dueAt: "asc" },
      take: 8,
    }),
    db.crmInvoice.findMany({
      where: { orgId },
      select: { type: true, status: true, approvalStatus: true, total: true, date: true },
    }),
    db.crmLead.findMany({
      where: { orgId, isConverted: false },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { owner: { select: { name: true } } },
    }),
    db.crmServiceEnquiry.groupBy({ by: ["status"], where: { orgId }, _count: { _all: true } }),
    db.crmServiceEnquiry.count({
      where: { orgId, status: { notIn: ["JOB_CREATED", "CUSTOMER_REJECTED", "LOST"] } },
    }),
    db.crmLead.groupBy({
      by: ["status"],
      where: { orgId, isConverted: false },
      _count: { _all: true },
    }),
  ]);

  // ─── Deal analytics ────────────────────────────────────────────────
  const openDeals = deals.filter((d) => d.stage !== "WON" && d.stage !== "LOST");
  const wonDeals = deals.filter((d) => d.stage === "WON");
  const lostDeals = deals.filter((d) => d.stage === "LOST");
  const wonThisYear = wonDeals.filter((d) => d.updatedAt >= yearStart);

  const pipelineValue = openDeals.reduce((s, d) => s + d.amount, 0);
  const forecastValue = openDeals.reduce((s, d) => s + d.amount * (d.probability / 100), 0);
  const decided = wonDeals.length + lostDeals.length;
  const winRate = decided > 0 ? Math.round((wonDeals.length / decided) * 100) : 0;

  const stageStats: Record<string, { count: number; value: number }> = {};
  for (const d of deals) {
    stageStats[d.stage] ??= { count: 0, value: 0 };
    stageStats[d.stage].count += 1;
    stageStats[d.stage].value += d.amount;
  }
  const maxStageCount = Math.max(...Object.values(stageStats).map((s) => s.count), 1);

  const topOpenDeals = [...openDeals].sort((a, b) => b.amount - a.amount).slice(0, 6);
  const agingDeals = openDeals
    .filter((d) => d.updatedAt < staleBefore)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  // ─── Owner leaderboard ─────────────────────────────────────────────
  const ownerAgg = new Map<string, { name: string; open: number; pipeline: number; won: number }>();
  for (const d of deals) {
    const key = d.ownerId;
    const row = ownerAgg.get(key) ?? { name: d.owner?.name ?? "Unassigned", open: 0, pipeline: 0, won: 0 };
    if (d.stage !== "WON" && d.stage !== "LOST") {
      row.open += 1;
      row.pipeline += d.amount;
    }
    if (d.stage === "WON" && d.updatedAt >= yearStart) row.won += d.amount;
    ownerAgg.set(key, row);
  }
  const leaderboard = [...ownerAgg.values()].sort((a, b) => b.pipeline - a.pipeline).slice(0, 5);

  // ─── Revenue / quotes ──────────────────────────────────────────────
  const revenueWonYtd = wonThisYear.reduce((s, d) => s + d.amount, 0);
  const quotes = invoices.filter((i) => i.type === "QUOTE");
  const quotesSent = quotes.filter((i) =>
    ["SENT", "CUSTOMER_VIEWED", "ACCEPTED", "INVOICED"].includes(i.approvalStatus),
  ).length;
  const quotesAccepted = quotes.filter((i) => ["ACCEPTED", "INVOICED"].includes(i.approvalStatus)).length;

  // ─── Activities ────────────────────────────────────────────────────
  const overdueCount = activities.filter((a) => a.dueAt && a.dueAt < now).length;
  const dueThisWeek = activities.filter((a) => a.dueAt && a.dueAt >= now && a.dueAt <= weekAhead).length;

  const enquiryCountByStatus: Record<string, number> = {};
  for (const g of enquiryGroups) enquiryCountByStatus[g.status] = g._count._all;
  const totalEnquiries = enquiryGroups.reduce((s, g) => s + g._count._all, 0);

  const leadStatusBars = [...leadStatusGroups]
    .sort((a, b) => b._count._all - a._count._all)
    .slice(0, 6)
    .map((g, i) => ({
      label: g.status.replaceAll("_", " "),
      value: g._count._all,
      tone: (["accent", "info", "success", "warning", "neutral", "danger"] as const)[i % 6],
    }));

  const activityTypeCount = { CALL: 0, TASK: 0, EVENT: 0 };
  for (const a of activities) {
    if (a.type in activityTypeCount) activityTypeCount[a.type as keyof typeof activityTypeCount] += 1;
  }

  const glance: { label: string; value: string; href: string }[] = [
    { label: "Leads created", value: String(newLeadsThisMonth), href: "/crm/leads" },
    { label: "Leads converted", value: String(convertedLeadsThisMonth), href: "/crm/leads" },
    { label: "Deals won (YTD)", value: String(wonThisYear.length), href: "/crm/deals" },
    { label: "Deals lost", value: String(lostDeals.length), href: "/crm/deals" },
    { label: "Quotes sent", value: String(quotesSent), href: "/crm/quotes" },
    { label: "Quotes accepted", value: String(quotesAccepted), href: "/crm/quotes" },
  ];

  return (
    <div className="space-y-4">
      {/* Page header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
            <LayoutDashboard aria-hidden size={22} />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
              Customer relationships
            </span>
            <h1 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">CRM</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Pipeline, enquiries, quotes, and account activity at a glance.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <DemoDataButton />
          <ActionLink href="/crm/leads/new" primary>
            <span>+ New Lead</span>
          </ActionLink>
          <ActionLink href="/crm/enquiries/new">
            <span>+ New Enquiry</span>
          </ActionLink>
          <ActionLink href="/crm/quotes/new">
            <span>+ New Quote</span>
          </ActionLink>
          <ActionLink href="/crm/deals">
            <span>Pipeline</span>
          </ActionLink>
        </div>
      </div>

      {/* ─── KPI ROW ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricTile
          href="/crm/leads"
          label="Open leads"
          value={totalLeads}
          detail={`+${newLeadsThisMonth} new · ${convertedLeadsThisMonth} converted this month`}
          icon={UserCheck}
          tone="accent"
        />
        <MetricTile
          href="/crm/enquiries"
          label="Open enquiries"
          value={openEnquiryCount}
          detail={`${totalEnquiries} logged all-time`}
          icon={Ship}
          tone="info"
        />
        <MetricTile
          href="/crm/deals"
          label="Pipeline value"
          value={inr(pipelineValue)}
          detail={`${openDeals.length} open deals`}
          icon={Target}
          tone="accent"
        />
        <MetricTile
          href="/crm/forecasts"
          label="Weighted forecast"
          value={inr(forecastValue)}
          detail="Probability-weighted open revenue"
          icon={TrendingUp}
          tone="info"
        />
        <MetricTile
          href="/crm/deals"
          label="Win rate"
          value={`${winRate}%`}
          detail={`${wonDeals.length} won · ${lostDeals.length} lost`}
          icon={Percent}
          tone="success"
        />
        <MetricTile
          href="/crm/deals"
          label="Revenue won (YTD)"
          value={inr(revenueWonYtd)}
          detail={`${wonThisYear.length} deals closed this year`}
          icon={DollarSign}
          tone="success"
        />
        <MetricTile
          href="/crm/quotes"
          label="Quotes accepted"
          value={quotesAccepted}
          detail={`${quotesSent} sent to customers`}
          icon={CheckSquare}
          tone="accent"
        />
        <MetricTile
          href="/crm/tasks"
          label="Overdue activities"
          value={overdueCount}
          detail={`${dueThisWeek} due within 7 days`}
          icon={Clock}
          tone={overdueCount > 0 ? "danger" : "warning"}
        />
      </div>

      {/* ─── Insight charts (real data) ────────────────────────────── */}
      <DashboardInsightGrid className="lg:grid-cols-2 xl:grid-cols-2">
        <DashboardInsightCard
          eyebrow="Lead funnel"
          title="Open leads by status"
          detail="Live breakdown of currently open (unconverted) leads by their pipeline status."
          chart={<DashboardMiniBarChart items={leadStatusBars} />}
        />
        <DashboardInsightCard
          eyebrow="Follow-up load"
          title="Pending activity mix"
          detail="Calls, tasks, and events currently pending across the CRM."
          chart={(
            <DashboardSegmentList
              items={[
                { label: "Calls", value: activityTypeCount.CALL, tone: "warning" },
                { label: "Tasks", value: activityTypeCount.TASK, tone: "accent" },
                { label: "Events", value: activityTypeCount.EVENT, tone: "info" },
              ]}
            />
          )}
        />
      </DashboardInsightGrid>

      {/* ─── ROW 2: pipeline + top deals | glance + activities ──────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          {/* Pipeline by stage */}
          <div className={panelClass}>
            <div className={panelHeaderClass}>
              <h3 className={panelTitleClass}>Sales Pipeline by Stage</h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">{deals.length} deals · {inr(deals.reduce((s, d) => s + d.amount, 0))} total</span>
            </div>
            <div className="space-y-3">
              {STAGE_LIST.map((stage) => {
                const s = stageStats[stage] || { count: 0, value: 0 };
                const pct = (s.count / maxStageCount) * 100;
                return (
                  <div key={stage} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-500 dark:text-slate-400 uppercase tracking-wide text-[11px]">
                        {stage.replace("_", " ")}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {s.count} {s.count === 1 ? "deal" : "deals"} · {inr(s.value)}
                      </span>
                    </div>
                    <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          stage === "WON"
                            ? "bg-emerald-500"
                            : stage === "LOST"
                            ? "bg-rose-500"
                            : "bg-(--frappe-primary)"
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top open deals */}
          <div className={panelClass}>
            <div className={panelHeaderClass}>
              <h3 className={panelTitleClass}>Top Open Deals</h3>
              <Link href="/crm/deals" className={linkClass}>
                <span>All deals</span>
                <ChevronRight className="size-3" />
              </Link>
            </div>
            {topOpenDeals.length === 0 ? (
              <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">No open deals in the pipeline</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={`text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 ${rowBorder}`}>
                      <th className="text-left font-semibold py-2">Deal</th>
                      <th className="text-left font-semibold py-2">Customer</th>
                      <th className="text-left font-semibold py-2">Stage</th>
                      <th className="text-right font-semibold py-2">Value</th>
                      <th className="text-right font-semibold py-2">Close</th>
                    </tr>
                  </thead>
                  <tbody className={rowDivider}>
                    {topOpenDeals.map((d) => (
                      <tr key={d.id}>
                        <td className="py-2.5 pr-3">
                          <Link
                            href={`/crm/deals/${d.id}`}
                            className="font-semibold text-slate-800 dark:text-slate-100 hover:text-(--frappe-primary)"
                          >
                            {d.name}
                          </Link>
                        </td>
                        <td className="py-2.5 pr-3 text-slate-500 dark:text-slate-400">{d.account?.name ?? "—"}</td>
                        <td className="py-2.5 pr-3">
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-(--frappe-primary-soft) text-(--frappe-primary-strong) rounded uppercase tracking-wider">
                            {d.stage.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-semibold text-slate-800 dark:text-slate-100">{inr(d.amount)}</td>
                        <td className="py-2.5 text-right text-slate-500 dark:text-slate-400 text-xs">
                          {d.expectedCloseDate ? new Date(d.expectedCloseDate).toLocaleDateString("en-IN") : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Aging deals */}
          <div className={panelClass}>
            <div className={panelHeaderClass}>
              <h3 className={panelTitleClass}>Stuck Deals · no update in 14+ days</h3>
              <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">{agingDeals.length} flagged</span>
            </div>
            {agingDeals.length === 0 ? (
              <div className="p-6 text-center text-slate-500 dark:text-slate-400 text-sm">Every open deal has recent activity — nice.</div>
            ) : (
              <div className={rowDivider}>
                {agingDeals.map((d) => (
                  <div key={d.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/crm/deals/${d.id}`}
                        className="font-semibold text-slate-800 dark:text-slate-100 hover:text-(--frappe-primary) text-sm block truncate"
                      >
                        {d.name}
                      </Link>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {d.account?.name ?? "No customer"} · {d.owner?.name ?? "Unassigned"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{inr(d.amount)}</span>
                      <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 rounded uppercase tracking-wider">
                        {differenceInCalendarDays(now, d.updatedAt)}d idle
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Month at a glance */}
          <div className={panelClass}>
            <div className={panelHeaderClass}>
              <h3 className={panelTitleClass}>This Month at a Glance</h3>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {glance.map((g) => (
                <Link
                  key={g.label}
                  href={g.href}
                  className="p-3 rounded-lg border border-slate-200/90 dark:border-slate-800 hover:border-(--frappe-primary-soft-border) transition-colors block"
                >
                  <span className="text-xl font-bold text-slate-800 dark:text-slate-100 block leading-none">{g.value}</span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-wider font-semibold mt-1.5 block">
                    {g.label}
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Service enquiry pipeline (freight) */}
          <div className={panelClass}>
            <div className={panelHeaderClass}>
              <h3 className={panelTitleClass}>
                <Ship className="inline size-3.5 mr-1.5 -mt-0.5" />
                Service Enquiries
              </h3>
              <Link href="/crm/enquiries" className={linkClass}>
                <span>{openEnquiryCount} live</span>
                <ChevronRight className="size-3" />
              </Link>
            </div>
            {totalEnquiries === 0 ? (
              <div className="p-6 text-center text-slate-500 dark:text-slate-400 text-sm">No service enquiries logged yet</div>
            ) : (
              <div className="space-y-2">
                {ENQUIRY_STAGES.map((st) => {
                  const c = enquiryCountByStatus[st.key] ?? 0;
                  const pct = totalEnquiries > 0 ? (c / totalEnquiries) * 100 : 0;
                  return (
                    <div key={st.key} className="flex items-center gap-3">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 w-24 shrink-0 uppercase tracking-wide">{st.label}</span>
                      <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-(--frappe-primary) rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 w-6 text-right">{c}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Activities & reminders */}
          <div className={panelClass}>
            <div className={panelHeaderClass}>
              <h3 className={panelTitleClass}>Signals &amp; Reminders</h3>
              <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">{activities.length} pending</span>
            </div>
            {activities.length === 0 ? (
              <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">No pending activities scheduled</div>
            ) : (
              <div className="space-y-3">
                {activities.map((a) => (
                  <div
                    key={a.id}
                    className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-lg flex gap-3 items-start"
                  >
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        a.type === "CALL"
                          ? "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
                          : "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                      }`}
                    >
                      {a.type === "TASK" ? (
                        <CheckSquare className="size-4" />
                      ) : a.type === "EVENT" ? (
                        <Calendar className="size-4" />
                      ) : (
                        <PhoneCall className="size-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-slate-800 dark:text-slate-100 text-xs block truncate leading-tight">{a.title}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-1 uppercase tracking-wider font-semibold">
                        Due {a.dueAt ? new Date(a.dueAt).toLocaleDateString("en-IN") : "—"} · {a.priority}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="pt-3 border-t border-slate-200/90 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="size-3.5 text-amber-500" />
                {overdueCount} overdue
              </span>
              <Link href="/crm/tasks" className={linkClass}>
                <span>Manage</span>
                <ChevronRight className="size-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* ─── ROW 3: leaderboard + recent leads ─────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className={panelClass}>
          <div className={panelHeaderClass}>
            <h3 className={panelTitleClass}>Sales Owner Leaderboard</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Open pipeline · won YTD</span>
          </div>
          {leaderboard.length === 0 ? (
            <div className="p-6 text-center text-slate-500 dark:text-slate-400 text-sm">No deals assigned yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className={`text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 ${rowBorder}`}>
                    <th className="text-left font-semibold py-2">Owner</th>
                    <th className="text-right font-semibold py-2">Open</th>
                    <th className="text-right font-semibold py-2">Pipeline</th>
                    <th className="text-right font-semibold py-2">Won YTD</th>
                  </tr>
                </thead>
                <tbody className={rowDivider}>
                  {leaderboard.map((o) => (
                    <tr key={o.name}>
                      <td className="py-2.5 font-semibold text-slate-800 dark:text-slate-100">{o.name}</td>
                      <td className="py-2.5 text-right text-slate-500 dark:text-slate-400">{o.open}</td>
                      <td className="py-2.5 text-right font-semibold text-slate-800 dark:text-slate-100">{inr(o.pipeline)}</td>
                      <td className="py-2.5 text-right text-emerald-600 dark:text-emerald-400">{inr(o.won)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={panelClass}>
          <div className={panelHeaderClass}>
            <h3 className={panelTitleClass}>Recently Acquired Leads</h3>
            <Link href="/crm/leads" className={linkClass}>
              <span>All leads</span>
              <ChevronRight className="size-3" />
            </Link>
          </div>
          {recentLeads.length === 0 ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">No new leads available</div>
          ) : (
            <div className={rowDivider}>
              {recentLeads.map((lead) => (
                <div key={lead.id} className="py-3 flex items-center justify-between">
                  <div className="min-w-0">
                    <Link
                      href={`/crm/leads/${lead.id}`}
                      className="font-bold text-slate-800 dark:text-slate-100 hover:text-(--frappe-primary) transition-colors block text-sm truncate"
                    >
                      {lead.firstName ? `${lead.firstName} ` : ""}
                      {lead.lastName}
                    </Link>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {lead.company} · Owner: {lead.owner.name}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded uppercase tracking-wider shrink-0">
                    {lead.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
