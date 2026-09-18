"use client";

import { useState, useTransition } from "react";
import {
  CircleAlert,
  Laptop,
  LogOut,
  MonitorSmartphone,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  revokeAllOtherSessionsAction,
  revokeMySessionAction,
} from "./actions";

type SessionRow = {
  id: string;
  isCurrent: boolean;
  device: string;
  ipAddress: string;
  loginAt: string;
  lastSeenAt: string;
  expiresAt: string | null;
  rememberMe: boolean;
};

const sessionTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
});

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  return sessionTimeFormatter.format(new Date(iso));
}

function Badge({
  variant = "neutral",
  children,
}: {
  variant?: "neutral" | "accent" | "success";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
        variant === "accent" &&
          "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border border-(--frappe-primary-soft-border)",
        variant === "success" &&
          "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
        variant === "neutral" && "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
      )}
    >
      {children}
    </span>
  );
}

export function SecuritySessionsClient({ sessions }: { sessions: SessionRow[] }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const otherCount = sessions.filter((session) => !session.isCurrent).length;

  const revokeOne = (id: string) => {
    setError("");
    startTransition(async () => {
      const result = await revokeMySessionAction(id);
      if (!result.ok) setError(result.error);
    });
  };

  const revokeOthers = () => {
    setError("");
    startTransition(async () => {
      const result = await revokeAllOtherSessionsAction();
      if (!result.ok) setError(result.error);
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      {error ? (
        <div className="p-4 pb-0">
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-400"
          >
            <CircleAlert size={17} aria-hidden="true" />
            <span>{error}</span>
          </div>
        </div>
      ) : null}

      <header className="flex flex-wrap items-center justify-between gap-3 p-5 pb-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Signed-in devices
          </p>
          <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
            Active sessions
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {sessions.length} active {sessions.length === 1 ? "session" : "sessions"} ·{" "}
            {otherCount} on other devices
          </p>
        </div>
        <button
          type="button"
          onClick={revokeOthers}
          disabled={isPending || otherCount === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPending ? (
            <span className="size-3.5 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" aria-hidden="true" />
          ) : (
            <LogOut size={15} aria-hidden="true" />
          )}
          Log out other devices
        </button>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm" aria-label="Active account sessions">
          <thead>
            <tr className="border-t border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <th className="px-5 py-2.5 font-semibold">Device</th>
              <th className="px-5 py-2.5 font-semibold">IP address</th>
              <th className="px-5 py-2.5 font-semibold">Signed in</th>
              <th className="px-5 py-2.5 font-semibold">Last activity</th>
              <th className="px-5 py-2.5 font-semibold">Expires</th>
              <th className="px-5 py-2.5 font-semibold">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {sessions.map((session) => (
              <tr key={session.id}>
                <td className="px-5 py-3">
                  <span className="flex items-center gap-2.5">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                      <MonitorSmartphone size={16} aria-hidden="true" />
                    </span>
                    <span>
                      <b className="font-semibold text-slate-900 dark:text-slate-100">{session.device}</b>
                      <span className="ml-2 inline-flex gap-1.5 align-middle">
                        {session.isCurrent ? <Badge variant="accent">This device</Badge> : null}
                        {session.rememberMe ? <Badge variant="neutral">Remembered</Badge> : null}
                      </span>
                    </span>
                  </span>
                </td>
                <td className="px-5 py-3">
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{session.ipAddress}</span>
                </td>
                <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{formatTime(session.loginAt)}</td>
                <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{formatTime(session.lastSeenAt)}</td>
                <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{formatTime(session.expiresAt)}</td>
                <td className="px-5 py-3">
                  {session.isCurrent ? (
                    <Badge variant="success">
                      <ShieldCheck size={12} aria-hidden="true" />
                      Current
                    </Badge>
                  ) : (
                    <button
                      type="button"
                      onClick={() => revokeOne(session.id)}
                      disabled={isPending}
                      aria-label={`Revoke session for ${session.device}`}
                      className="inline-flex items-center rounded-lg border border-red-200 dark:border-red-900/60 px-2.5 py-1 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {sessions.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    <Laptop size={24} aria-hidden="true" />
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">No active sessions</h3>
                    <p>Your signed-in devices will appear here.</p>
                  </div>
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
