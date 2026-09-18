"use client";

import {
  Check,
  Copy,
  Mail,
  Search,
  TimerOff,
  UserRound,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "@/modules/notifications/client";
import type { ReporteeSummary } from "./dashboard-types";

interface DashboardTeamProps {
  reportees: ReporteeSummary[];
}

type TeamFilter = "ALL" | ReporteeSummary["punchStatus"];

const filters: { value: TeamFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "CHECKED_IN", label: "Working" },
  { value: "ON_BREAK", label: "On break" },
  { value: "CHECKED_OUT", label: "Checked out" },
  { value: "YET_TO_CHECK_IN", label: "Not started" },
];

const statusCopy: Record<
  ReporteeSummary["punchStatus"],
  { label: string; badge: string; dot: string }
> = {
  CHECKED_IN: {
    label: "Working",
    badge: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
    dot: "bg-emerald-500 animate-pulse",
  },
  ON_BREAK: {
    label: "On break",
    badge: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
    dot: "bg-amber-500 animate-pulse",
  },
  CHECKED_OUT: {
    label: "Checked out",
    badge: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    dot: "bg-slate-400",
  },
  YET_TO_CHECK_IN: {
    label: "Not started",
    badge: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
    dot: "bg-amber-500 animate-pulse",
  },
};

const avatarTones = [
  "bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300",
  "bg-cyan-100 dark:bg-cyan-950/50 text-cyan-800 dark:text-cyan-300",
  "bg-indigo-100 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300",
  "bg-rose-100 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300",
  "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300",
];

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function KpiCard({
  stripe,
  iconBg,
  icon: Icon,
  label,
  value,
  caption,
}: {
  stripe: string;
  iconBg: string;
  icon: typeof Users;
  label: string;
  value: string;
  caption: string;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden p-5 flex flex-col justify-between hover:shadow-sm transition">
      <div className={`absolute top-0 left-0 right-0 h-1 ${stripe}`} />
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">{label}</span>
        <span className={`p-1.5 rounded-lg ${iconBg}`}>
          <Icon size={16} />
        </span>
      </div>
      <div className="mt-4 flex items-baseline space-x-2">
        <span className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight font-mono">{value}</span>
        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">{caption}</span>
      </div>
    </div>
  );
}

