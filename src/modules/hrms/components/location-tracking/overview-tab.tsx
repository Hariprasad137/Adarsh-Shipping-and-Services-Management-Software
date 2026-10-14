"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AlertTriangle, LocateFixed, MapPin, RadioTower, Users } from "lucide-react";
import { LocationBadge } from "./location-badge";
import { ageSecondsOf, fetchJson, freshnessBadgeVariant, freshnessLabel, mapsLink, type LatestLocationRow } from "./shared";

const EmployeeMap = dynamic(() => import("./employee-map").then((m) => m.EmployeeMap), { ssr: false });

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

type OverviewData = {
  kpis: {
    trackingNow: number;
    checkedIn: number;
    locationAvailable: number;
    gpsOffline: number;
    gpsStale: number;
    activeFieldEmployees: number;
    activeSalesExecutives: number;
    customerVisitsToday: number;
    activeVisitsNow: number;
    trackingExceptions: number;
    unresolvedAlerts: number;
  };
  employees: LatestLocationRow[];
};

function KpiTile({
  icon,
  label,
  value,
  detail,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail: string;
  onClick?: () => void;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`${cardClass} p-4 text-left ${onClick ? "hover:border-(--frappe-primary-soft-border) transition-colors cursor-pointer" : ""}`}
    >
      <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
        {icon}
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
    </Tag>
  );
}

export function OverviewTab({ onSelectEmployee }: { onSelectEmployee?: (userId: string) => void }) {
  const [data, setData] = useState<OverviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drill, setDrill] = useState<string | null>(null);
  const esRef = useRef<EventSource | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      const result = await fetchJson<OverviewData>("/api/hrms/location-tracking/overview");
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overview");
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(load, 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  // Live updates via SSE — falls back gracefully since load() already ran once.
  useEffect(() => {
    const es = new EventSource("/api/hrms/location-tracking/live");
    esRef.current = es;
    es.addEventListener("locations:update", (evt) => {
      try {
        const payload = JSON.parse((evt as MessageEvent).data);
        setData((prev) => (prev ? { ...prev, employees: payload.employees } : prev));
      } catch {
        // ignore malformed frame
      }
    });
    es.onerror = () => {
      // EventSource auto-reconnects; nothing to do here besides letting the periodic load() below cover gaps.
    };
    return () => es.close();
  }, []);

  if (error && !data) {
    return (
      <div className={`${cardClass} p-10 flex flex-col items-center text-center gap-3`}>
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <button onClick={load} className="py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all">
          Try again
        </button>
      </div>
    );
  }
  if (!data) {
    return (
      <div className={`${cardClass} p-10 text-center text-sm text-slate-500 dark:text-slate-400`}>
        Loading the field-tracking command center.
      </div>
    );
  }

  const { kpis } = data;
  const rows = drill
    ? data.employees.filter((e) => {
        if (drill === "offline") return e.freshness === "OFFLINE";
        if (drill === "stale") return e.freshness === "STALE";
        if (drill === "available") return e.freshness === "LIVE" || e.freshness === "RECENT";
        return true;
      })
    : data.employees;

  return (
    <div className="flex flex-col gap-4">
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3" aria-label="Location tracking KPIs">
        <KpiTile icon={<Users className="size-4" aria-hidden="true" />} label="Employees Tracking Now" value={kpis.trackingNow} detail={`${kpis.checkedIn} checked in today`} />
        <KpiTile icon={<LocateFixed className="size-4" aria-hidden="true" />} label="Location Available" value={kpis.locationAvailable} detail="Live or recent signal" onClick={() => setDrill("available")} />
        <KpiTile icon={<RadioTower className="size-4" aria-hidden="true" />} label="GPS Stale" value={kpis.gpsStale} detail="10–30 min since last fix" onClick={() => setDrill("stale")} />
        <KpiTile icon={<AlertTriangle className="size-4" aria-hidden="true" />} label="GPS Offline" value={kpis.gpsOffline} detail="No fix in 30+ min" onClick={() => setDrill("offline")} />
        <KpiTile icon={<MapPin className="size-4" aria-hidden="true" />} label="Active Field Employees" value={kpis.activeFieldEmployees} detail="On-duty right now" />
        <KpiTile icon={<MapPin className="size-4" aria-hidden="true" />} label="Customer Visits Today" value={kpis.customerVisitsToday} detail={`${kpis.activeVisitsNow} in progress now`} />
        <KpiTile icon={<AlertTriangle className="size-4" aria-hidden="true" />} label="Tracking Exceptions" value={kpis.trackingExceptions} detail={`${kpis.unresolvedAlerts} device/GPS alerts open`} />
      </section>

      <div className={cardClass}>
        <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Live workforce map</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Marker colour = freshness (green live, blue recent, amber stale, grey offline) — updates over the live SSE feed. Click a marker to open that employee&apos;s timeline.
            </p>
          </div>
          <div className="flex gap-2">
            {drill ? (
              <button onClick={() => setDrill(null)} className="py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all">
                Clear filter
              </button>
            ) : null}
            <button onClick={load} className="py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all">
              Refresh
            </button>
          </div>
        </div>

        <div className="p-6 pb-0">
          <EmployeeMap employees={rows} onSelect={onSelectEmployee} />
        </div>

        <div className="overflow-x-auto p-6">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                <th className="px-4 py-2.5">Employee</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Last updated</th>
                <th className="px-4 py-2.5">Coordinates</th>
                <th className="px-4 py-2.5">Speed</th>
                <th className="px-4 py-2.5">Battery</th>
                <th className="px-4 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                    {drill ? "No employees match this filter right now." : "No employees are currently tracking. Tracking starts when an employee checks in or begins an on-duty/field assignment."}
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const ageSeconds = ageSecondsOf(row.latestPoint?.timestamp);
                  return (
                    <tr key={row.userId}>
                      <td className="px-4 py-2.5">
                        <div className="space-y-0.5">
                          <p className="font-medium text-slate-800 dark:text-slate-100">{row.user?.name ?? "Unknown employee"}</p>
                          {row.user?.designation ? (
                            <p className="text-xs text-slate-500 dark:text-slate-400">{row.user.designation}</p>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        <LocationBadge tone={freshnessBadgeVariant(row.freshness)}>{freshnessLabel(row.freshness, ageSeconds)}</LocationBadge>
                      </td>
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{row.latestPoint ? new Date(row.latestPoint.timestamp).toLocaleTimeString() : "—"}</td>
                      <td className="px-4 py-2.5">
                        {row.latestPoint ? (
                          <a href={mapsLink(row.latestPoint.latitude, row.latestPoint.longitude)} target="_blank" rel="noreferrer" className="text-(--frappe-primary) hover:underline">
                            {row.latestPoint.latitude.toFixed(4)}, {row.latestPoint.longitude.toFixed(4)}
                          </a>
                        ) : (
                          "No coordinate captured"
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{row.latestPoint?.speed != null ? `${(row.latestPoint.speed * 3.6).toFixed(0)} km/h` : "—"}</td>
                      <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{row.latestPoint?.batteryLevel != null ? `${Math.round(row.latestPoint.batteryLevel)}%` : "—"}</td>
                      <td className="px-4 py-2.5">
                        <button onClick={() => onSelectEmployee?.(row.userId)} className="py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all">
                          View timeline
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
