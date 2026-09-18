"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, MapPin, Route as RouteIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { LocationBadge } from "./location-badge";
import { ageSecondsOf, fetchJson, freshnessBadgeVariant, freshnessLabel, mapsLink, type LatestLocationRow } from "./shared";

type RoutePoint = { latitude: number; longitude: number; timestamp: string; accuracy?: number | null; speed?: number | null };
type RouteData = {
  date: string;
  userId: string;
  points: RoutePoint[];
  rawPointCount: number;
  filteredPointCount: number;
  start: RoutePoint | null;
  end: RoutePoint | null;
  geofenceEvents: Array<{ id: string; eventType: string; occurredAt: string; geofence: { name: string; type: string } }>;
  visits: Array<{ id: string; status: string; arrivalAt: string | null; durationMinutes: number | null }>;
  gaps: Array<{ fromTimestamp: string; toTimestamp: string; minutes: number }>;
  summary: { distanceKm: number; totalTrackedMinutes: number; customerMinutes: number; stopCount: number; visitCount: number };
};

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

type DirectoryUser = { id: string; name: string; designation?: string | null };

function SummaryTile({ icon, label, value, detail }: { icon?: React.ReactNode; label: string; value: string; detail: string }) {
  return (
    <div className={`${cardClass} p-4`}>
      <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
        {icon}
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
    </div>
  );
}