export function DashboardTeam({ reportees }: DashboardTeamProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TeamFilter>("ALL");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredReportees = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return reportees.filter((reportee) => {
      const matchesFilter = filter === "ALL" || reportee.punchStatus === filter;
      const matchesQuery = normalizedQuery.length === 0
        || [reportee.name, reportee.email, reportee.designation, reportee.employeeNo]
          .some((value) => value.toLowerCase().includes(normalizedQuery));
      return matchesFilter && matchesQuery;
    });
  }, [filter, query, reportees]);

  const workingCount = reportees.filter((item) => item.punchStatus === "CHECKED_IN").length;
  const breakCount = reportees.filter((item) => item.punchStatus === "ON_BREAK").length;
  const hasReportees = reportees.length > 0;

  async function copyEmail(reportee: ReporteeSummary) {
    try {
      await navigator.clipboard.writeText(reportee.email);
      setCopiedId(reportee.id);
      window.setTimeout(() => setCopiedId(null), 1200);
    } catch {
      toast.error("Email address could not be copied.");
    }
  }

  return (
    <section className="space-y-6">
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <KpiCard
          stripe="bg-blue-500"
          iconBg="bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
          icon={Users}
          label="Direct Reportees"
          value={String(reportees.length).padStart(2, "0")}
          caption="team members"
        />
        <KpiCard
          stripe="bg-purple-500"
          iconBg="bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400"
          icon={Check}
          label="Working Now"
          value={String(workingCount).padStart(2, "0")}
          caption="checked in"
        />
        <KpiCard
          stripe="bg-emerald-500"
          iconBg="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
          icon={TimerOff}
          label="On Break / Idle"
          value={String(breakCount).padStart(2, "0")}
          caption="on break"
        />
      </section>

      {!hasReportees ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
            <Users size={22} />
          </div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">No direct reportees assigned</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
            This workspace activates when employees are mapped to you as their reporting manager.
          </p>
        </div>
      ) : (
        <>
          <section className="bg-white dark:bg-slate-900 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full lg:w-auto pb-1 lg:pb-0" role="group" aria-label="Filter reportees by attendance">
              {filters.map((item) => {
                const isActive = filter === item.value;
                const count = item.value === "ALL"
                  ? reportees.length
                  : reportees.filter((reportee) => reportee.punchStatus === item.value).length;
                return (
                  // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
                  <button
                    type="button"
                    key={item.value}
                    onClick={() => setFilter(item.value)}
                    aria-pressed={isActive}
                    className={`px-3 py-1.5 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition shrink-0 ${
                      isActive
                        ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 shadow-xs"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span>{item.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                        isActive ? "bg-white/20" : "bg-slate-100 dark:bg-slate-800"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <label className="relative flex-1 lg:w-72 w-full">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <span className="sr-only">Search reportees</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search team by name, email, or role…"
                className="w-full text-xs pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-(--frappe-primary) focus:border-(--frappe-primary) transition-colors"
              />
            </label>
          </section>

          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/75 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="py-3.5 pl-6 pr-4 font-bold" scope="col">Employee</th>
                    <th className="py-3.5 px-4 font-bold" scope="col">Designation</th>
                    <th className="py-3.5 px-4 font-bold" scope="col">Location</th>
                    <th className="py-3.5 px-4 font-bold" scope="col">Current Shift</th>
                    <th className="py-3.5 px-4 font-bold" scope="col">Status</th>
                    <th className="py-3.5 pl-4 pr-6 font-bold text-right" scope="col">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs text-slate-700 dark:text-slate-300 font-medium">
                  {filteredReportees.map((reportee, index) => {
                    const status = statusCopy[reportee.punchStatus];
                    const tone = avatarTones[index % avatarTones.length];
                    return (
                      <tr key={reportee.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors group">
                        <td className="py-4 pl-6 pr-4">
                          <div className="flex items-center gap-3">
                            <div className="relative">
                              <div className={`w-10 h-10 rounded-full font-bold flex items-center justify-center text-xs ring-2 ring-white dark:ring-slate-900 shadow-xs ${tone}`}>
                                {initials(reportee.name)}
                              </div>
                              <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 border-2 border-white dark:border-slate-900 rounded-full ${status.dot}`} />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 dark:text-slate-100 group-hover:text-(--frappe-primary) transition-colors">
                                  {reportee.name}
                                </span>
                                <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded font-mono">
                                  {reportee.employeeNo ? `Emp #${reportee.employeeNo}` : "—"}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{reportee.email}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-bold text-slate-800 dark:text-slate-200">
                            {reportee.designation || "Designation not assigned"}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-slate-700 dark:text-slate-300">
                          {reportee.location || "Location not assigned"}
                        </td>
                        <td className="py-4 px-4">
                          {reportee.shift ? (
                            <>
                              <div className="font-semibold text-slate-800 dark:text-slate-200">{reportee.shift.name}</div>
                              <div className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                                {reportee.shift.startTime} – {reportee.shift.endTime}
                              </div>
                            </>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-slate-400 dark:text-slate-500">
                              <TimerOff size={13} />
                              Unassigned
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${status.badge}`}>
                            <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${status.dot}`} />
                            {status.label}
                          </span>
                        </td>
                        <td className="py-4 pl-4 pr-6 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <a
                              href={`mailto:${reportee.email}`}
                              className="p-1.5 text-slate-400 hover:text-(--frappe-primary) rounded-lg hover:bg-(--frappe-primary-soft) transition"
                              title="Email"
                              aria-label={`Email ${reportee.name}`}
                            >
                              <Mail size={15} />
                            </a>
                            {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
                            <button
                              type="button"
                              onClick={() => copyEmail(reportee)}
                              className="p-1.5 text-slate-400 hover:text-(--frappe-primary) rounded-lg hover:bg-(--frappe-primary-soft) transition"
                              aria-label={`Copy ${reportee.name}'s email`}
                              title="Copy email"
                            >
                              {copiedId === reportee.id ? <Check size={15} /> : <Copy size={15} />}
                            </button>
                            <Link
                              href={`/hrms/employees/${reportee.id}`}
                              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                              title="View profile"
                              aria-label={`View ${reportee.name}'s profile`}
                            >
                              <UserRound size={15} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {filteredReportees.length === 0 ? (
              <div className="flex flex-col items-center text-center py-12">
                <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-2">
                  <Search size={18} />
                </div>
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">No matching reportees</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Change the search or attendance filter to see more people.</p>
              </div>
            ) : null}

            <div className="px-6 py-3.5 bg-slate-50/70 dark:bg-slate-800/30 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 font-medium">
              <span>
                Showing <span className="font-bold text-slate-800 dark:text-slate-200">{filteredReportees.length}</span> of{" "}
                <span className="font-bold text-slate-800 dark:text-slate-200">{reportees.length}</span> direct reportees
              </span>
              <span className="inline-flex items-center text-slate-400 dark:text-slate-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5" />
                Attendance syncs after every punch action
              </span>
            </div>
          </section>
        </>
      )}
    </section>
  );
}
