"use client";

import { useState, useEffect, useCallback } from "react";
import { Search, Bookmark, Close } from "@carbon/icons-react";
import {
  OperationalDataTable,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";

type Listing = {
  id: string;
  title: string;
  company: string;
  location: string | null;
  workplaceType: string | null;
  employmentType: string | null;
  source: string;
  canonicalUrl: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  savedAt: string | null;
  postedAt: string | null;
};

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

export default function JobSearchPage() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionPending, setActionPending] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: "1", pageSize: "50" });
    if (search) params.set("search", search);
    const res = await fetch(`/api/recruit/jobseeker/listings?${params}`);
    if (res.ok) {
      const data = await res.json();
      setListings(data.data?.items ?? data.items ?? []);
    }
    setLoading(false);
  }, [search]);

  useEffect(() => {
    load();
  }, [load]);

  const dismiss = async (id: string) => {
    setActionPending(id);
    await fetch(`/api/recruit/jobseeker/listings?action=dismiss`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId: id }),
    });
    setListings((l) => l.filter((x) => x.id !== id));
    setActionPending(null);
  };

  const save = async (id: string) => {
    setActionPending(id);
    await fetch(`/api/recruit/jobseeker/listings?action=save`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingId: id }),
    });
    setListings((l) =>
      l.map((x) =>
        x.id === id ? { ...x, savedAt: new Date().toISOString() } : x,
      ),
    );
    setActionPending(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
            Job Search
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Matched and discovered job listings — private to you
          </p>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search
          size={16}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          type="search"
          placeholder="Search job titles, companies..."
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
                <OperationalTableHead>Job</OperationalTableHead>
                <OperationalTableHead>Company</OperationalTableHead>
                <OperationalTableHead>Location</OperationalTableHead>
                <OperationalTableHead>Type</OperationalTableHead>
                <OperationalTableHead>Source</OperationalTableHead>
                <OperationalTableHead>Actions</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <OperationalTableEmpty colSpan={6}>Loading...</OperationalTableEmpty>
              ) : listings.length === 0 ? (
                <OperationalTableEmpty colSpan={6}>
                  No jobs found. Update your career profile to get matched.
                </OperationalTableEmpty>
              ) : (
                listings.map((l) => (
                  <tr key={l.id}>
                    <OperationalTableCell>
                      {l.canonicalUrl ? (
                        <a
                          href={l.canonicalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-bold text-slate-800 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400"
                        >
                          {l.title}
                        </a>
                      ) : (
                        <span className="font-bold text-slate-800 dark:text-slate-100">
                          {l.title}
                        </span>
                      )}
                      {l.salaryMin && (
                        <p className="mt-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                          {l.salaryMin.toLocaleString()} –{" "}
                          {l.salaryMax?.toLocaleString() ?? "?"}
                        </p>
                      )}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {l.company}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {l.location ?? "—"}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {l.workplaceType ?? l.employmentType ?? "—"}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {l.source}
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => save(l.id)}
                          disabled={!!actionPending || !!l.savedAt}
                          title={l.savedAt ? "Saved" : "Save job"}
                          className={`rounded-lg p-1.5 transition disabled:cursor-not-allowed disabled:opacity-60 ${l.savedAt ? "text-sky-600 dark:text-sky-400" : "text-slate-400 hover:text-sky-600 dark:hover:text-sky-400"}`}
                        >
                          <Bookmark size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => dismiss(l.id)}
                          disabled={!!actionPending}
                          title="Dismiss"
                          className="rounded-lg p-1.5 text-slate-400 transition hover:text-amber-600 dark:hover:text-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Close size={16} />
                        </button>
                      </div>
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
