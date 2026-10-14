"use client";

import { useCallback, useEffect, useState } from "react";
import { Navigation, PhoneCall, Truck } from "lucide-react";
import { LocationBadge } from "./location-badge";
import { ageSecondsOf, fetchJson, freshnessBadgeVariant, freshnessLabel, mapsLink, type LatestLocationRow } from "./shared";

type Visit = { id: string; userId: string; status: string; crmAccountId: string; account: { name: string } | null; arrivalAt: string | null };

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

function journeyState(row: LatestLocationRow, activeVisit?: Visit) {
  if (row.freshness === "OFFLINE") return "Offline";
  if (row.freshness === "STALE") return "GPS Stale";
  if (activeVisit?.status === "IN_PROGRESS") return "Visit In Progress";
  if (activeVisit) return "At Customer";
  const speed = row.latestPoint?.speed ?? 0;
  return speed > 1 ? "Travelling" : "Available";
}

export function LiveSalesTab() {
  const [employees, setEmployees] = useState<LatestLocationRow[] | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [overview, visitData] = await Promise.all([
        fetchJson<{ employees: LatestLocationRow[] }>("/api/hrms/location-tracking/overview"),
        fetchJson<{ visits: Visit[] }>("/api/hrms/location-tracking/visits?status=IN_PROGRESS"),
      ]);
      setEmployees(overview.employees.filter((e) => e.onDutyRequestId));
      setVisits(visitData.visits);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load live sales data");
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(load, 0);
    const interval = window.setInterval(load, 30000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [load]);

  if (error && !employees) {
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
  if (!employees) {
    return (
      <div className={`${cardClass} p-10 text-center text-sm text-slate-500 dark:text-slate-400`}>
        Loading live field & sales tracking.
      </div>
    );
  }

  const visitByUser = new Map(visits.map((v) => [v.userId, v]));

  return (
    <div className={cardClass}>
      <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Live Sales</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          High-frequency tracking for employees currently on an active field/on-duty assignment. Distinct from the standard Employee Tracker — this view only shows employees mid-journey.
        </p>
      </div>
      {employees.length === 0 ? (
        <div className="p-6">
          <div className="rounded-lg bg-(--frappe-primary-soft) px-3 py-2 text-xs text-(--frappe-primary-strong)">
            No active field or sales journeys right now. This view populates once an employee starts an on-duty trip.
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                <th className="px-4 py-2.5">Employee</th>
                <th className="px-4 py-2.5">Journey state</th>
                <th className="px-4 py-2.5">Freshness</th>
                <th className="px-4 py-2.5">Customer</th>
                <th className="px-4 py-2.5">Coordinates</th>
                <th className="px-4 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {employees.map((row) => {
                const visit = visitByUser.get(row.userId);
                const ageSeconds = ageSecondsOf(row.latestPoint?.timestamp);
                return (
                  <tr key={row.userId}>
                    <td className="px-4 py-2.5">
                      <div className="space-y-0.5">
                        <p className="font-medium text-slate-800 dark:text-slate-100">{row.user?.name ?? "Unknown"}</p>
                        {row.user?.designation ? (
                          <p className="text-xs text-slate-500 dark:text-slate-400">{row.user.designation}</p>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Truck className="size-4" aria-hidden="true" />
                        {journeyState(row, visit)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <LocationBadge tone={freshnessBadgeVariant(row.freshness)}>{freshnessLabel(row.freshness, ageSeconds)}</LocationBadge>
                    </td>
                    <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{visit?.account?.name ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      {row.latestPoint ? (
                        <a href={mapsLink(row.latestPoint.latitude, row.latestPoint.longitude)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-(--frappe-primary) hover:underline">
                          <Navigation className="size-3.5" aria-hidden="true" />
                          Open in maps
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 text-sm text-slate-400" title="Employee contact number is not yet part of the tracking data model">
                        <PhoneCall className="size-3.5" aria-hidden="true" />
                        Not available
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
