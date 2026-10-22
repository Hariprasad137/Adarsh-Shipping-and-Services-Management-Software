"use client";

import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  Clock3,
  Coffee,
  Loader2,
  LogOut,
  Play,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "@/modules/notifications/client";
import type { DashboardModuleSnapshot } from "@/modules/dashboard/types";
import type { UserProfile } from "@/modules/hrms/types";
import type { PunchAction } from "./dashboard-types";

interface AttendanceCommandProps {
  profile: UserProfile;
  moduleSnapshot: DashboardModuleSnapshot;
  loading: boolean;
  onPunchAction: (action: PunchAction) => Promise<void>;
}

type QueueTone = "amber" | "indigo" | "emerald";

const attendanceCopy: Record<
  UserProfile["attendanceStatus"],
  { label: string; detail: string; badgeClass: string; dotClass: string }
> = {
  YET_TO_CHECK_IN: {
    label: "Ready to begin",
    detail: "Start your workday and sync automated activity logs.",
    badgeClass: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
    dotClass: "bg-amber-500 animate-pulse",
  },
  CHECKED_IN: {
    label: "On the clock",
    detail: "Attendance is active and your live timer is running.",
    badgeClass: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
    dotClass: "bg-emerald-500 animate-pulse",
  },
  ON_BREAK: {
    label: "Break in progress",
    detail: "Your break is active. Resume when you are ready.",
    badgeClass: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800",
    dotClass: "bg-amber-500 animate-pulse",
  },
  CHECKED_OUT: {
    label: "Day complete",
    detail: "Your final time has been recorded for today.",
    badgeClass: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
    dotClass: "bg-emerald-500",
  },
};

function parseClock(value: string) {
  const [hours = 0, minutes = 0, seconds = 0] = value.split(":").map(Number);
  return hours * 3600 + minutes * 60 + seconds;
}

function formatClock(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, "0")).join(":");
}

function formatAttendanceDate() {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date());
}

