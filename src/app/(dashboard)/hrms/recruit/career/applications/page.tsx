"use client";

import { useState, useEffect, useCallback } from "react";
import { Add, Search } from "@carbon/icons-react";
import {
  OperationalDataTable,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";

type JsApp = {
  id: string;
  jobTitle: string;
  company: string;
  privateStatus: string;
  source: string | null;
  appliedAt: string;
  lastActivityAt: string | null;
};

const NEUTRAL = "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700";
const INFO = "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/30 dark:text-sky-400 dark:border-sky-800";
const ACCENT = "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)";
const WARNING = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800";
const SUCCESS = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800";

const STATUS_COLORS: Record<string, string> = {
  APPLIED: INFO,
  UNDER_REVIEW: WARNING,
  SHORTLISTED: ACCENT,
  INTERVIEWING: ACCENT,
  OFFER: SUCCESS,
  REJECTED: NEUTRAL,
  WITHDRAWN: NEUTRAL,
  ACCEPTED: SUCCESS,
  GHOSTED: NEUTRAL,
};

const cardClass =
  "rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const primaryBtnClass =
  "inline-flex items-center gap-1.5 py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

const secondaryBtnClass =
  "py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
      {children}
    </label>
  );
}

export default function CareerApplicationsPage() {
  const [apps, setApps] = useState<JsApp[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({
    jobTitle: "",
    company: "",
    source: "",
    applicationUrl: "",
  });
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: "1", pageSize: "50" });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    const res = await fetch(`/api/recruit/jobseeker/applications?${params}`);
    if (res.ok) {
      const data = await res.json();
      setApps(data.data?.items ?? data.items ?? []);
    }
    setLoading(false);
  }, [search, status]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    const res = await fetch("/api/recruit/jobseeker/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(addForm),
    });
    if (res.ok) {
      setShowAdd(false);
      setAddForm({ jobTitle: "", company: "", source: "", applicationUrl: "" });
      load();
    }
    setAdding(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
            My Applications
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track every job you have applied for — private to you
          </p>
        </div>
        <button type="button" onClick={() => setShowAdd(!showAdd)} className={primaryBtnClass}>
          <Add size={16} />
          Log Application
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className={`space-y-3 p-5 ${cardClass}`}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Log New Application</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Job Title *</FieldLabel>
              <input
                required
                value={addForm.jobTitle}
                onChange={(e) =>
                  setAddForm((f) => ({ ...f, jobTitle: e.target.value }))
                }
                className={inputClass}
                placeholder="e.g. Marketing Manager"
              />
            </div>
            <div>
              <FieldLabel>Company *</FieldLabel>
              <input
                required
                value={addForm.company}
                onChange={(e) =>
                  setAddForm((f) => ({ ...f, company: e.target.value }))
                }
                className={inputClass}
                placeholder="e.g. Acme Corp"
              />
            </div>
            <div>
              <FieldLabel>Source</FieldLabel>
              <input
                value={addForm.source}
                onChange={(e) =>
                  setAddForm((f) => ({ ...f, source: e.target.value }))
                }
                className={inputClass}
                placeholder="LinkedIn, referral, etc."
              />
            </div>
            <div>
              <FieldLabel>Application URL</FieldLabel>
              <input
                type="url"
                value={addForm.applicationUrl}
                onChange={(e) =>
                  setAddForm((f) => ({ ...f, applicationUrl: e.target.value }))
                }
                className={inputClass}
                placeholder="https://..."
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={adding} className={primaryBtnClass}>
              {adding ? "Saving..." : "Save"}
            </button>
            <button type="button" onClick={() => setShowAdd(false)} className={secondaryBtnClass}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-48 flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            placeholder="Search by job or company..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={selectClass}
        >
          <option value="">All Statuses</option>
          {Object.keys(STATUS_COLORS).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <OperationalDataTable>
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Job</OperationalTableHead>
                <OperationalTableHead>Company</OperationalTableHead>
                <OperationalTableHead>Status</OperationalTableHead>
                <OperationalTableHead>Source</OperationalTableHead>
                <OperationalTableHead>Applied</OperationalTableHead>
                <OperationalTableHead>Last Activity</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <OperationalTableEmpty colSpan={6}>Loading...</OperationalTableEmpty>
              ) : apps.length === 0 ? (
                <OperationalTableEmpty colSpan={6}>
                  No applications logged yet.
                </OperationalTableEmpty>
              ) : (
                apps.map((app) => (
                  <tr key={app.id}>
                    <OperationalTableCell>
                      <span className="font-bold text-slate-800 dark:text-slate-100">
                        {app.jobTitle}
                      </span>
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {app.company}
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <span
                        className={`inline-flex rounded-lg border px-2 py-0.5 text-xs font-bold ${STATUS_COLORS[app.privateStatus] ?? ""}`}
                      >
                        {app.privateStatus}
                      </span>
                    </OperationalTableCell>
                    <OperationalTableCell className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {app.source ?? "—"}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {new Date(app.appliedAt).toLocaleDateString()}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {app.lastActivityAt
                        ? new Date(app.lastActivityAt).toLocaleDateString()
                        : "—"}
                    </OperationalTableCell>
                  </tr>
                ))
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      </OperationalDataTable>
    </div>
  );
}