export function EmployeeTrackerTab({ initialUserId }: { initialUserId?: string | null }) {
  const [employees, setEmployees] = useState<LatestLocationRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<string | null>(initialUserId ?? null);
  const [date, setDate] = useState(todayIso());
  const [route, setRoute] = useState<RouteData | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [scrubIndex, setScrubIndex] = useState(0);

  // The employee list is the full active directory (searchable by name/designation/branch/department
  // server-side), not just employees currently mid-tracking-session — otherwise the picker is empty
  // whenever nobody happens to be checked in right now, which reads as "search is broken".
  const loadEmployees = useCallback(async (search: string) => {
    try {
      setError(null);
      const [directory, overview] = await Promise.all([
        fetchJson<DirectoryUser[]>(`/api/hrms/employees?active=true${search ? `&search=${encodeURIComponent(search)}` : ""}`),
        fetchJson<{ employees: LatestLocationRow[] }>("/api/hrms/location-tracking/overview"),
      ]);
      const liveByUserId = new Map(overview.employees.map((e) => [e.userId, e]));
      const merged: LatestLocationRow[] = directory.map((u) => {
        const live = liveByUserId.get(u.id);
        return (
          live ?? {
            userId: u.id,
            user: { id: u.id, name: u.name, designation: u.designation ?? null },
            trackingSessionId: "",
            onDutyRequestId: null,
            intervalMinutes: 0,
            latestPoint: null,
            freshness: "OFFLINE",
          }
        );
      });
      setEmployees(merged);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load employees");
    }
  }, []);

  // Debounced: re-queries the directory as the user types, server-side (name/designation/branch/department).
  useEffect(() => {
    const timeout = window.setTimeout(() => loadEmployees(query), query ? 300 : 0);
    return () => window.clearTimeout(timeout);
  }, [loadEmployees, query]);

  const loadRoute = useCallback(async (userId: string, forDate: string) => {
    setRouteLoading(true);
    try {
      const data = await fetchJson<RouteData>(`/api/hrms/location-tracking/routes?userId=${userId}&date=${forDate}`);
      setRoute(data);
      setScrubIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load route");
    } finally {
      setRouteLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedUserId) return;
    const timeout = window.setTimeout(() => loadRoute(selectedUserId, date), 0);
    return () => window.clearTimeout(timeout);
  }, [selectedUserId, date, loadRoute]);

  if (error && !employees) {
    return (
      <div className={`${cardClass} p-10 flex flex-col items-center text-center gap-3`}>
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <button type="button" onClick={() => loadEmployees(query)} className="text-sm font-medium text-(--frappe-primary) hover:text-(--frappe-primary-hover)">
          Try again
        </button>
      </div>
    );
  }
  if (!employees) {
    return (
      <div className={`${cardClass} p-10 text-center text-sm text-slate-500 dark:text-slate-400`}>
        Loading the employee tracker.
      </div>
    );
  }

  const scrubPoint = route?.points[scrubIndex] ?? null;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[380px_1fr]">
      <div className={`${cardClass} p-5`}>
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Employees</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Search and select an employee to view their tracking timeline.</p>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="tracker-search" className="text-sm font-medium text-slate-700 dark:text-slate-300">Search</label>
          <Input id="tracker-search" placeholder="Search by name" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="mt-3 flex max-h-[520px] flex-col gap-1 overflow-y-auto">
          {employees.length === 0 ? (
            <p className="p-3 text-sm text-slate-500 dark:text-slate-400">No employees match.</p>
          ) : (
            employees.map((row) => {
              const ageSeconds = ageSecondsOf(row.latestPoint?.timestamp);
              const active = row.userId === selectedUserId;
              return (
                <button
                  key={row.userId}
                  type="button"
                  onClick={() => setSelectedUserId(row.userId)}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                    active ? "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft)" : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  }`}
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 dark:text-slate-100 truncate">{row.user?.name ?? "Unknown"}</p>
                    {row.user?.designation ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{row.user.designation}</p>
                    ) : null}
                  </div>
                  <LocationBadge tone={freshnessBadgeVariant(row.freshness)}>{freshnessLabel(row.freshness, ageSeconds)}</LocationBadge>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className={`${cardClass} p-5`}>
        {!selectedUserId ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-12 text-center text-slate-500 dark:text-slate-400">
            <RouteIcon className="size-8" aria-hidden="true" />
            <p>Select an employee to view their location timeline and route.</p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Timeline & route</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Chronological tracking events for the selected date. GPS noise (poor accuracy, impossible jumps) is filtered before distance is computed.
                </p>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="tracker-date" className="text-sm font-medium text-slate-700 dark:text-slate-300">Date</label>
                <Input id="tracker-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} max={todayIso()} />
              </div>
            </div>

            {routeLoading ? (
              <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Loading route history.</div>
            ) : !route || route.points.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                <MapPin aria-hidden="true" />
                <p>No location points captured for this employee on {date}.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <section className="grid grid-cols-1 sm:grid-cols-3 gap-3" aria-label="Route summary">
                  <SummaryTile icon={<RouteIcon className="size-4" aria-hidden="true" />} label="Distance travelled" value={`${route.summary.distanceKm} km`} detail={`${route.filteredPointCount} of ${route.rawPointCount} points used (noise filtered)`} />
                  <SummaryTile icon={<CalendarDays className="size-4" aria-hidden="true" />} label="Tracked span" value={`${route.summary.totalTrackedMinutes} min`} detail={`${route.summary.stopCount} gap(s) over 20 min`} />
                  <SummaryTile label="Customer time" value={`${route.summary.customerMinutes} min`} detail={`${route.summary.visitCount} visit(s)`} />
                </section>

                <div>
                  <p className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-100">Play route</p>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(route.points.length - 1, 0)}
                    value={scrubIndex}
                    onChange={(e) => setScrubIndex(Number(e.target.value))}
                    className="w-full accent-(--frappe-primary)"
                    aria-label="Route timeline scrubber"
                  />
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{route.start ? new Date(route.start.timestamp).toLocaleTimeString() : "—"}</span>
                    {scrubPoint ? (
                      <a href={mapsLink(scrubPoint.latitude, scrubPoint.longitude)} target="_blank" rel="noreferrer" className="text-(--frappe-primary) hover:underline">
                        {new Date(scrubPoint.timestamp).toLocaleTimeString()} · {scrubPoint.latitude.toFixed(4)}, {scrubPoint.longitude.toFixed(4)}
                      </a>
                    ) : null}
                    <span>{route.end ? new Date(route.end.timestamp).toLocaleTimeString() : "—"}</span>
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-sm font-medium text-slate-800 dark:text-slate-100">Events</p>
                  <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                          <th className="px-4 py-2.5">Time</th>
                          <th className="px-4 py-2.5">Event</th>
                          <th className="px-4 py-2.5">Detail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {[
                          ...route.geofenceEvents.map((e) => ({ time: e.occurredAt, label: `${e.eventType === "ENTERED" ? "Entered" : "Exited"} ${e.geofence.name}`, detail: e.geofence.type })),
                          ...route.visits.map((v) => ({ time: v.arrivalAt ?? "", label: `Visit ${v.status.toLowerCase()}`, detail: v.durationMinutes != null ? `${v.durationMinutes} min` : "—" })),
                          ...route.gaps.map((g) => ({ time: g.fromTimestamp, label: "Tracking gap", detail: `${g.minutes} min without a fix` })),
                        ]
                          .filter((e) => e.time)
                          .sort((a, b) => new Date(a.time).getTime() - new Date(b.time).getTime())
                          .map((e, idx) => (
                            <tr key={idx}>
                              <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{new Date(e.time).toLocaleTimeString()}</td>
                              <td className="px-4 py-2.5 text-slate-800 dark:text-slate-100">{e.label}</td>
                              <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{e.detail}</td>
                            </tr>
                          ))}
                        {route.geofenceEvents.length === 0 && route.visits.length === 0 && route.gaps.length === 0 ? (
                          <tr>
                            <td colSpan={3} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                              No geofence, visit, or gap events for this day.
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
