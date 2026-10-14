"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Add, Search } from "@carbon/icons-react";
import {
  OperationalDataTable,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";

type JobOpening = {
  id: string;
  requisitionNumber: string;
  title: string;
  department: string | null;
  location: string | null;
  status: string;
  applicationCount: number;
  createdAt: string;
};

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
  OPEN: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
  PAUSED: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
  CLOSED: "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
  CANCELLED: "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700",
  FILLED: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800",
};

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

export default function EmployerJobsPage() {
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: "1", pageSize: "50" });
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    const res = await fetch(`/api/recruit/jobs?${params}`);
    if (res.ok) {
      const data = await res.json();
      setJobs(data.data?.items ?? data.items ?? []);
    }
    setLoading(false);
  }, [search, status]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
            Job Openings
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Active requisitions and hiring pipeline
          </p>
        </div>
        <Link
          href="/hrms/recruit/employer/jobs/new"
          className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99]"
        >
          <Add size={16} />
          Post Job
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-48 flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            placeholder="Search job titles..."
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
          <option value="OPEN">Open</option>
          <option value="DRAFT">Draft</option>
          <option value="PAUSED">Paused</option>
          <option value="FILLED">Filled</option>
          <option value="CLOSED">Closed</option>
        </select>
      </div>

      <OperationalDataTable>
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Job / Req #</OperationalTableHead>
                <OperationalTableHead>Department</OperationalTableHead>
                <OperationalTableHead>Location</OperationalTableHead>
                <OperationalTableHead>Status</OperationalTableHead>
                <OperationalTableHead>Applications</OperationalTableHead>
                <OperationalTableHead>Posted</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <OperationalTableEmpty colSpan={6}>Loading...</OperationalTableEmpty>
              ) : jobs.length === 0 ? (
                <OperationalTableEmpty colSpan={6}>
                  No job openings found. Post your first role.
                </OperationalTableEmpty>
              ) : (
                jobs.map((job) => (
                  <tr key={job.id}>
                    <OperationalTableCell>
                      <Link
                        href={`/hrms/recruit/employer/jobs/${job.id}`}
                        className="font-bold text-slate-800 dark:text-slate-100 hover:text-(--frappe-primary)"
                      >
                        {job.title}
                      </Link>
                      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        {job.requisitionNumber}
                      </p>
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {job.department ?? "—"}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {job.location ?? "—"}
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <span
                        className={`inline-flex rounded-lg border px-2 py-0.5 text-xs font-bold ${STATUS_COLORS[job.status] ?? ""}`}
                      >
                        {job.status}
                      </span>
                    </OperationalTableCell>
                    <OperationalTableCell className="font-mono text-slate-500 dark:text-slate-400">
                      {job.applicationCount ?? 0}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {new Date(job.createdAt).toLocaleDateString()}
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