function AttendanceTimer({
  status,
  startingValue,
}: {
  status: UserProfile["attendanceStatus"];
  startingValue: string;
}) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (status !== "CHECKED_IN") return;
    const intervalId = window.setInterval(() => setElapsedSeconds((current) => current + 1), 1000);
    return () => window.clearInterval(intervalId);
  }, [status, startingValue]);

  return (
    <span className="font-mono text-3xl font-extrabold tracking-wider text-primary">
      {formatClock(parseClock(startingValue) + elapsedSeconds)}
    </span>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function QueueTile({
  tone,
  label,
  value,
  detail,
}: {
  tone: QueueTone;
  label: string;
  value: string;
  detail: string;
}) {
  const toneClasses: Record<QueueTone, { bg: string; border: string; text: string; dot: string; value: string; detail: string }> = {
    amber: {
      bg: "bg-amber-50/40 dark:bg-amber-950/20",
      border: "border-amber-200/80 dark:border-amber-800/60 border-l-[3.5px] border-l-amber-500",
      text: "text-amber-900 dark:text-amber-300",
      dot: "bg-amber-400",
      value: "text-amber-950 dark:text-amber-200",
      detail: "text-amber-700/90 dark:text-amber-400/90",
    },
    indigo: {
      bg: "bg-indigo-50/30 dark:bg-indigo-950/20",
      border: "border-indigo-200/80 dark:border-indigo-800/60 border-l-[3.5px] border-l-indigo-600",
      text: "text-indigo-900 dark:text-indigo-300",
      dot: "bg-indigo-400",
      value: "text-indigo-950 dark:text-indigo-200",
      detail: "text-indigo-700/90 dark:text-indigo-400/90",
    },
    emerald: {
      bg: "bg-emerald-50/30 dark:bg-emerald-950/20",
      border: "border-emerald-200/80 dark:border-emerald-800/60 border-l-[3.5px] border-l-emerald-600",
      text: "text-emerald-900 dark:text-emerald-300",
      dot: "bg-emerald-400",
      value: "text-emerald-950 dark:text-emerald-200",
      detail: "text-emerald-700/90 dark:text-emerald-400/90",
    },
  };
  const t = toneClasses[tone];

  return (
    <div className={`rounded-xl p-4 border transition-all hover:shadow-xs ${t.bg} ${t.border}`}>
      <div className="flex items-center justify-between">
        <span className={`text-sm font-bold tracking-wider uppercase ${t.text}`}>{label}</span>
        <span className={`w-2 h-2 rounded-full ${t.dot}`} />
      </div>
      <div className={`mt-2 text-2xl font-bold font-mono ${t.value}`}>{value}</div>
      <div className={`mt-1 text-sm font-medium ${t.detail}`}>{detail}</div>
    </div>
  );
}

export function AttendanceCommand({
  profile,
  loading,
  onPunchAction,
}: AttendanceCommandProps) {
  const status = attendanceCopy[profile.attendanceStatus];
  const pending = profile.pendingCounts ?? { tasks: 0, leaves: 0, cases: 0 };

  async function handlePunch(action: PunchAction) {
    try {
      await onPunchAction(action);
      toast.success("Attendance updated successfully.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Attendance could not be updated.");
    }
  }

  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
      {/* Left: welcome + queue metrics */}
      <div className="xl:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 lg:p-7 shadow-xs relative overflow-hidden flex flex-col justify-between">
        {/* -z-10: absolute-positioned elements paint after normal-flow siblings
            regardless of DOM order, so without this the blur glow renders on
            top of the badge/text below and washes them out. */}
        <div className="absolute -z-10 -right-16 -top-16 w-56 h-56 rounded-full blur-2xl pointer-events-none bg-[var(--frappe-primary-soft)]" />
        <div>
          <div className="flex items-center justify-between pb-5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center space-x-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--frappe-primary)]" />
              <span className="text-sm font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                Operations Workspace
              </span>
            </div>
            <span
              className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border shadow-xs"
              style={{
                backgroundColor: "var(--frappe-primary-soft)",
                color: "var(--frappe-primary-strong)",
                borderColor: "var(--frappe-primary-soft-border)",
              }}
            >
              {status.label}
            </span>
          </div>

          <div className="mt-6 flex items-start space-x-5">
            <div className="relative">
              <div
                className="w-16 h-16 rounded-2xl border-2 flex items-center justify-center text-xl font-bold font-mono"
                style={{
                  background: "var(--frappe-primary-soft)",
                  borderColor: "var(--frappe-primary-soft-border)",
                  color: "var(--frappe-primary-strong)",
                }}
              >
                {initials(profile.name)}
              </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full" />
            </div>
            <div className="space-y-1">
              <span className="text-sm font-medium text-slate-400 dark:text-slate-500 block tracking-tight">Welcome back,</span>
              <h1 className="text-2xl lg:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                {profile.name}
              </h1>
              <p className="text-sm lg:text-sm text-slate-500 dark:text-slate-400 font-normal">
                {profile.designation || "Designation not assigned"}
                {profile.employeeNo ? ` · Employee ${profile.employeeNo}` : ""}
              </p>
            </div>
          </div>

          <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <QueueTile
              tone="amber"
              label="Priority Queue"
              value={String(pending.tasks).padStart(2, "0")}
              detail={pending.tasks > 0 ? "Tasks ready for review" : "No urgent tasks waiting"}
            />
            <QueueTile
              tone="indigo"
              label="Leave Desk"
              value={String(pending.leaves).padStart(2, "0")}
              detail={pending.leaves > 0 ? "Requests need a response" : "Approvals are under control"}
            />
            <QueueTile
              tone="emerald"
              label="Helpdesk Watch"
              value={String(pending.cases).padStart(2, "0")}
              detail={pending.cases > 0 ? "Support signals are open" : "Service desk is quiet"}
            />
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2.5 text-sm">
          <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700">
            <BriefcaseBusiness size={14} className="text-slate-500 dark:text-slate-400" />
            <span>{profile.department || "Department not assigned"}</span>
          </span>
          <span className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium border border-slate-200 dark:border-slate-700">
            <ShieldCheck size={14} className="text-slate-500 dark:text-slate-400" />
            <span>{profile.branch || "Branch not assigned"}</span>
          </span>
        </div>
      </div>

      {/* Right: live attendance */}
      <div className="xl:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 lg:p-7 shadow-xs relative flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold tracking-wider text-slate-500 dark:text-slate-400 uppercase">Live Attendance</span>
            <span className={`inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-sm font-semibold border ${status.badgeClass}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${status.dotClass}`} />
              <span>{profile.attendanceStatus.replaceAll("_", " ")}</span>
            </span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-2">{status.label}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{status.detail}</p>

          <div className="mt-5 p-5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800 text-center relative overflow-hidden">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-medium mb-3">
              <Clock3 size={14} style={{ color: "var(--frappe-primary)" }} />
              <span>{formatAttendanceDate()}</span>
            </div>
            <div className="text-sm font-semibold text-slate-400 dark:text-slate-500 tracking-wider uppercase mb-1">Time worked</div>
            <div className="flex items-center justify-center space-x-2 [text-shadow:0_2px_10px_rgba(99,102,241,0.18)]">
              {profile.attendanceStatus === "CHECKED_OUT" ? <Check size={20} style={{ color:"var(--frappe-primary)" }} /> : null}
              {profile.attendanceStatus === "CHECKED_IN" ? <Clock3 size={20} style={{ color:"var(--frappe-primary)" }} /> : null}
              {profile.attendanceStatus === "ON_BREAK" ? <Coffee size={20} style={{ color:"var(--frappe-primary)" }} /> : null}
              {profile.attendanceStatus === "YET_TO_CHECK_IN" ? <Play size={20} style={{ color:"var(--frappe-primary)" }} fill="currentColor" /> : null}
              <AttendanceTimer
                key={`${profile.attendanceStatus}-${profile.totalInTime}`}
                status={profile.attendanceStatus}
                startingValue={profile.totalInTime}
              />
            </div>
            <p className="text-sm text-slate-400 dark:text-slate-500 mt-1">
              {profile.attendanceStatus === "CHECKED_OUT" ? "Final recorded time" : "Live work duration tracker"}
            </p>
          </div>

          <div className="mt-5 flex flex-col gap-2.5">
            {profile.attendanceStatus === "YET_TO_CHECK_IN" ? (
              // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
              <button
                type="button"
                disabled={loading}
                onClick={() => handlePunch("CHECK_IN")}
                className="w-full py-3.5 px-4 text-(--frappe-primary-foreground) font-semibold text-sm rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 active:scale-[0.99] disabled:opacity-60 [background:var(--frappe-primary)] hover:[background:var(--frappe-primary-hover)]"
              >
                <span>{loading ? "Updating…" : "Check in"}</span>
                {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={16} />}
              </button>
            ) : null}

            {profile.attendanceStatus === "CHECKED_IN" ? (
              <div className="flex gap-2.5">
                {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handlePunch("START_BREAK")}
                  className="flex-1 py-3 px-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all flex items-center justify-center space-x-2 disabled:opacity-60"
                >
                  <Coffee size={16} />
                  <span>Start break</span>
                </button>
                {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handlePunch("CHECK_OUT")}
                  className="flex-1 py-3.5 px-4 bg-gradient-to-r from-rose-600 via-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-rose-600/25 transition-all flex items-center justify-center space-x-2 active:scale-[0.99] disabled:opacity-60"
                >
                  <span>Check out</span>
                  <LogOut size={16} />
                </button>
              </div>
            ) : null}

            {profile.attendanceStatus === "ON_BREAK" ? (
              // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
              <button
                type="button"
                disabled={loading}
                onClick={() => handlePunch("RESUME_WORK")}
                className="w-full py-3.5 px-4 text-(--frappe-primary-foreground) font-semibold text-sm rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 active:scale-[0.99] disabled:opacity-60 [background:var(--frappe-primary)] hover:[background:var(--frappe-primary-hover)]"
              >
                <span>{loading ? "Updating…" : "Resume work"}</span>
                {loading ? <Loader2 size={16} className="animate-spin" /> : <ArrowRight size={17} />}
              </button>
            ) : null}

            {profile.attendanceStatus === "CHECKED_OUT" ? (
              <div className="w-full py-3 px-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-sm font-semibold flex items-center justify-center gap-2">
                <Check size={17} />
                Attendance closed for today
              </div>
            ) : null}
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
          <div
            className="flex items-start space-x-2.5 p-3 rounded-xl border"
            style={{ backgroundColor: "var(--frappe-primary-soft)", borderColor:"var(--frappe-primary-soft-border)" }}
          >
            <ShieldCheck size={16} className="flex-shrink-0 mt-0.5" style={{ color: "var(--frappe-primary)" }} />
            <div>
              <span className="text-sm font-bold uppercase tracking-wider block" style={{ color: "var(--frappe-primary-strong)" }}>Today&apos;s guide</span>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mt-0.5">
                Keep attendance current, clear priority work early, and review your next company update.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
