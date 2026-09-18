"use client";

import { NativeSelect } from "@/components/ui/native-select";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Search } from "@carbon/icons-react";
import {
  OperationalDataTable,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import { RECRUIT_APP_STAGES } from "@/modules/recruit/types";

type Application = {
  id: string;
  applicationNumber: string;
  stage: string;
  candidate: { fullName: string; email: string | null } | null;
  jobOpening: { title: string; requisitionNumber: string } | null;
  createdAt: string;
  updatedAt: string;
};

const NEUTRAL = "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700";
const INFO = "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/30 dark:text-sky-400 dark:border-sky-800";
const ACCENT = "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)";
const WARNING = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800";
const SUCCESS = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800";

const STAGE_COLORS: Record<string, string> = {
  NEW: NEUTRAL,
  SCREENING: INFO,
  PHONE_SCREEN: INFO,
  SHORTLISTED: ACCENT,
  ASSESSMENT: WARNING,
  INTERVIEW_1: WARNING,
  INTERVIEW_2: WARNING,
  INTERVIEW_3: WARNING,
  FINAL_INTERVIEW: WARNING,
  OFFER_APPROVAL: ACCENT,
  OFFER_EXTENDED: ACCENT,
  OFFER_ACCEPTED: SUCCESS,
  OFFER_DECLINED: WARNING,
  HIRED: SUCCESS,
  REJECTED: NEUTRAL,
  WITHDRAWN: NEUTRAL,
};

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: "1", pageSize: "50" });
    if (search) params.set("search", search);
    if (stage) params.set("stage", stage);
    const res = await fetch(`/api/recruit/applications?${params}`);
    if (res.ok) {
      const data = await res.json();
      setApplications(data.data?.items ?? data.items ?? []);
    }
    setLoading(false);
  }, [search, stage]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Applications
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          All applications across open roles
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-48 flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            placeholder="Search candidates or roles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputClass} pl-9`}
          />
        </div>
        <NativeSelect
          value={stage}
          onChange={(e) => setStage(e.target.value)}
          className={selectClass}
        >
          <option value="">All Stages</option>
          {RECRUIT_APP_STAGES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ")}
            </option>
          ))}
        </NativeSelect>
      </div>

      <OperationalDataTable>
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Candidate</OperationalTableHead>
                <OperationalTableHead>Role</OperationalTableHead>
                <OperationalTableHead>Ref #</OperationalTableHead>
                <OperationalTableHead>Stage</OperationalTableHead>
                <OperationalTableHead>Applied</OperationalTableHead>
                <OperationalTableHead>Updated</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <OperationalTableEmpty colSpan={6}>Loading...</OperationalTableEmpty>
              ) : applications.length === 0 ? (
                <OperationalTableEmpty colSpan={6}>
                  No applications yet.
                </OperationalTableEmpty>
              ) : (
                applications.map((app) => (
                  <tr key={app.id}>
                    <OperationalTableCell>
                      <Link
                        href={`/hrms/recruit/employer/applications/${app.id}`}
                        className="font-bold text-slate-800 dark:text-slate-100 hover:text-(--frappe-primary)"
                      >
                        {app.candidate?.fullName ?? "—"}
                      </Link>
                      {app.candidate?.email && (
                        <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                          {app.candidate.email}
                        </p>
                      )}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {app.jobOpening?.title ?? "—"}
                      {app.jobOpening?.requisitionNumber && (
                        <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                          {app.jobOpening.requisitionNumber}
                        </p>
                      )}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {app.applicationNumber}
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <span
                        className={`inline-flex rounded-lg border px-2 py-0.5 text-xs font-bold ${STAGE_COLORS[app.stage] ?? ""}`}
                      >
                        {app.stage.replace(/_/g, " ")}
                      </span>
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {new Date(app.createdAt).toLocaleDateString()}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {new Date(app.updatedAt).toLocaleDateString()}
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
