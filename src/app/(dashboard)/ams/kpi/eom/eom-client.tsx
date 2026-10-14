"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import {
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components";
import { computeEomAction, decideEomAction, publishEomAction } from "./actions";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

function Banner({ state }: { state: Result }) {
  if (!state) return null;
  return (
    <p className={state.ok
      ? "rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm"
      : "rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm"}>
      {state.ok ? state.message : state.error}
    </p>
  );
}

export function EomClient({
  periods,
  categories,
  awards,
}: {
  periods: { id: string; label: string; status: string }[];
  categories: { code: string; label: string; description: string | null; metric: string }[];
  awards: {
    id: string;
    category: string;
    period: string;
    employee: string;
    score: number;
    citation: string;
    status: string;
  }[];
}) {
  const [computeState, computeAction, computing] = useActionState<Result, FormData>(
    (_p, fd) => computeEomAction(fd),
    null,
  );
  const [decideState, decideAction] = useActionState<Result, FormData>(
    (_p, fd) => decideEomAction(fd),
    null,
  );
  const [pubState, pubAction] = useActionState<Result, FormData>(
    (_p, fd) => publishEomAction(fd),
    null,
  );

  return (
    <div className="space-y-6">
      <div className="rounded-lg border p-4 text-sm">
        <p className="font-medium mb-1">Categories</p>
        <ul className="list-disc pl-5 text-muted-foreground">
          {categories.map((c) => (
            <li key={c.code}>
              <strong>{c.label}</strong> — {c.description} <span className="text-xs">({c.metric})</span>
            </li>
          ))}
        </ul>
      </div>

      <form action={computeAction} className="flex flex-wrap items-end gap-3">
        <select
          name="periodId"
          required
          className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
        >
          {periods.map((p) => (
            <option key={p.id} value={p.id}>{p.label} ({p.status})</option>
          ))}
        </select>
        <Button type="submit" disabled={computing}>
          {computing ? "Computing…" : "Compute candidates"}
        </Button>
      </form>
      <Banner state={computeState} />
      <Banner state={decideState} />
      <Banner state={pubState} />

      <PerformanceTable>
        <PerformanceTableHeader>
          <PerformanceTableRow>
            <PerformanceTableHead>Category</PerformanceTableHead>
            <PerformanceTableHead>Period</PerformanceTableHead>
            <PerformanceTableHead>Employee</PerformanceTableHead>
            <PerformanceTableHead>Score</PerformanceTableHead>
            <PerformanceTableHead>Status</PerformanceTableHead>
            <PerformanceTableHead />
          </PerformanceTableRow>
        </PerformanceTableHeader>
        <PerformanceTableBody>
          {awards.map((a) => (
            <PerformanceTableRow key={a.id}>
              <PerformanceTableCell>{a.category}</PerformanceTableCell>
              <PerformanceTableCell>{a.period}</PerformanceTableCell>
              <PerformanceTableCell>
                {a.employee}
                <span className="block text-xs text-muted-foreground">{a.citation}</span>
              </PerformanceTableCell>
              <PerformanceTableCell>{a.score.toLocaleString("en-IN")}</PerformanceTableCell>
              <PerformanceTableCell>{a.status}</PerformanceTableCell>
              <PerformanceTableCell>
                <div className="flex gap-2">
                  {a.status === "CANDIDATE" && (
                    <>
                      <form action={decideAction} className="inline">
                        <input type="hidden" name="id" value={a.id} />
                        <input type="hidden" name="decision" value="APPROVED" />
                        <Button type="submit" size="sm" variant="outline">Approve</Button>
                      </form>
                      <form action={decideAction} className="inline">
                        <input type="hidden" name="id" value={a.id} />
                        <input type="hidden" name="decision" value="REJECTED" />
                        <Button type="submit" size="sm" variant="ghost">Reject</Button>
                      </form>
                    </>
                  )}
                  {a.status === "APPROVED" && (
                    <form action={pubAction} className="inline">
                      <input type="hidden" name="id" value={a.id} />
                      <Button type="submit" size="sm" variant="outline">Publish</Button>
                    </form>
                  )}
                  {a.status === "PUBLISHED" && <span className="text-xs text-emerald-600">Announced</span>}
                </div>
              </PerformanceTableCell>
            </PerformanceTableRow>
          ))}
          {awards.length === 0 && (
            <PerformanceTableRow>
              <PerformanceTableCell colSpan={6}>No awards yet — compute candidates for a scored period.</PerformanceTableCell>
            </PerformanceTableRow>
          )}
        </PerformanceTableBody>
      </PerformanceTable>
    </div>
  );
}
