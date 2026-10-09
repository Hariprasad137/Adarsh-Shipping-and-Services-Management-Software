"use client";

import * as React from "react";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Award,
  BadgePercent,
  Boxes,
  Calculator,
  CalendarOff,
  Check,
  Clock,
  Coffee,
  FileText,
  Fingerprint,
  GraduationCap,
  HelpCircle,
  LayoutGrid,
  LogIn,
  MessagesSquare,
  PlaneTakeoff,
  Receipt,
  Ship,
  Sparkles,
  UserCheck,
  UserPlus,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import {
  DashboardInsightCard,
  DashboardInsightGrid,
  DashboardMiniBarChart,
  DashboardSegmentList,
} from "@/components/data-display/dashboard-insights";
import type {
  DashboardAttentionItem,
  DashboardCommandCenterSnapshot,
  DashboardModuleSnapshot,
} from "@/modules/dashboard/types";
import type { DashboardWidgetsData, UserProfile } from "@/modules/hrms/types";
import type { DashboardSessionUser } from "./dashboard-types";

const severityTone: Record<DashboardAttentionItem["severity"], "danger" | "warning" | "info"> = {
  critical: "danger",
  warning: "warning",
  info: "info",
};

interface DashboardOverviewProps {
  profile: UserProfile;
  sessionUser: DashboardSessionUser;
  data: DashboardWidgetsData;
  moduleSnapshot: DashboardModuleSnapshot;
  commandCenterSnapshot: DashboardCommandCenterSnapshot;
}

const numberFormat = new Intl.NumberFormat("en-IN");

