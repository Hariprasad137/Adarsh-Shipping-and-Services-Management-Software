"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "@/modules/notifications/client";
import { LocationBadge, type LocationBadgeTone } from "./location-badge";
import { fetchJson } from "./shared";

type LocationException = {
  id: string;
  exceptionType: string;
  status: string;
  severity: string;
  description: string | null;
  employeeExplanation: string | null;
  createdAt: string;
  employee: { id: string; name: string; designation?: string | null } | null;
};

const STATUS_VARIANT: Record<string, LocationBadgeTone> = {
  OPEN: "danger",
  UNDER_REVIEW: "warning",
  EXPLANATION_REQUESTED: "warning",
  RESOLVED: "success",
  DISMISSED: "neutral",
};

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export function ExceptionsTab() {
  const [exceptions, setExceptions] = useState<LocationException[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchJson<LocationException[]>("/api/hrms/location-tracking/exceptions");
      setExceptions(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load exceptions");
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(load, 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  async function review(id: string, action: "REQUEST_EXPLANATION" | "RESOLVE" | "DISMISS") {
    try {
      await fetchJson(`/api/hrms/location-tracking/exceptions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      toast.success("Exception updated");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    }
  }

  if (error && !exceptions) {
    return (
      <div className={`${cardClass} p-10 flex flex-col items-center text-center gap-3`}>
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <button
          onClick={load}
          className="py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all"
        >
          Try again
        </button>
      </div>
    );
  }
  if (!exceptions) {
    return (
      <div className={`${cardClass} p-10 text-center text-sm text-slate-500 dark:text-slate-400`}>
        Loading tracking exceptions.
      </div>
    );
  }

  return (
    <div className={cardClass}>
      <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Exceptions Center</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          GPS, geofence, and route-deviation exceptions. Evidence is shown to authorised reviewers as signals only — never an automatic accusation.
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
              <th className="px-4 py-2.5">Employee</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Severity</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Raised</th>
              <th className="px-4 py-2.5">Explanation</th>
              <th className="px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {exceptions.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                  No tracking exceptions. This is where GPS failures, geofence breaches, and route deviations will surface for review.
                </td>
              </tr>
            ) : (
              exceptions.map((exc) => (
                <tr key={exc.id}>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{exc.employee?.name ?? "—"}</td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{exc.exceptionType.replace(/_/g, " ")}</td>
                  <td className="px-4 py-2.5">
                    <LocationBadge tone={exc.severity === "HIGH" ? "danger" : exc.severity === "MEDIUM" ? "warning" : "neutral"}>{exc.severity}</LocationBadge>
                  </td>
                  <td className="px-4 py-2.5">
                    <LocationBadge tone={STATUS_VARIANT[exc.status] ?? "neutral"}>{exc.status.replace(/_/g, " ")}</LocationBadge>
                  </td>
                  <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{new Date(exc.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{exc.employeeExplanation ?? "—"}</td>
                  <td className="px-4 py-2.5 min-w-44">
                    <div className="flex flex-col items-start gap-1.5">
                      {exc.status !== "RESOLVED" && exc.status !== "DISMISSED" ? (
                        <>
                          <button
                            className="whitespace-nowrap py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all"
                            onClick={() => review(exc.id, "REQUEST_EXPLANATION")}
                          >
                            Request explanation
                          </button>
                          <button
                            className="whitespace-nowrap py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all"
                            onClick={() => review(exc.id, "RESOLVE")}
                          >
                            Resolve
                          </button>
                          <button
                            className="whitespace-nowrap py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all"
                            onClick={() => review(exc.id, "DISMISS")}
                          >
                            Dismiss
                          </button>
                        </>
                      ) : (
                        "—"
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
