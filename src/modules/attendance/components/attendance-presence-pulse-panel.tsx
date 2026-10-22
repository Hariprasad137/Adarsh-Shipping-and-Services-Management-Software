"use client";

import { Activity } from "lucide-react";
import { useLiveSnapshot } from "@/components/data-display/use-live-snapshot";
import { LiveIndicator, LiveNumber, RadialProgressRing, TrendAreaChart } from "@/components/data-display/dashboard-live-charts";
import { AmbientGlobe } from "@/components/three/ambient-globe";
import { getAttendanceLiveMetricsAction, type AttendanceLiveMetrics } from "@/modules/attendance/live-actions";

async function refetch(): Promise<AttendanceLiveMetrics> {
  const res = await getAttendanceLiveMetricsAction();
  if (!res.ok) throw new Error(res.error);
  return res.data as AttendanceLiveMetrics;
}

/**
 * Single consolidated telemetry panel — headcount, on-time ring, and the
 * 14-day trend together, so "live presence" lives in one place instead of
 * being spread across separate tiles/cards. Adapted from a Stitch mockup
 * (maritime design system) into this app's own Stitch-Tailwind tokens.
 */
export function AttendancePresencePulsePanel({
  initial,
  activeEmployees,
}: {
  initial: AttendanceLiveMetrics;
  activeEmployees: number;
}) {
  const { data } = useLiveSnapshot(refetch, initial, 25000);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <div className="absolute right-3 top-3 h-20 w-20 opacity-40">
        <AmbientGlobe accentColor="#10b981" className="h-full w-full" />
      </div>
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <Activity size={18} className="text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Today&apos;s presence pulse</h3>
        </div>
        <LiveIndicator />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-3 flex flex-col justify-center lg:border-r border-slate-100 dark:border-slate-800 lg:pr-4">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active checked-in count
          </span>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
              <LiveNumber value={data.checkedInCount} />
            </span>
            <span className="text-sm text-slate-500 dark:text-slate-400">/ {activeEmployees} active</span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Avg check-in {data.averageCheckIn ?? "—"} today.
          </p>
        </div>
        <div className="lg:col-span-3 flex flex-col items-center justify-center lg:border-r border-slate-100 dark:border-slate-800">
          <RadialProgressRing percent={data.onTimePercent} tone="success" size={96} label={<LiveNumber value={data.onTimePercent} format={(v) => `${v}%`} />} />
          <div className="text-center mt-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100 block">On-time adherence</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Among today&apos;s check-ins</span>
          </div>
        </div>
        <div className="lg:col-span-6 flex flex-col">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              14-day on-time check-in trend
            </span>
          </div>
          <TrendAreaChart series={data.trend} tone="success" height={96} />
        </div>
      </div>
    </div>
  );
}
