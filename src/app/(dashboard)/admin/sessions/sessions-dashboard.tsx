"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  LogOut,
  MapPin,
  RefreshCw,
  Shield,
  Users,
  Wifi,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  adminRevokeAllUserSessionsAction,
  adminRevokeSessionAction,
  getActiveSessionsAction,
  saveTimeoutAction,
} from "./actions";

type ActiveSession = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  userRole: string;
  loginAt: string;
  lastSeenAt: string;
  ipAddress: string | null;
  location: string | null;
  durationMs: number;
};

type SessionHistory = ActiveSession & {
  logoutAt: string | null;
  status: string;
};

type SecurityEvent = {
  id: string;
  event: string;
  outcome: string;
  email: string | null;
  userName: string | null;
  userEmail: string | null;
  userRole: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
};

type Props = {
  initialActive: ActiveSession[];
  history: SessionHistory[];
  securityEvents: SecurityEvent[];
  renderedAt: string;
  timeoutMinutes: number;
};

function formatDuration(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

function formatTime(value: string): string {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function formatEventLabel(event: string): string {
  return event
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function badgeToneClass(variant: "neutral" | "success" | "warning" | "danger") {
  if (variant === "success") return "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400";
  if (variant === "warning") return "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400";
  if (variant === "danger") return "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400";
  return "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";
}

function Badge({
  variant = "neutral",
  children,
}: {
  variant?: "neutral" | "success" | "warning" | "danger";
  children: React.ReactNode;
}) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide", badgeToneClass(variant))}>
      {children}
    </span>
  );
}

function sessionVariant(status: string) {
  if (status === "ACTIVE") return "success" as const;
  if (status === "TIMED_OUT") return "warning" as const;
  return "neutral" as const;
}

function Panel({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4",
        className,
      )}
      {...props}
    />
  );
}

function PanelHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {eyebrow ? (
          <p className="text-xs font-semibold uppercase tracking-wide text-(--frappe-primary-strong)">{eyebrow}</p>
        ) : null}
        <h2 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}

const primaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover) disabled:opacity-50 disabled:cursor-not-allowed";
const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed";
const destructiveButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed";
const inputClass =
  "w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary)/40";

