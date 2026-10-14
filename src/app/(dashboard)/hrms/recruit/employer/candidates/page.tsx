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

type Candidate = {
  id: string;
  candidateNumber: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  currentTitle: string | null;
  currentCompany: string | null;
  createdAt: string;
};

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: "1", pageSize: "50" });
    if (search) params.set("search", search);
    const res = await fetch(`/api/recruit/candidates?${params}`);
    if (res.ok) {
      const data = await res.json();
      setCandidates(data.data?.items ?? data.items ?? []);
    }
    setLoading(false);
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
            Candidates
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Talent pool and candidate profiles
          </p>
        </div>
        <Link
          href="/hrms/recruit/employer/candidates/new"
          className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99]"
        >
          <Add size={16} />
          Add Candidate
        </Link>
      </div>

      <div className="relative max-w-sm">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          placeholder="Search by name, email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`${inputClass} pl-9`}
        />
      </div>

      <OperationalDataTable>
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Candidate</OperationalTableHead>
                <OperationalTableHead>Ref #</OperationalTableHead>
                <OperationalTableHead>Current Role</OperationalTableHead>
                <OperationalTableHead>Phone</OperationalTableHead>
                <OperationalTableHead>Added</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <OperationalTableEmpty colSpan={5}>Loading...</OperationalTableEmpty>
              ) : candidates.length === 0 ? (
                <OperationalTableEmpty colSpan={5}>
                  No candidates yet. Add your first candidate.
                </OperationalTableEmpty>
              ) : (
                candidates.map((c) => (
                  <tr key={c.id}>
                    <OperationalTableCell>
                      <Link
                        href={`/hrms/recruit/employer/candidates/${c.id}`}
                        className="font-bold text-slate-800 dark:text-slate-100 hover:text-(--frappe-primary)"
                      >
                        {c.fullName}
                      </Link>
                      {c.email && (
                        <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                          {c.email}
                        </p>
                      )}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {c.candidateNumber}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {c.currentTitle ?? "—"}
                      {c.currentCompany && (
                        <span className="text-slate-400 dark:text-slate-500"> · {c.currentCompany}</span>
                      )}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {c.phone ?? "—"}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {new Date(c.createdAt).toLocaleDateString()}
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