const kpiIconByModule: Record<string, { icon: typeof Boxes; className: string }> = {
  "product-catalogue": { icon: Boxes, className: "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400" },
  hrms: { icon: UserCheck, className: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400" },
  attendance: { icon: Fingerprint, className: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400" },
  ams: { icon: Award, className: "bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-400" },
  payroll: { icon: Receipt, className: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400" },
  lms: { icon: GraduationCap, className: "bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400" },
  crm: { icon: UserCheck, className: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400" },
  "freight-forwarding": { icon: Ship, className: "bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400" },
  expense: { icon: Wallet, className: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400" },
  cha: { icon: FileText, className: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400" },
  accounting: { icon: Calculator, className: "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400" },
  recruit: { icon: UserPlus, className: "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400" },
  communication: { icon: MessagesSquare, className: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400" },
};

const moduleBadgeTone: Record<string, string> = {
  CHA: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
  AMS: "bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-400 border-violet-200 dark:border-violet-800",
  Accounting: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800",
  Payroll: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
  Attendance: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
  CRM: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800",
};

const severityDot: Record<DashboardAttentionItem["severity"], string> = {
  critical: "bg-rose-500",
  warning: "bg-amber-500",
  info: "bg-blue-500",
};

function formatDate(value: Date | string) {
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short" }).format(new Date(value));
}

function formatRelativeTime(value: string) {
  const diffMs = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  return `${days}d ago`;
}

function formatShiftTime(value: string) {
  const [hourStr, minuteStr = "00"] = value.split(":");
  const hour = Number(hourStr);
  if (Number.isNaN(hour)) return value;
  const period = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${String(hour12).padStart(2, "0")}:${minuteStr} ${period}`;
}

function ModuleBadge({ module }: { module: string }) {
  const tone = moduleBadgeTone[module] ?? "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  return (
    <span className={`inline-flex items-center justify-center px-1.5 py-0.5 text-sm font-bold rounded border shrink-0 tracking-wider uppercase ${tone}`}>
      {module}
    </span>
  );
}

function CardHeading({
  title,
  icon: Icon,
  action,
}: {
  title: string;
  icon?: typeof Clock;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-2">
        {Icon ? <Icon size={16} className="text-slate-500 dark:text-slate-400" /> : null}
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      </div>
      {action}
    </div>
  );
}

function DefRow({ term, description }: { term: React.ReactNode; description: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm p-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg">
      <span className="text-slate-500 dark:text-slate-400 min-w-0 truncate">{term}</span>
      <span className="font-semibold text-slate-800 dark:text-slate-200 text-right shrink-0">{description}</span>
    </div>
  );
}

export function DashboardOverview({
  profile,
  data,
  moduleSnapshot,
  commandCenterSnapshot,
}: DashboardOverviewProps) {
  const { attentionItems, pulseMetrics, attendanceSignals, recentActivity } = commandCenterSnapshot;

  const kpis = pulseMetrics.slice(0, 4);
  const upcomingDeadlines = data.recentTasks.slice(0, 5);
  const attentionBySeverity = (["critical", "warning", "info"] as const).map((severity) => ({
    label: severity === "critical" ? "Critical" : severity === "warning" ? "Warning" : "Info",
    value: attentionItems.filter((item) => item.severity === severity).length,
    tone: severityTone[severity],
  }));
  const directPortals = moduleSnapshot.modules
    .filter((module) => module.available)
    .flatMap((module) => module.actions)
    .slice(0, 4);
  const schedule = profile.shiftSchedule;

  return (
    <div className="space-y-6">
      {/* Operational feeds row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--frappe-primary)" }} />
              <span>Today&apos;s Shift Log</span>
            </h3>
          </div>
          {schedule ? (
            <div className="mt-4 space-y-3">
              <DefRow
                term="Standard Work Schedule"
                description={`${formatShiftTime(schedule.startTime)} - ${formatShiftTime(schedule.endTime)}`}
              />
              <DefRow term="Shift Type" description={schedule.shiftName} />
              <DefRow term="Grace Period Allowed" description={`${schedule.graceAfterEndMins} Mins`} />
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-400 dark:text-slate-500">No shift assigned yet.</p>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              <span>Pending Action Items</span>
            </h3>
            <span className="text-sm font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {attentionItems.length > 0 ? `${attentionItems.length} open` : "All updated"}
            </span>
          </div>
          {attentionItems.length > 0 ? (
            <div className="mt-4 space-y-3">
              {attentionItems.slice(0, 3).map((item) => (
                <Link key={item.id} href={item.href} className="flex items-start gap-2.5 text-sm group">
                  <span className={`w-2 h-2 mt-1 rounded-full shrink-0 ${severityDot[item.severity]}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-slate-800 dark:text-slate-200 text-sm font-medium leading-tight truncate transition-colors group-hover:text-(--frappe-primary)">
                      {item.title}
                    </p>
                    <span className="text-sm text-slate-400 dark:text-slate-500">{item.detail}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-center justify-center py-6 text-center">
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-2">
                <Check size={18} className="text-emerald-500" />
              </div>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">You&apos;re completely caught up!</p>
              <p className="text-sm text-slate-400 dark:text-slate-500 mt-0.5">No leave applications or audit queries awaiting approval.</p>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center space-x-2">
              <span className="w-2 h-2 rounded-full bg-purple-500" />
              <span>Direct Portals</span>
            </h3>
            <span className="text-sm text-slate-400 dark:text-slate-500">Shortcuts</span>
          </div>
          {directPortals.length > 0 ? (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {directPortals.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-(--frappe-primary-soft-border) hover:bg-(--frappe-primary-soft) transition-all block"
                >
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{action.label}</div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-400 dark:text-slate-500">No shortcuts available yet.</p>
          )}
        </div>
      </section>

      {/* KPI strip */}
      {kpis.length > 0 ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {kpis.map((metric) => {
            const iconMeta = kpiIconByModule[metric.id] ?? { icon: LayoutGrid, className: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400" };
            const Icon = iconMeta.icon;
            return (
              <div
                key={metric.id}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-xs hover:shadow-sm transition duration-200 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between">
                  <h3 className="text-sm font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">{metric.label}</h3>
                  <span className={`p-1.5 rounded-md ${iconMeta.className}`}>
                    <Icon size={16} />
                  </span>
                </div>
                <div className="mt-3">
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">{numberFormat.format(metric.value)}</span>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 line-clamp-1">{metric.detail}</p>
                </div>
              </div>
            );
          })}
        </section>
      ) : null}

      {/* Insight charts: real breakdowns from attention items and attendance signals */}
      {(attentionItems.length > 0 || attendanceSignals.length > 0) ? (
        <DashboardInsightGrid>
          {attentionItems.length > 0 ? (
            <DashboardInsightCard
              eyebrow="Action queue"
              title="Attention items by severity"
              detail="How outstanding action items break down across your organization."
              chart={<DashboardMiniBarChart items={attentionBySeverity} />}
            />
          ) : null}
          {attendanceSignals.length > 0 ? (
            <DashboardInsightCard
              eyebrow="Workforce pulse"
              title="Attendance signals"
              detail="Live counts of people across today's attendance states."
              chart={<DashboardSegmentList items={attendanceSignals.map((signal) => ({ label: signal.label, value: signal.value, tone: "accent" as const }))} />}
            />
          ) : null}
        </DashboardInsightGrid>
      ) : null}

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          {/* Action Needed table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Action Needed</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">Items requiring immediate verification, signature or routing</p>
              </div>
              {attentionItems.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-sm font-medium rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 border border-amber-200 dark:border-amber-800 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  {attentionItems.length} pending
                </span>
              ) : null}
            </div>
            {attentionItems.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-sm font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider bg-slate-50/75 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                      <th className="py-3 px-5 font-semibold">Action</th>
                      <th className="py-3 px-4 font-semibold">Details</th>
                      <th className="py-3 px-4 font-semibold">Module</th>
                      <th className="py-3 px-5 font-semibold text-right">Open</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm text-slate-700 dark:text-slate-300">
                    {attentionItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-slate-100 align-top whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full shrink-0 ${severityDot[item.severity]}`} />
                            <span>{item.title}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 align-middle">
                          <p className="line-clamp-2 max-w-md">{item.detail}</p>
                        </td>
                        <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-sm font-semibold tracking-wide bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 uppercase">
                            {item.source}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right align-middle whitespace-nowrap">
                          <Link
                            href={item.href}
                            className="inline-flex items-center gap-1 px-3 py-1 text-sm font-medium bg-(--frappe-primary-soft) hover:brightness-95 border border-(--frappe-primary-soft-border) rounded-md transition shadow-xs text-(--frappe-primary-strong)"
                          >
                            <span>Review</span>
                            <ArrowUpRight size={14} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-5 py-6 text-slate-500 dark:text-slate-400 text-sm">
                <Check size={18} className="text-emerald-500" />
                Nothing needs action right now.
              </div>
            )}
            {attentionItems.length > 0 ? (
              <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex justify-between items-center text-sm text-slate-500 dark:text-slate-400">
                <span>Showing {attentionItems.length} task{attentionItems.length === 1 ? "" : "s"} awaiting sign-off</span>
                <Link href="/notifications" className="text-(--frappe-primary) hover:text-(--frappe-primary-hover) font-medium inline-flex items-center gap-1">
                  <span>View all actions</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            ) : null}
          </div>

          {/* Financial Attention + Recent Activity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 shadow-xs flex flex-col justify-between">
              <div>
                <CardHeading title="Financial Attention" icon={BadgePercent} />
                <div className="py-8 text-center flex flex-col items-center">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                    <Check size={20} />
                  </div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">All balances are reconciled</p>
                  <p className="text-sm text-slate-400 dark:text-slate-500 mt-1 max-w-xs">No financial items require attention or pending invoicing disputes.</p>
                </div>
              </div>
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400 text-sm">Ledger status: Balanced</span>
                <Link href="/accounting" className="text-(--frappe-primary) hover:text-(--frappe-primary-hover) font-medium text-sm">
                  Finance module →
                </Link>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent Activity</h3>
                  <span className="text-sm text-slate-400 dark:text-slate-500">Live feed</span>
                </div>
                {recentActivity.length > 0 ? (
                  <div className="py-3 space-y-3">
                    {recentActivity.slice(0, 5).map((activity) => (
                      <div key={activity.id} className="flex items-start gap-2.5 text-sm">
                        <ModuleBadge module={activity.source} />
                        <div className="min-w-0 flex-1">
                          <p className="text-slate-800 dark:text-slate-200 text-sm font-medium leading-tight truncate">{activity.title}</p>
                          <span className="text-sm text-slate-400 dark:text-slate-500">{formatRelativeTime(activity.occurredAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-6 text-sm text-slate-400 dark:text-slate-500 text-center">No recent activity in this window.</p>
                )}
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-right">
                <Link href="/notifications" className="text-(--frappe-primary) hover:text-(--frappe-primary-hover) font-medium text-sm">
                  Audit log →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 shadow-xs">
            <CardHeading title="Upcoming Deadlines" icon={Clock} />
            {upcomingDeadlines.length > 0 ? (
              <div className="mt-4 space-y-3">
                {upcomingDeadlines.map((task) => (
                  <DefRow key={task.id} term={task.title} description={formatDate(task.dueDate)} />
                ))}
              </div>
            ) : (
              <div className="py-7 text-center">
                <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-2">
                  <CalendarOff size={16} />
                </div>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">No urgent deadlines in the action queue.</p>
                <p className="text-sm text-slate-400 dark:text-slate-500 mt-0.5">SLAs are currently on schedule for all active contracts.</p>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-5">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Activity size={16} className="text-slate-500 dark:text-slate-400" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Operational Attention</h3>
                </div>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">No operational blockers need action.</p>
            </div>

            {attendanceSignals.length > 0 ? (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mb-3">Attendance signals</h4>
                <div className="space-y-2.5">
                  {attendanceSignals.map((signal, index) => {
                    const rowIcon = [UserCheck, Coffee, PlaneTakeoff, Sparkles][index % 4];
                    const RowIcon = rowIcon;
                    return (
                      <div key={signal.label} className="flex items-center justify-between text-sm py-1 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60">
                        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                          <RowIcon size={14} className="text-slate-400 dark:text-slate-500" />
                          <span>{signal.label}</span>
                        </div>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{numberFormat.format(signal.value)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <Link
                href="/attendance"
                className="w-full flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-white hover:bg-slate-800 dark:hover:bg-slate-200 rounded-lg shadow-sm transition"
              >
                <LogIn size={14} />
                <span>Record Attendance Check-in</span>
              </Link>
            </div>
          </div>

          <div
            className="p-4 rounded-xl border flex items-start gap-3"
            style={{ borderColor: "var(--frappe-primary-soft-border)", background: "linear-gradient(to bottom right, var(--frappe-primary-soft), transparent)" }}
          >
            <div className="p-2 rounded-lg text-white shrink-0 shadow-xs" style={{ backgroundColor: "var(--frappe-primary)" }}>
              <HelpCircle size={16} />
            </div>
            <div className="text-sm">
              <h5 className="font-semibold text-slate-900 dark:text-slate-100">Need operational assistance?</h5>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5 text-sm">Contact internal support desk or open a ticket directly.</p>
              <Link href="/hrms/helpdesk" className="inline-block mt-2 font-medium text-(--frappe-primary) hover:text-(--frappe-primary-hover) text-sm">
                Open support chat →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