export function SessionsDashboard({
  initialActive,
  history,
  securityEvents,
  renderedAt,
  timeoutMinutes,
}: Props) {
  const [active, setActive] = useState(initialActive);
  const [nowMs, setNowMs] = useState(() => new Date(renderedAt).getTime());
  const [newTimeout, setNewTimeout] = useState(String(timeoutMinutes));
  const [savingTimeout, setSavingTimeout] = useState(false);
  const [timeoutSaved, setTimeoutSaved] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const todayCutoffMs = nowMs - 86_400_000;

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      setActive(await getActiveSessionsAction());
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(refresh, 30_000);
    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, []);

  async function saveTimeout() {
    const minutes = Number.parseInt(newTimeout, 10);
    if (Number.isNaN(minutes) || minutes < 1) return;
    setSavingTimeout(true);
    try {
      await saveTimeoutAction(minutes);
      setTimeoutSaved(true);
      setTimeout(() => setTimeoutSaved(false), 2000);
    } finally {
      setSavingTimeout(false);
    }
  }

  async function revokeSession(id: string) {
    setRevokingId(id);
    try {
      await adminRevokeSessionAction(id);
      await refresh();
    } finally {
      setRevokingId(null);
    }
  }

  async function revokeUserSessions(userId: string) {
    setRevokingId(userId);
    try {
      await adminRevokeAllUserSessionsAction(userId);
      await refresh();
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Session summary">
        {[
          { icon: Wifi, label: "Active now", value: active.length, detail: "Seen in the last two minutes" },
          {
            icon: Users,
            label: "Today",
            value: history.filter((session) => new Date(session.loginAt).getTime() > todayCutoffMs).length,
            detail: "Sessions opened today",
          },
          {
            icon: Clock,
            label: "Timed out",
            value: history.filter((session) => session.status === "TIMED_OUT").length,
            detail: "Within retained history",
          },
          { icon: Shield, label: "Timeout", value: `${timeoutMinutes}m`, detail: "Current inactivity limit" },
        ].map((metric) => (
          <div key={metric.label} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <metric.icon className="size-4 text-(--frappe-primary)" aria-hidden="true" />
              {metric.label}
            </div>
            <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{metric.value}</div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{metric.detail}</div>
          </div>
        ))}
      </section>

      <Panel>
        <PanelHeader
          eyebrow="Security policy"
          title="Inactivity timeout"
          description="Warnings appear during the final 20% of idle time, capped at two minutes. Changes apply after the next page load."
        />
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Timeout in minutes
            <input
              className={cn(inputClass, "max-w-[10rem]")}
              type="number"
              min={1}
              max={480}
              value={newTimeout}
              onChange={(event) => setNewTimeout(event.target.value)}
            />
          </label>
          <button type="button" className={primaryButtonClass} onClick={saveTimeout} disabled={savingTimeout}>
            {savingTimeout ? "Saving…" : timeoutSaved ? "Saved" : "Save"}
          </button>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          eyebrow="Live activity"
          title="Currently active sessions"
          description={`${active.length} session${active.length === 1 ? "" : "s"} seen in the active window.`}
          actions={
            <button type="button" className={secondaryButtonClass} onClick={refresh} disabled={refreshing}>
              <RefreshCw className={cn("size-3.5", refreshing && "animate-spin")} aria-hidden="true" />
              Refresh
            </button>
          }
        />
        {active.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No active sessions
          </div>
        ) : (
          <div className="space-y-2">
            {active.map((session) => (
              <article
                key={session.id}
                className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3"
              >
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-full bg-(--frappe-primary-soft) text-sm font-semibold text-(--frappe-primary-strong)"
                  aria-hidden="true"
                >
                  {session.userName.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-[10rem]">
                  <strong className="block text-sm text-slate-900 dark:text-slate-100">{session.userName}</strong>
                  <small className="block text-xs text-slate-500 dark:text-slate-400">{session.userEmail}</small>
                  <Badge>{session.userRole}</Badge>
                </div>
                <div className="flex flex-1 flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1.5">
                    <Clock className="size-3.5" aria-hidden="true" />
                    Login: {formatTime(session.loginAt)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Wifi className="size-3.5" aria-hidden="true" />
                    Active {formatDuration(nowMs - new Date(session.loginAt).getTime())}
                  </span>
                  {session.ipAddress ? (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="size-3.5" aria-hidden="true" />
                      {session.ipAddress}
                      {session.location ? ` · ${session.location}` : ""}
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className={destructiveButtonClass}
                    disabled={revokingId === session.id}
                    onClick={() => revokeSession(session.id)}
                  >
                    <LogOut className="size-3.5" aria-hidden="true" />
                    {revokingId === session.id ? "Revoking…" : "Force logout"}
                  </button>
                  <button
                    type="button"
                    className={secondaryButtonClass}
                    disabled={revokingId === session.userId}
                    onClick={() => revokeUserSessions(session.userId)}
                  >
                    All devices
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader eyebrow="Last 100" title="Session history" description="Retained sign-in, duration, outcome, and network context." />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <th className="px-3 py-2">User</th>
                <th className="px-3 py-2">Login</th>
                <th className="px-3 py-2">Duration</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">IP / location</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">
                    No session history
                  </td>
                </tr>
              ) : (
                history.map((session) => (
                  <tr key={session.id}>
                    <td className="px-3 py-2 align-top">
                      <strong className="block text-slate-900 dark:text-slate-100">{session.userName}</strong>
                      <small className="block text-xs text-slate-500 dark:text-slate-400">{session.userEmail}</small>
                    </td>
                    <td className="px-3 py-2 align-top text-slate-500 dark:text-slate-400">{formatTime(session.loginAt)}</td>
                    <td className="px-3 py-2 align-top text-slate-500 dark:text-slate-400">
                      {formatDuration(
                        new Date(session.logoutAt ?? session.lastSeenAt).getTime() - new Date(session.loginAt).getTime(),
                      )}
                    </td>
                    <td className="px-3 py-2 align-top">
                      <Badge variant={sessionVariant(session.status)}>{session.status.replace("_", " ")}</Badge>
                    </td>
                    <td className="px-3 py-2 align-top text-slate-500 dark:text-slate-400">
                      {session.ipAddress ?? "—"}
                      {session.location ? ` · ${session.location}` : ""}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel>
        <PanelHeader eyebrow="Last 100" title="Security audit trail" description="Authentication and session-security outcomes with actor and network context." />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <th className="px-3 py-2">When</th>
                <th className="px-3 py-2">Event</th>
                <th className="px-3 py-2">Outcome</th>
                <th className="px-3 py-2">User</th>
                <th className="px-3 py-2">IP</th>
                <th className="px-3 py-2">User agent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {securityEvents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-8 text-center text-slate-500 dark:text-slate-400">
                    No security events yet
                  </td>
                </tr>
              ) : (
                securityEvents.map((event) => (
                  <tr key={event.id}>
                    <td className="px-3 py-2 align-top text-slate-500 dark:text-slate-400">{formatTime(event.createdAt)}</td>
                    <td className="px-3 py-2 align-top text-slate-900 dark:text-slate-100">{formatEventLabel(event.event)}</td>
                    <td className="px-3 py-2 align-top">
                      <Badge variant={event.outcome === "SUCCESS" ? "success" : "danger"}>{event.outcome}</Badge>
                    </td>
                    <td className="px-3 py-2 align-top">
                      <strong className="block text-slate-900 dark:text-slate-100">{event.userName ?? event.email ?? "Unknown"}</strong>
                      <small className="block text-xs text-slate-500 dark:text-slate-400">
                        {event.userEmail ?? event.email ?? "No account matched"}
                      </small>
                    </td>
                    <td className="px-3 py-2 align-top text-slate-500 dark:text-slate-400">{event.ipAddress ?? "N/A"}</td>
                    <td className="px-3 py-2 align-top text-slate-500 dark:text-slate-400" title={event.userAgent ?? ""}>
                      {event.userAgent ?? "N/A"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
