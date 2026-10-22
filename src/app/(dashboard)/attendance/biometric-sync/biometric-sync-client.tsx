"use client";

import {
  PeopleControlButton as MnxAction,
  PeopleControlInput as MnxInput,
  PeopleControlTable as MnxTable,
} from "@/modules/people/components/people-controls";

/* eslint-disable react-hooks/set-state-in-effect */

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Wifi,
  WifiOff,
  CheckmarkFilled,
  Warning,
  Time,
  Renew,
  DataBase,
  CalendarHeatMap,
  Play,
  Information,
  List,
  Radio,
  Events,
  UserAvatarFilled,
  UserFollow,
  User,
  Login,
  Logout,
  Building,
  Flash,
} from "@carbon/icons-react";
import { toast } from "@/modules/notifications/client";

const Spinner = ({ className }: { className?: string }) => (
  <svg
    className={`${className} animate-spin`}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

// ─── Types ────────────────────────────────────────────────────────────────────

interface SyncStatus {
  configured: boolean;
  connected?: boolean;
  statusMessage?: string | null;
  lastSync: string | null;
  lastSyncMonth: string | null;
  logs: SyncLogEntry[];
}

interface SyncLogEntry {
  time: string;
  month: string;
  punchTable: string;
  totalPunches: number;
  uniqueEmployees: number;
  matchedInHrms: number;
  synced: number;
  updated: number;
  skipped: number;
  status: number;
  timeTakenMs: number;
  triggeredBy: string;
}

interface SyncResult {
  success?: boolean;
  error?: string;
  configured?: boolean;
  availableTables?: string[];
  punchTable?: string;
  month?: string;
  synced?: number;
  updated?: number;
  skipped?: number;
  errors?: string[];
  totalErrors?: number;
  totalPunches?: number;
  uniqueEmployees?: number;
  matchedInHrms?: number;
}

interface LiveEmployee {
  id: string;
  name: string;
  employeeNumber: number | null;
  department: string | null;
  checkIn: string | null;
  checkOut: string | null;
  workingHours: number | null;
  status: "IN" | "OUT" | "NOT_ARRIVED" | "IDLE";
  checkInPlace?: string | null;
  checkOutPlace?: string | null;
}

interface LiveData {
  date: string;
  employees: LiveEmployee[];
  lastLiveSync: string | null;
  presentCount: number;
  outCount: number;
  notArrivedCount: number;
  source: "essl" | "db-fallback";
  degraded?: boolean;
  message?: string;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

function fmtTime(isoString: string): string {
  return new Date(isoString).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function fmtTimeShort(isoString: string): string {
  return new Date(isoString).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatRelativeTime(isoString: string): string {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin} min${diffMin > 1 ? "s" : ""} ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr${diffHr > 1 ? "s" : ""} ago`;
  return `${Math.floor(diffHr / 24)} day${Math.floor(diffHr / 24) > 1 ? "s" : ""} ago`;
}

function fmtHours(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return `${h}:${String(m).padStart(2, "0")} hrs`;
}

function getPeriodLabel(log: SyncLogEntry): string {
  if (!log.month.startsWith("TODAY")) {
    return log.month;
  }

  const logDate = new Date(log.time);
  const logDateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(logDate);

  const todayStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  if (logDateStr === todayStr) {
    return "TODAY";
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(logDate);
}

// ─── Status badge classes ─────────────────────────────────────────────────────

const STATUS_BADGE: Record<
  "IN" | "OUT" | "NOT_ARRIVED" | "IDLE",
  { bg: string; text: string; label: string }
> = {
  IN: {
    bg: "bg-emerald-500/10 border border-emerald-600/25 dark:border-emerald-400/25",
    text: "text-emerald-600 dark:text-emerald-400",
    label: "INSIDE",
  },
  OUT: {
    bg: "bg-amber-500/10 border border-amber-600/25 dark:border-amber-400/25",
    text: "text-amber-600 dark:text-amber-400",
    label: "OUT",
  },
  NOT_ARRIVED: {
    bg: "bg-slate-50 dark:bg-slate-900 border border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/40 border-slate-200/80 dark:border-slate-800/80",
    text: "text-slate-500 dark:text-slate-400",
    label: "NOT IN",
  },
  IDLE: {
    bg: "bg-amber-500/10 border border-amber-600/25 dark:border-amber-400/25",
    text: "text-amber-600 dark:text-amber-400",
    label: "IDLE",
  },
};

// ─── Stat card ────────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  icon,
  color,
  glowColor,
}: {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
  glowColor: string;
}) {
  return (
    <div className="relative flex flex-col gap-2.5 overflow-hidden rounded-2xl border border-slate-200/55 dark:border-slate-800/55 bg-white dark:bg-slate-900 p-5 shadow-sm border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/40 dark:backdrop-blur-md group">
      {/* Background glow decoration */}
      <div
        className={`absolute -right-4 -top-4 w-12 h-12 rounded-full blur-2xl opacity-10 transition-opacity duration-300 group-hover:opacity-20 ${glowColor}`}
      />

      <div className="flex items-center justify-between select-none">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500/60 dark:text-slate-400/60">
          {label}
        </span>
        <div className="rounded-xl border border-slate-200/55 dark:border-slate-800/55 bg-slate-50 dark:bg-slate-900 p-1.5 transition-colors duration-300 group-hover:bg-slate-50 dark:bg-slate-900 border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/60 group-hover:bg-slate-50 dark:bg-slate-900 group-hover:border-slate-200/50 dark:border-slate-800/50">
          {icon}
        </div>
      </div>

      <div
        className={`text-3xl font-extrabold tracking-tight tabular-nums tracking-tight ${color}`}
      >
        {value}
      </div>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export function BiometricSyncClient() {
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<"live" | "logs" | "sync">("live");
  const [month, setMonth] = useState(currentMonth());
  const [status, setStatus] = useState<SyncStatus | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState<SyncResult | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [liveData, setLiveData] = useState<LiveData | null>(null);
  const [liveSyncing, setLiveSyncing] = useState(false);
  const [liveFilter, setLiveFilter] = useState<
    "ALL" | "IN" | "OUT" | "NOT_ARRIVED" | "IDLE"
  >("ALL");
  const [lastLiveSyncText, setLastLiveSyncText] = useState("Never");
  const liveIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastLiveSyncRef = useRef<Date | null>(null);
  const hasAutoSyncedRef = useRef(false);

  // Mount state guard to prevent hydration errors
  useEffect(() => {
    setMounted(true);
  }, []);

  // ── Fetch sync logs + config status ────────────────────────────────────────
  const fetchStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const r = await fetch("/api/attendance/sync/biometric");
      if (r.ok) setStatus((await r.json()) as SyncStatus);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    if (mounted) {
      void fetchStatus();
    }
  }, [fetchStatus, mounted]);

  // Poll sync status and logs every 15 seconds to keep badges and report updated in live
  useEffect(() => {
    if (!mounted) return;
    const interval = setInterval(() => {
      void fetchStatus();
    }, 15000);
    return () => clearInterval(interval);
  }, [mounted, fetchStatus]);

  // Auto-trigger a live eSSL sync once when page loads and status confirms connected
  useEffect(() => {
    if (!mounted || !status || hasAutoSyncedRef.current || tab !== "live")
      return;
    hasAutoSyncedRef.current = true;
    if (status.configured && status.connected) {
      void handleLiveSyncNow();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, status, tab]);

  // ── Live today: fast snapshot fetch from local DB ──────────────────────────
  const refreshLiveSnapshot = useCallback(
    async (silent = false): Promise<LiveData | null> => {
      if (!silent) setLiveSyncing(true);
      try {
        const r = await fetch("/api/attendance/sync/biometric/live");
        if (r.ok) {
          const data = (await r.json()) as LiveData;
          setLiveData(data);
          const now = new Date();
          lastLiveSyncRef.current = now;
          setLastLiveSyncText("Just now");
          return data;
        }
      } catch {
        /* silent */
      } finally {
        if (!silent) setLiveSyncing(false);
      }
      return null;
    },
    [],
  );

  // Auto-refresh every 2 min when on live tab using the latest synced snapshot.
  useEffect(() => {
    if (!mounted || tab !== "live") return;
    void refreshLiveSnapshot(false);
    liveIntervalRef.current = setInterval(
      () => {
        void refreshLiveSnapshot(true);
      },
      2 * 60 * 1000,
    );
    return () => {
      if (liveIntervalRef.current) clearInterval(liveIntervalRef.current);
    };
  }, [tab, mounted, refreshLiveSnapshot]);

  async function handleLiveSyncNow() {
    setLiveSyncing(true);
    try {
      if (status?.configured && status?.connected) {
        const syncRes = await fetch("/api/attendance/sync/biometric/live", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ triggeredBy: "LIVE_MANUAL" }),
        });

        if (!syncRes.ok) {
          const failure = (await syncRes.json().catch(() => null)) as {
            error?: string;
          } | null;
          void fetchStatus();
          toast.error(failure?.error ?? "Live biometric sync failed");
          return;
        }
      }

      const snapshot = await refreshLiveSnapshot(true);
      if (!snapshot) {
        toast.error("Failed to refresh biometric snapshot");
        return;
      }

      void fetchStatus();

      if (snapshot.source === "essl") {
        toast.success("Live biometric data refreshed from eSSL");
      } else {
        toast.warning(
          snapshot.message ??
            "eSSL is unavailable. Showing local attendance records.",
        );
      }
    } catch {
      toast.error("Failed to refresh biometric snapshot");
    } finally {
      setLiveSyncing(false);
    }
  }

  // Tick — update relative time display every 30 s
  useEffect(() => {
    if (!mounted) return;
    const t = setInterval(() => {
      const ls = lastLiveSyncRef.current;
      if (ls) {
        const mins = Math.round((Date.now() - ls.getTime()) / 60000);
        setLastLiveSyncText(mins < 1 ? "Just now" : `${mins}m ago`);
      }
    }, 30_000);
    return () => clearInterval(t);
  }, [mounted]);

  // ── Manual sync ─────────────────────────────────────────────────────────────
  async function handleSync() {
    setSyncing(true);
    setLastResult(null);
    try {
      const res = await fetch("/api/attendance/sync/biometric", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month }),
      });
      const data = (await res.json()) as SyncResult;
      setLastResult(data);
      if (res.ok && data.success) {
        const resultText = `Sync complete — ${data.synced ?? 0} new, ${data.updated ?? 0} updated, ${data.skipped ?? 0} skipped`;
        if ((data.errors?.length ?? 0) > 0) {
          toast.warning(
            `${resultText}. ${data.errors!.length} sync issue(s) need review.`,
          );
        } else {
          toast.success(resultText);
        }
        void fetchStatus();
        void refreshLiveSnapshot(true);
      } else {
        toast.error(data.error ?? "Sync failed");
      }
    } catch {
      toast.error("Network error during sync");
    } finally {
      setSyncing(false);
    }
  }

  const logs = status?.logs ?? [];

  const displayedEmployees = (liveData?.employees ?? []).filter(
    (e) => liveFilter === "ALL" || e.status === liveFilter,
  );

  // Group by department
  const byDept = new Map<string, LiveEmployee[]>();
  for (const emp of displayedEmployees) {
    const dept = emp.department ?? "Other";
    if (!byDept.has(dept)) byDept.set(dept, []);
    byDept.get(dept)!.push(emp);
  }

  // Prevent server hydration mismatches by returning loading state until mounted
  if (!mounted) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4 text-slate-500 dark:text-slate-400 select-none">
        <Spinner className="size-6 animate-spin text-(--frappe-primary)" />
        <span className="text-xs font-bold uppercase tracking-widest text-slate-500/60 dark:text-slate-400/60">
          Loading Biometric Workspace...
        </span>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-6 text-slate-900 dark:text-slate-100 text-slate-500 dark:text-slate-400">
      {/* ── Page subheader + connection pill ─────────────────────────────── */}
      <div className="flex items-center justify-between flex-wrap gap-4 select-none">
        <p className="text-xs font-bold text-slate-500 dark:text-slate-400 tracking-wider">
          Live attendance monitor and eSSL eTimetracklite sync control
        </p>
        <div className="flex items-center gap-2 rounded-full border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-bold shadow-sm border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/60 dark:shadow-ambient">
          {loadingStatus ? (
            <Spinner className="size-3.5 animate-spin text-slate-500 dark:text-slate-400" />
          ) : !status?.configured ? (
            <WifiOff className="size-3.5 text-rose-600 dark:text-rose-400" />
          ) : !status?.connected ? (
            <WifiOff className="size-3.5 text-rose-600 dark:text-rose-400 animate-pulse" />
          ) : (
            <Wifi className="size-3.5 text-emerald-600 dark:text-emerald-400 animate-pulse" />
          )}
          <span
            className={
              loadingStatus
                ? "text-slate-500 dark:text-slate-400"
                : !status?.configured
                  ? "text-rose-600 dark:text-rose-400"
                  : !status?.connected
                    ? "text-rose-600 dark:text-rose-400 font-bold"
                    : "text-emerald-600 dark:text-emerald-400"
            }
          >
            {loadingStatus
              ? "Checking..."
              : !status?.configured
                ? "Not Configured"
                : !status?.connected
                  ? "Not Connected"
                  : "eSSL Connected"}
          </span>
        </div>
      </div>

      {/* ── Tabs — scrolls horizontally on narrow screens instead of wrapping/clipping ── */}
      <div className="max-w-full overflow-x-auto">
      <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 p-1.5 select-none shadow-sm border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/40 dark:shadow-ambient dark:backdrop-blur-md">
        {(["live", "logs", "sync"] as const).map((t) => (
          <MnxAction
            key={t}
            id={`tab-biometric-${t}`}
            onClick={() => setTab(t)}
            className={`flex items-center gap-2 px-4 py-2 text-[10px] font-bold uppercase tracking-wider rounded-xl transition-all duration-300 cursor-pointer ${
              tab === t
                ? "border border-slate-200/60 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-900 text-(--frappe-primary-strong) shadow-sm border-slate-200/50 dark:border-slate-800/50 bg-slate-50 dark:bg-slate-900 dark:text-(--frappe-primary) dark:shadow-ambient"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:text-slate-100 hover:text-slate-500 dark:text-slate-400"
            }`}
          >
            {t === "live" && (
              <>
                <Radio className="size-3.5" />
                Live Today
                {liveData && (
                  <span className="ml-1 flex items-center gap-1 text-[9px] bg-emerald-500/10 border border-emerald-600/20 dark:border-emerald-400/20 text-emerald-600 dark:text-emerald-400 rounded-full px-2 py-0.5 font-bold">
                    <span className="size-1 rounded-full bg-emerald-500 animate-pulse" />
                    {liveData.presentCount} IN
                  </span>
                )}
              </>
            )}
            {t === "logs" && (
              <>
                <List className="size-3.5" />
                Logs Report
                {logs.length > 0 && (
                  <span className="ml-1 rounded-full border border-slate-200/60 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-900 px-1.5 py-0.5 text-[9px] font-bold text-slate-500/80 dark:text-slate-400/80 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 dark:text-slate-500/60 dark:text-slate-400/60">
                    {logs.length}
                  </span>
                )}
              </>
            )}
            {t === "sync" && (
              <>
                <Renew className="size-3.5" />
                Manual Sync
              </>
            )}
          </MnxAction>
        ))}
      </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* LIVE TODAY TAB                                                      */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {tab === "live" && (
        <div className="space-y-5">
          {/* Stat cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatCard
              label="Currently Inside"
              value={liveData?.presentCount ?? "—"}
              icon={<UserFollow className="size-4 text-emerald-600 dark:text-emerald-400" />}
              color="text-emerald-600 dark:text-emerald-400"
              glowColor="bg-emerald-500"
            />
            <StatCard
              label="Currently Out"
              value={liveData?.outCount ?? "—"}
              icon={<Logout className="size-4 text-amber-600 dark:text-amber-400" />}
              color="text-amber-600 dark:text-amber-400"
              glowColor="bg-amber-500"
            />
            <StatCard
              label="Not Yet Arrived"
              value={liveData?.notArrivedCount ?? "—"}
              icon={<User className="size-4 text-slate-500/60 dark:text-slate-400/60" />}
              color="text-slate-900 dark:text-slate-100 text-slate-500 dark:text-slate-400"
              glowColor="bg-white dark:bg-slate-900"
            />
            <StatCard
              label="Total Employees"
              value={liveData?.employees.length ?? "—"}
              icon={
                <UserAvatarFilled className="size-4 text-(--frappe-primary)" />
              }
              color="text-(--frappe-primary)"
              glowColor="bg-(--frappe-primary)"
            />
          </div>

          {/* Monitor panel */}
          <div className="w-full max-w-[92rem] mx-auto overflow-hidden border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 shadow-sm border-slate-200/80 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/30 dark:shadow-2xl dark:backdrop-blur-md">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/70 dark:bg-slate-900/70 px-6 py-4 select-none border-slate-200/60 dark:border-slate-800/60 bg-slate-50/20 dark:bg-slate-900/20">
              <div className="flex items-center gap-2">
                <Radio className="size-4 text-(--frappe-primary) animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 text-slate-500 dark:text-slate-400">
                  Live Attendance Monitor
                </span>
                {liveData && (
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 font-mono">
                    — {liveData.date}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                {/* Filter pills */}
                <div className="flex items-center gap-1 rounded-xl border border-slate-200/60 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-900 p-1 border-slate-200/80 dark:border-slate-800/80 bg-slate-50/60 dark:bg-slate-900/60">
                  {(["ALL", "IN", "OUT", "NOT_ARRIVED", "IDLE"] as const).map(
                    (f) => (
                      <MnxAction
                        key={f}
                        id={`filter-live-${f.toLowerCase()}`}
                        onClick={() => setLiveFilter(f)}
                        className={`text-[9px] font-bold px-2.5 py-1 rounded-lg transition-all duration-200 cursor-pointer ${
                          liveFilter === f
                            ? "border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 text-(--frappe-primary-strong) shadow-sm border-slate-200/50 dark:border-slate-800/50 bg-slate-50 dark:bg-slate-900 dark:text-(--frappe-primary) dark:shadow-ambient"
                            : "text-slate-500/70 dark:text-slate-400/70 hover:text-slate-900 dark:text-slate-100 hover:text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {f === "NOT_ARRIVED" ? "NOT IN" : f}
                      </MnxAction>
                    ),
                  )}
                </div>

                {/* Auto-sync status */}
                <div className="flex items-center gap-2 text-xs text-slate-500/60 dark:text-slate-400/60 font-medium">
                  <span className="relative flex size-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-500 opacity-75"></span>
                    <span className="relative inline-flex rounded-full size-2 bg-(--frappe-primary)"></span>
                  </span>
                  <span>Auto-sync: {lastLiveSyncText}</span>
                </div>

                {/* Manual refresh */}
                <MnxAction
                  id="btn-live-sync-now"
                  onClick={() => void handleLiveSyncNow()}
                  disabled={liveSyncing}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-blue-600/30 dark:border-blue-400/30 bg-blue-500/10 px-4 py-2 text-xs font-bold text-blue-600 dark:text-blue-400 shadow-sm transition-all hover:bg-blue-500/15 active:scale-95 disabled:opacity-50 text-blue-600 dark:text-blue-400 dark:shadow-ambient hover:bg-blue-500/20"
                >
                  {liveSyncing ? (
                    <>
                      <Spinner className="size-3.5 animate-spin" />
                      Syncing…
                    </>
                  ) : (
                    <>
                      <Renew className="size-3.5" />
                      Sync Now
                    </>
                  )}
                </MnxAction>
              </div>
            </div>

            {liveData && (
              <div
                className={
                  liveData.source === "essl"
                    ? "flex flex-wrap items-center gap-2 border-b border-slate-200/35 dark:border-slate-800/35 bg-(--frappe-primary) px-6 py-2.5 text-[10px] font-bold uppercase tracking-[0.08em] text-(--frappe-primary) dark:text-(--frappe-primary)"
                    : "flex flex-wrap items-center gap-2 border-b border-amber-600/15 dark:border-amber-400/15 bg-amber-500/6 px-6 py-2.5 text-[10px] font-bold uppercase tracking-[0.08em] text-amber-600 dark:text-amber-400 text-amber-600 dark:text-amber-400"
                }
              >
                <span
                  className={
                    liveData.source === "essl"
                      ? "inline-flex items-center rounded-full border border-(--frappe-primary) bg-(--frappe-primary) px-2 py-0.5"
                      : "inline-flex items-center rounded-full border border-amber-600/20 dark:border-amber-400/20 bg-amber-500/10 px-2 py-0.5"
                  }
                >
                  {liveData.source === "essl"
                    ? "Live Source: eSSL"
                    : "Fallback: Local Attendance Records"}
                </span>
                {liveData.message ? (
                  <span className="text-slate-500 dark:text-slate-400">{liveData.message}</span>
                ) : null}
              </div>
            )}

            {/* Table headers + employee list scroll horizontally on narrow screens —
                the grid below uses fixed px columns that can't shrink below ~480px. */}
            <div className="overflow-x-auto">
            {/* Table headers */}
            {displayedEmployees.length > 0 && (
              <div className="grid grid-cols-[1fr_96px_112px_112px_96px] items-center gap-4 min-w-140 border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/70 dark:bg-slate-900/70 px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 select-none border-slate-200/40 dark:border-slate-800/40 bg-slate-50/20 dark:bg-slate-900/20">
                <div>Employee</div>
                <div className="text-center">Status</div>
                <div className="text-right">Check-In</div>
                <div className="text-right">Check-Out</div>
                <div className="text-right">Hours</div>
              </div>
            )}

            {/* Employee list */}
            {liveSyncing && !liveData ? (
              <div className="flex items-center justify-center py-24 gap-3 text-slate-500 dark:text-slate-400 select-none">
                <Spinner className="size-5 animate-spin text-(--frappe-primary)" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Syncing from eSSL…
                </span>
              </div>
            ) : displayedEmployees.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3 select-none">
                <div className="flex size-12 items-center justify-center rounded-2xl border border-slate-200/55 dark:border-slate-800/55 bg-slate-50 dark:bg-slate-900 border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/40">
                  <UserAvatarFilled className="size-6 text-slate-500 dark:text-slate-400" />
                </div>
                <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                  No employees match the filter
                </p>
              </div>
            ) : (
              <div className="divide-y divide-outline-variant/35 divide-slate-200/20 dark:divide-slate-800/20">
                {[...byDept.entries()].map(([dept, emps]) => (
                  <div key={dept}>
                    {/* Department header */}
                    <div className="flex items-center gap-2 border-b border-slate-200/45 dark:border-slate-800/45 bg-slate-50/80 dark:bg-slate-900/80 px-6 py-2.5 select-none border-slate-200/40 dark:border-slate-800/40 bg-slate-50/30 dark:bg-slate-900/30">
                      <Building className="size-3.5 text-slate-500 dark:text-slate-400" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500/60 dark:text-slate-400/60">
                        {dept}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold ml-1">
                        ({emps.length})
                      </span>
                      <div className="ml-auto flex items-center gap-2.5">
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                          {
                            emps.filter(
                              (e) => e.status === "IN" || e.status === "IDLE",
                            ).length
                          }{" "}
                          IN
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">
                          · {emps.filter((e) => e.status === "OUT").length} OUT
                        </span>
                      </div>
                    </div>
                    {/* Employees */}
                    <div className="divide-y divide-outline-variant/35 divide-slate-200/40 dark:divide-slate-800/40">
                      {emps.map((emp) => {
                        const badge = STATUS_BADGE[emp.status];
                        const initials =
                          emp.name
                            .split(" ")
                            .slice(0, 2)
                            .map((n) => n[0])
                            .join("") || "?";

                        return (
                          <div
                            key={emp.id}
                            className="grid grid-cols-[1fr_96px_112px_112px_96px] items-center gap-4 border-b border-slate-200/30 dark:border-slate-800/30 px-6 py-3.5 transition-all group cursor-pointer hover:bg-slate-50/70 dark:bg-slate-900/70 border-slate-200/40 dark:border-slate-800/40 hover:bg-slate-50/20 dark:bg-slate-900/20"
                          >
                            {/* Avatar + Name + EMP no */}
                            <div className="flex items-center gap-3 min-w-0">
                              {/* Pulse dot wrapper around avatar */}
                              <div className="relative shrink-0 select-none">
                                <div className="flex size-8 items-center justify-center rounded-full border border-slate-200/55 dark:border-slate-800/55 bg-slate-50 dark:bg-slate-900 text-[10px] font-bold text-slate-500/70 dark:text-slate-400/70 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 dark:text-slate-500/60 dark:text-slate-400/60">
                                  {initials}
                                </div>
                                {emp.status === "IN" ? (
                                  <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 border border-slate-200 dark:border-slate-800"></span>
                                  </span>
                                ) : emp.status === "IDLE" ? (
                                  <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-500 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500 border border-slate-200 dark:border-slate-800"></span>
                                  </span>
                                ) : emp.status === "OUT" ? (
                                  <span className="absolute -bottom-0.5 -right-0.5 rounded-full size-2.5 bg-amber-500 border border-slate-200 dark:border-slate-800" />
                                ) : null}
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100 transition-colors group-hover:text-(--frappe-primary-strong) text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:text-blue-400">
                                  {emp.name}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono tabular-nums tracking-tight mt-0.5">
                                  EMP-
                                  {String(emp.employeeNumber ?? "—").padStart(
                                    3,
                                    "0",
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Status badge */}
                            <div className="flex justify-center shrink-0">
                              <span
                                className={`inline-flex items-center gap-1 text-[9px] font-bold px-2.5 py-1 rounded-full select-none ${badge.bg} ${badge.text} ${emp.status === "IN" ? "animate-pulse" : ""}`}
                              >
                                {emp.status === "IN" && (
                                  <Flash className="size-2.5" />
                                )}
                                {emp.status === "IDLE" && (
                                  <Time className="size-2.5" />
                                )}
                                {emp.status === "OUT" && (
                                  <Logout className="size-2.5" />
                                )}
                                {emp.status === "NOT_ARRIVED" && (
                                  <Login className="size-2.5" />
                                )}
                                {badge.label}
                              </span>
                            </div>

                            {/* Check-in */}
                            <div className="text-right shrink-0">
                              {emp.checkIn ? (
                                <div>
                                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight font-mono text-slate-500 dark:text-slate-400">
                                    {fmtTimeShort(emp.checkIn)}
                                  </div>
                                  <div
                                    className="mt-0.5 ml-auto max-w-[108px] truncate text-[10px] font-medium text-slate-500/80 dark:text-slate-400/80 text-slate-500 dark:text-slate-400"
                                    title={emp.checkInPlace || "Check-in"}
                                  >
                                    {emp.checkInPlace || "Check-in"}
                                  </div>
                                </div>
                              ) : (
                                <div className="text-xs text-slate-900 dark:text-slate-100 font-bold tabular-nums tracking-tight">
                                  —
                                </div>
                              )}
                            </div>

                            {/* Check-out */}
                            <div className="text-right shrink-0">
                              {emp.checkOut ? (
                                <div>
                                  <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums tracking-tight font-mono text-slate-500 dark:text-slate-400">
                                    {fmtTimeShort(emp.checkOut)}
                                  </div>
                                  <div
                                    className="mt-0.5 ml-auto max-w-[108px] truncate text-[10px] font-medium text-slate-500/80 dark:text-slate-400/80 text-slate-500 dark:text-slate-400"
                                    title={emp.checkOutPlace || "Check-out"}
                                  >
                                    {emp.checkOutPlace || "Check-out"}
                                  </div>
                                </div>
                              ) : emp.status === "IN" ||
                                emp.status === "IDLE" ? (
                                <div className="text-[9px] font-bold tracking-wider text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-600/20 dark:border-emerald-400/20 px-2 py-0.5 rounded ml-auto w-fit select-none animate-pulse">
                                  Still inside
                                </div>
                              ) : (
                                <div className="text-xs text-slate-900 dark:text-slate-100 font-bold tabular-nums tracking-tight">
                                  —
                                </div>
                              )}
                            </div>

                            {/* Hours spent */}
                            <div className="text-right shrink-0">
                              {emp.workingHours ? (
                                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-mono tabular-nums tracking-tight text-slate-500 dark:text-slate-400">
                                  {fmtHours(emp.workingHours)}
                                </div>
                              ) : (
                                <div className="text-xs text-slate-900 dark:text-slate-100 font-bold">
                                  —
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* LOGS REPORT TAB                                                     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {tab === "logs" && (
        <div className="w-full max-w-[92rem] mx-auto overflow-hidden border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 shadow-sm border-slate-200/80 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/30 dark:shadow-2xl dark:backdrop-blur-md">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/70 dark:bg-slate-900/70 px-6 py-4 select-none border-slate-200/60 dark:border-slate-800/60 bg-slate-50/20 dark:bg-slate-900/20">
            <div className="flex items-center gap-2">
              <List className="size-4 text-slate-500/60 dark:text-slate-400/60" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 text-slate-500 dark:text-slate-400">
                Sync History
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">
                ({logs.length} entries — last 200 kept)
              </span>
            </div>
            <MnxAction
              id="btn-logs-refresh"
              onClick={() => void fetchStatus()}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-500/70 dark:text-slate-400/70 transition-all hover:text-slate-900 dark:text-slate-100 active:scale-95 hover:text-slate-500 dark:text-slate-400"
            >
              <Renew className="size-3.5" />
              Refresh
            </MnxAction>
          </div>

          {logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-center select-none">
              <div className="flex size-12 items-center justify-center rounded-2xl border border-slate-200/55 dark:border-slate-800/55 bg-slate-50 dark:bg-slate-900 border-slate-200/65 dark:border-slate-800/65 bg-slate-50/40 dark:bg-slate-900/40">
                <DataBase className="size-6 text-slate-500 dark:text-slate-400" />
              </div>
              <p className="text-xs font-bold text-slate-500/60 dark:text-slate-400/60 uppercase tracking-wider">
                No sync history yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed mt-1">
                Switch to{" "}
                <MnxAction
                  onClick={() => setTab("live")}
                  className="text-(--frappe-primary) underline underline-offset-2 font-bold cursor-pointer"
                >
                  Live Today
                </MnxAction>{" "}
                to trigger an automatic sync, or use{" "}
                <MnxAction
                  onClick={() => setTab("sync")}
                  className="text-(--frappe-primary) underline underline-offset-2 font-bold cursor-pointer"
                >
                  Manual Sync
                </MnxAction>
                .
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <MnxTable className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/70 dark:bg-slate-900/70 select-none border-slate-200/60 dark:border-slate-800/60 bg-slate-50/20 dark:bg-slate-900/20">
                    {[
                      "Time",
                      "Period",
                      "Table",
                      "Punches",
                      "Matched",
                      "New",
                      "Updated",
                      "Skipped",
                      "Status",
                      "Duration",
                      "Triggered By",
                    ].map((h) => (
                      <th
                        key={h}
                        className="text-left px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 whitespace-nowrap"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/35 divide-slate-200/40 dark:divide-slate-800/40">
                  {logs.map((log, i) => {
                    const isLive =
                      log.triggeredBy === "LIVE_AUTO" ||
                      log.month.startsWith("TODAY");
                    return (
                      <tr
                        key={i}
                        className={`border-b border-slate-200/30 dark:border-slate-800/30 transition-colors hover:bg-slate-50/70 dark:bg-slate-900/70 border-slate-200/40 dark:border-slate-800/40 hover:bg-slate-50/20 dark:bg-slate-900/20 ${i === 0 ? "bg-emerald-500/[0.03] bg-emerald-500/[0.01]" : ""}`}
                      >
                        <td className="px-4 py-3 tabular-nums tracking-tight text-xs text-slate-900 dark:text-slate-100 font-mono whitespace-nowrap text-slate-500 dark:text-slate-400">
                          <div className="flex items-center gap-1.5">
                            {i === 0 && (
                              <span className="size-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                            )}
                            {fmtTime(log.time)}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-900 dark:text-slate-100 whitespace-nowrap text-slate-500 dark:text-slate-400">
                          {isLive ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-600/25 dark:border-emerald-400/25 text-emerald-600 dark:text-emerald-400">
                              <span className="size-1 rounded-full bg-emerald-500" />
                              {getPeriodLabel(log)}
                            </span>
                          ) : (
                            getPeriodLabel(log)
                          )}
                        </td>
                        <td className="px-4 py-3 tabular-nums tracking-tight text-[11px] text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
                          {log.punchTable}
                        </td>
                        <td className="px-4 py-3 text-right text-xs font-semibold text-slate-900 dark:text-slate-100 font-mono text-slate-500 dark:text-slate-400">
                          {log.totalPunches.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right text-xs text-slate-900 dark:text-slate-100 font-mono text-slate-500 dark:text-slate-400">
                          {log.matchedInHrms}
                          <span className="text-slate-500/75 dark:text-slate-400/75 text-slate-500 dark:text-slate-400">
                            /{log.uniqueEmployees}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-right">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                            {log.synced}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-right">
                          <span className="font-bold text-blue-600 dark:text-blue-400 font-mono">
                            {log.updated}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-right">
                          <span className="font-bold text-amber-600 dark:text-amber-400 font-mono">
                            {log.skipped}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-center">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-bold ${
                              log.status === 200
                                ? "bg-emerald-500/10 border border-emerald-600/20 dark:border-emerald-400/20 text-emerald-600 dark:text-emerald-400"
                                : "bg-rose-500/10 border border-rose-600/20 dark:border-rose-400/20 text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {log.status === 200 ? (
                              <CheckmarkFilled className="size-3" />
                            ) : (
                              <Warning className="size-3" />
                            )}
                            {log.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-right tabular-nums tracking-tight text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
                          {log.timeTakenMs < 1000
                            ? `${log.timeTakenMs}ms`
                            : `${(log.timeTakenMs / 1000).toFixed(1)}s`}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500/60 dark:text-slate-400/60 whitespace-nowrap">
                          {isLive ? (
                            <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-600/20 dark:border-emerald-400/20 px-2.5 py-0.5 rounded-full">
                              <Radio className="size-2.5" />
                              Auto
                            </span>
                          ) : (
                            log.triggeredBy
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </MnxTable>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════ */}
      {/* MANUAL SYNC TAB                                                     */}
      {/* ═══════════════════════════════════════════════════════════════════ */}
      {tab === "sync" && (
        <div className="space-y-5">
          {/* Info cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="relative overflow-hidden rounded-2xl border border-slate-200/55 dark:border-slate-800/55 bg-white dark:bg-slate-900 p-5 shadow-sm border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/40 dark:backdrop-blur-md">
              <div className="flex items-center gap-3 mb-3 select-none">
                {loadingStatus ? (
                  <Spinner className="size-5 text-slate-500 dark:text-slate-400 animate-spin" />
                ) : !status?.configured ? (
                  <WifiOff className="size-5 text-rose-600 dark:text-rose-400" />
                ) : !status?.connected ? (
                  <WifiOff className="size-5 text-rose-600 dark:text-rose-400 animate-pulse" />
                ) : (
                  <Wifi className="size-5 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                )}
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500/60 dark:text-slate-400/60">
                  Connection
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 text-slate-500 dark:text-slate-400">
                {loadingStatus
                  ? "Checking…"
                  : !status?.configured
                    ? "Not Configured"
                    : !status?.connected
                      ? "Runtime Unreachable"
                      : "eSSL DB Connected"}
              </div>
              <p className="mt-1.5 text-[10px] leading-relaxed text-slate-500/80 dark:text-slate-400/80 text-slate-500 dark:text-slate-400">
                {status?.statusMessage ??
                  (!status?.configured
                    ? "Set ESSL_DB_* vars in .env"
                    : !status?.connected
                      ? "This runtime cannot reach the configured eSSL host."
                      : "ESSL_DB_SERVER / ESSL_DB_NAME set")}
              </p>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-slate-200/55 dark:border-slate-800/55 bg-white dark:bg-slate-900 p-5 shadow-sm border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/40 dark:backdrop-blur-md">
              <div className="flex items-center gap-3 mb-3 select-none">
                <Time className="size-5 text-(--frappe-primary)" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500/60 dark:text-slate-400/60">
                  Last Sync
                </span>
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100 text-slate-500 dark:text-slate-400">
                {status?.lastSync
                  ? formatRelativeTime(status.lastSync)
                  : "Never synced"}
              </div>
              <p className="mt-1.5 text-[10px] text-slate-500/80 dark:text-slate-400/80 tabular-nums tracking-tight font-mono text-slate-500 dark:text-slate-400">
                {status?.lastSync ? fmtTime(status.lastSync) : "—"}
              </p>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-slate-200/55 dark:border-slate-800/55 bg-white dark:bg-slate-900 p-5 shadow-sm border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/40 dark:backdrop-blur-md">
              <div className="flex items-center gap-3 mb-3 select-none">
                <CalendarHeatMap className="size-5 text-amber-600 dark:text-amber-400" />
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500/60 dark:text-slate-400/60">
                  Last Month Synced
                </span>
              </div>
              <div className="text-sm font-bold uppercase tracking-widest text-slate-900 dark:text-slate-100 text-slate-500 dark:text-slate-400">
                {status?.lastSyncMonth ?? "—"}
              </div>
              <p className="mt-1.5 text-[10px] text-slate-500/80 dark:text-slate-400/80 text-slate-500 dark:text-slate-400">
                Logs: {logs.length} entries
              </p>
            </div>
          </div>

          {/* Trigger panel */}
          <div className="w-full max-w-[92rem] mx-auto border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 p-6 shadow-sm border-slate-200/80 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/30 dark:shadow-2xl dark:backdrop-blur-md">
            <h2 className="text-sm font-bold uppercase tracking-wider mb-1 text-slate-900 dark:text-slate-100 select-none">
              Trigger Manual Sync
            </h2>
            <p className="mb-5 text-xs leading-relaxed text-slate-500 dark:text-slate-400 select-none text-slate-500 dark:text-slate-400">
              Select a month and click Sync Now to pull attendance records from
              the eSSL eTimetracklite database.{" "}
              <MnxAction
                onClick={() => setTab("live")}
                className="text-(--frappe-primary) hover:underline font-bold cursor-pointer"
              >
                Live Today
              </MnxAction>{" "}
              runs automatically every 2 minutes.
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <MnxInput
                type="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                className="rounded-xl border border-slate-200/60 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-900 px-4 py-2 text-sm font-bold text-slate-900 dark:text-slate-100 outline-none transition-colors hover:border-(--frappe-primary) focus:border-blue-600/50 dark:border-blue-400/50 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:border-slate-200 dark:border-slate-800"
              />
              <MnxAction
                id="btn-sync-now"
                onClick={handleSync}
                disabled={syncing || !status?.configured || !status?.connected}
                title={
                  !status?.configured
                    ? "eSSL database not configured — add ESSL_DB_* to .env"
                    : !status?.connected
                      ? (status.statusMessage ??
                        "Current runtime cannot reach eSSL — cannot sync")
                      : undefined
                }
                className="inline-flex items-center gap-2 bg-(--frappe-primary) text-slate-900 dark:text-slate-100 rounded-xl px-5 py-2.5 text-sm font-bold hover:bg-(--frappe-primary) active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-lg"
              >
                {syncing ? (
                  <Spinner className="size-4 animate-spin" />
                ) : (
                  <Play className="size-4" />
                )}
                {syncing ? "Syncing…" : "Sync Now"}
              </MnxAction>
              {logs.length > 0 && (
                <MnxAction
                  onClick={() => setTab("logs")}
                  className="ml-auto inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 transition-all hover:text-slate-900 dark:text-slate-100 active:scale-95 text-slate-500 dark:text-slate-400 hover:text-slate-500 dark:text-slate-400"
                >
                  <Events className="size-3.5" />
                  View Logs
                </MnxAction>
              )}
            </div>
            {syncing && (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-semibold animate-pulse select-none">
                <Spinner className="size-3.5 animate-spin" />
                Connecting to eSSL database… this may take a few seconds
              </div>
            )}
          </div>

          {/* Not-configured warning */}
          {!loadingStatus && !status?.configured && (
            <div className="w-full max-w-[92rem] mx-auto border border-amber-600/25 dark:border-amber-400/25 bg-amber-500/70 p-6 backdrop-blur-md bg-amber-500/[0.02]">
              <div className="flex items-start gap-3">
                <Information className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    eSSL Database Not Configured
                  </h2>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 text-slate-500 dark:text-slate-400">
                    Add the following to your{" "}
                    <code className="rounded border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 px-1.5 py-0.5 font-mono text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                      .env
                    </code>{" "}
                    file and restart the server:
                  </p>
                  <pre className="overflow-x-auto rounded-xl border border-slate-200/60 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-900 p-4 text-xs font-mono text-slate-900 dark:text-slate-100 select-all border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-500 dark:text-slate-400">
                    {`# eSSL eTimetracklite SQL Server\nESSL_DB_SERVER=DESKTOP-J2P68VT\nESSL_DB_PORT=1433\nESSL_DB_NAME=eTimeTracklite1\nESSL_DB_USER=sa\nESSL_DB_PASSWORD=essl`}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* Last sync result */}
          {lastResult && (
            <div
              className={`w-full max-w-[92rem] mx-auto overflow-hidden border border-l-4 bg-white dark:bg-slate-900 shadow-sm bg-white dark:bg-slate-900 dark:shadow-2xl ${lastResult.success ? "border-l-emerald-600 dark:border-l-emerald-400 border-slate-200/60 dark:border-slate-800/60 border-slate-200 dark:border-slate-800" : "border-l-rose-600 dark:border-l-rose-400 border-slate-200/60 dark:border-slate-800/60 border-slate-200 dark:border-slate-800"}`}
            >
              <div className="flex items-center gap-3 border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/70 dark:bg-slate-900/70 px-6 py-4 select-none border-slate-200/20 dark:border-slate-800/20 bg-slate-50/10 dark:bg-slate-900/10">
                {lastResult.success ? (
                  <CheckmarkFilled className="size-5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Warning className="size-5 text-rose-600 dark:text-rose-400" />
                )}
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                  {lastResult.success ? "Sync Completed" : "Sync Failed"}
                </h2>
                {lastResult.punchTable && (
                  <span className="rounded border border-slate-200/60 dark:border-slate-800/60 bg-slate-50 dark:bg-slate-900 px-2 py-0.5 text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums tracking-tight border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
                    {lastResult.punchTable}
                  </span>
                )}
                {lastResult.success && (
                  <MnxAction
                    onClick={() => setTab("logs")}
                    className="ml-auto inline-flex items-center gap-1 text-xs text-(--frappe-primary) hover:underline font-bold cursor-pointer"
                  >
                    View in Logs Report →
                  </MnxAction>
                )}
              </div>
              <div className="p-6">
                {lastResult.success ? (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {[
                      {
                        label: "Total Punches",
                        value: (lastResult.totalPunches ?? 0).toLocaleString(),
                        color: "text-slate-900 dark:text-slate-100 text-slate-500 dark:text-slate-400",
                        bg: "bg-slate-50 dark:bg-slate-900 bg-slate-50/20 dark:bg-slate-900/20",
                        border:
                          "border-slate-200/60 dark:border-slate-800/60 border-slate-200 dark:border-slate-800",
                      },
                      {
                        label: "Employees Found",
                        value: `${lastResult.matchedInHrms ?? 0}/${lastResult.uniqueEmployees ?? 0}`,
                        color: "text-blue-600 dark:text-blue-400",
                        bg: "bg-blue-500/[0.01]",
                        border: "border-blue-600/10 dark:border-blue-400/10",
                      },
                      {
                        label: "New Records",
                        value: lastResult.synced ?? 0,
                        color: "text-emerald-600 dark:text-emerald-400",
                        bg: "bg-emerald-500/[0.01]",
                        border: "border-emerald-600/10 dark:border-emerald-400/10",
                      },
                      {
                        label: "Updated",
                        value: lastResult.updated ?? 0,
                        color: "text-blue-600 dark:text-blue-400",
                        bg: "bg-blue-500/[0.01]",
                        border: "border-blue-600/10 dark:border-blue-400/10",
                      },
                      {
                        label: "Skipped",
                        value: lastResult.skipped ?? 0,
                        color: "text-amber-600 dark:text-amber-400",
                        bg: "bg-amber-500/[0.01]",
                        border: "border-amber-600/10 dark:border-amber-400/10",
                      },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={`text-center p-4 ${item.bg} border ${item.border} rounded-2xl`}
                      >
                        <div
                          className={`text-2xl font-black tabular-nums tracking-tight ${item.color}`}
                        >
                          {item.value}
                        </div>
                        <div className="text-[9px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mt-1 select-none">
                          {item.label}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs font-bold text-rose-600 dark:text-rose-400">
                    {lastResult.error}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* How it works */}
          <div className="w-full max-w-[92rem] mx-auto border border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-slate-900 p-6 shadow-sm select-none border-slate-200/60 dark:border-slate-800/60 bg-slate-50/40 dark:bg-slate-900/40 dark:shadow-2xl dark:backdrop-blur-md">
            <div className="mb-4 flex items-center gap-2 border-b border-slate-200/50 dark:border-slate-800/50 pb-3 border-slate-200/40 dark:border-slate-800/40">
              <Renew className="size-4 text-slate-500 dark:text-slate-400" />
              <h2 className="text-[10px] font-bold uppercase tracking-wider text-slate-500/60 dark:text-slate-400/60">
                How Biometric Sync Works
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              {[
                {
                  step: "1",
                  title: "Connect",
                  desc: "Connects to eSSL eTimetracklite SQL Server (DESKTOP-J2P68VT:1433 / eTimeTracklite1)",
                },
                {
                  step: "2",
                  title: "Discover Table",
                  desc: "Reads from DeviceLogs_{month}_{year}. Looks up device names to determine IN/OUT direction.",
                },
                {
                  step: "3",
                  title: "Map Punches",
                  desc: "First 'In-device' punch = Check-in. Last 'Out-device' punch = Check-out. Falls back to Direction field.",
                },
                {
                  step: "4",
                  title: "Upsert",
                  desc: "Writes attendance into HRMS matching userId to employeeNumber. Live sync fires every 2 minutes.",
                },
              ].map((item) => (
                <div key={item.step} className="flex gap-3">
                  <div className="size-6 rounded-xl bg-(--frappe-primary) border border-(--frappe-primary) text-(--frappe-primary) flex items-center justify-center text-[10px] font-black shrink-0">
                    {item.step}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100 text-slate-500 dark:text-slate-400">
                      {item.title}
                    </div>
                    <div className="mt-1 text-[10px] leading-relaxed text-slate-500/80 dark:text-slate-400/80 text-slate-500 dark:text-slate-400">
                      {item.desc}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
