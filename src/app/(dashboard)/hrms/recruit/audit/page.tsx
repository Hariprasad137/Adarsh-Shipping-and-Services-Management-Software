"use client";

import { useState, useEffect, useCallback } from "react";
import { Search } from "@carbon/icons-react";
import {
  OperationalDataTable,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";

type AuditEvent = {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorId: string | null;
  source: string | null;
  ipAddress: string | null;
  createdAt: string;
  actor?: { name: string; email: string | null } | null;
};

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

export default function RecruitAuditPage() {
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const load = useCallback(
    async (p = 1) => {
      setLoading(true);
      const params = new URLSearchParams({ page: String(p), pageSize: "50" });
      if (action) params.set("action", action);
      const res = await fetch(`/api/recruit/audit?${params}`);
      if (res.ok) {
        const data = await res.json();
        const items = data.data?.items ?? data.items ?? [];
        setEvents(p === 1 ? items : (prev) => [...prev, ...items]);
        setHasMore(data.data?.hasMore ?? false);
        setPage(p);
      }
      setLoading(false);
    },
    [action],
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const filtered = search
    ? events.filter(
        (e) =>
          e.action.toLowerCase().includes(search.toLowerCase()) ||
          e.entityType.toLowerCase().includes(search.toLowerCase()) ||
          e.actor?.name.toLowerCase().includes(search.toLowerCase()),
      )
    : events;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Recruit Audit Log
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Immutable log of all Recruit module mutations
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
            placeholder="Filter by action, type, or actor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className={selectClass}
        >
          <option value="">All Actions</option>
          <option value="recruit.job">Job events</option>
          <option value="recruit.candidate">Candidate events</option>
          <option value="recruit.application">Application events</option>
          <option value="recruit.offer">Offer events</option>
          <option value="recruit.screening">Screening events</option>
          <option value="recruit.interview">Interview events</option>
          <option value="recruit.settings">Settings changes</option>
        </select>
      </div>

      <OperationalDataTable>
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Action</OperationalTableHead>
                <OperationalTableHead>Entity</OperationalTableHead>
                <OperationalTableHead>Actor</OperationalTableHead>
                <OperationalTableHead>Source</OperationalTableHead>
                <OperationalTableHead>IP</OperationalTableHead>
                <OperationalTableHead>Timestamp</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {loading && events.length === 0 ? (
                <OperationalTableEmpty colSpan={6}>
                  Loading audit log...
                </OperationalTableEmpty>
              ) : filtered.length === 0 ? (
                <OperationalTableEmpty colSpan={6}>
                  No audit events found.
                </OperationalTableEmpty>
              ) : (
                filtered.map((e) => (
                  <tr key={e.id}>
                    <OperationalTableCell>
                      <span className="rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">
                        {e.action}
                      </span>
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        {e.entityType}
                      </span>
                      {e.entityId && (
                        <p className="mt-0.5 font-mono text-xs text-slate-400 dark:text-slate-500">
                          {e.entityId.slice(0, 8)}…
                        </p>
                      )}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {e.actor ? (
                        <>
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {e.actor.name}
                          </span>
                          {e.actor.email && (
                            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                              {e.actor.email}
                            </p>
                          )}
                        </>
                      ) : e.actorId ? (
                        <span className="font-mono text-xs">
                          {e.actorId.slice(0, 8)}…
                        </span>
                      ) : (
                        "—"
                      )}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {e.source ?? "—"}
                    </OperationalTableCell>
                    <OperationalTableCell className="font-mono text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                      {e.ipAddress ?? "—"}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {new Date(e.createdAt).toLocaleString()}
                    </OperationalTableCell>
                  </tr>
                ))
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      </OperationalDataTable>

      {hasMore && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => load(page + 1)}
            disabled={loading}
            className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60"
          >
            {loading ? "Loading..." : "Load more"}
          </button>
        </div>
      )}
    </div>
  );
}
