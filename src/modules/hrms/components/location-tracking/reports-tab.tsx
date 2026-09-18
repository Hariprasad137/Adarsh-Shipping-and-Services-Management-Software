"use client";

import { useCallback, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { fetchJson } from "./shared";

const REPORTS = [
  { value: "daily-movement", label: "Daily Employee Movement" },
  { value: "customer-visits", label: "Customer Visits" },
  { value: "geofence-events", label: "Geofence Events" },
];

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const selectClass =
  "h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function ReportsTab() {
  const [report, setReport] = useState("daily-movement");
  const [date, setDate] = useState(todayIso());
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setError(null);
      setRows(null);
      const data = await fetchJson<{ rows: Record<string, unknown>[] }>(`/api/hrms/location-tracking/reports?report=${report}&date=${date}`);
      setRows(data.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load report");
    }
  }, [report, date]);

  useEffect(() => {
    const timeout = window.setTimeout(load, 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  const columns = rows && rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div className={cardClass}>
      <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Reports</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Daily Employee Movement, Customer Visits, and Geofence Events are implemented against real tracking data. Route Deviations, Territory Coverage, and Visit Completion-rate reports need territory/planned-route modeling not yet built (see Settings).
          </p>
        </div>
        <div className="flex gap-3">
          <div className="space-y-1">
            <label htmlFor="report-type" className="text-xs font-medium text-slate-700 dark:text-slate-300">Report</label>
            <select id="report-type" value={report} onChange={(e) => setReport(e.target.value)} className={selectClass}>
              {REPORTS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="report-date" className="text-xs font-medium text-slate-700 dark:text-slate-300">Date</label>
            <Input id="report-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} max={todayIso()} />
          </div>
        </div>
      </div>

      <div className="p-6">
        {error ? (
          <div className="flex flex-col items-center text-center gap-3 py-10">
            <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
            <button type="button" onClick={load} className="text-sm font-medium text-(--frappe-primary) hover:text-(--frappe-primary-hover)">
              Try again
            </button>
          </div>
        ) : rows === null ? (
          <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Loading report.</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                  {columns.map((c) => (
                    <th key={c} className="px-4 py-2.5">{c.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase())}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={Math.max(columns.length, 1)} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                      No data for this report and date.
                    </td>
                  </tr>
                ) : (
                  rows.map((row, idx) => (
                    <tr key={idx}>
                      {columns.map((c) => {
                        const v = row[c];
                        const display = v == null ? "—" : typeof v === "string" && /\d{4}-\d{2}-\d{2}T/.test(v) ? new Date(v).toLocaleString() : String(v);
                        return <td key={c} className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{display}</td>;
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
