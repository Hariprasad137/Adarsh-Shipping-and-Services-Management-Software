"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components/performance-workspace";
import {
  lockKpiPeriodAction,
  reopenKpiPeriodAction,
  runKpiPeriodAction,
} from "./actions";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Deterministic (UTC) — avoids SSR/client hydration mismatch on locale/timezone.
function fmtWhen(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${hh}:${mm} UTC`;
}

type Period = {
  id: string;
  year: number;
  month: number;
  status: string;
  lastRunAt: string | null;
  lockedAt: string | null;
  results: number;
};

function Banner({ state }: { state: Result }) {
  if (!state) return null;
  return (
    <p
      className={
        state.ok
          ? "rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm"
          : "rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm"
      }
    >
      {state.ok ? state.message : state.error}
    </p>
  );
}

export function PeriodsClient({
  defaultYear,
  defaultMonth,
  periods,
}: {
  defaultYear: number;
  defaultMonth: number;
  periods: Period[];
}) {
  const [runState, runAction, running] = useActionState<Result, FormData>(
    (_p, fd) => runKpiPeriodAction(fd),
    null,
  );
  const [lockState, lockAction, locking] = useActionState<Result, FormData>(
    (_p, fd) => lockKpiPeriodAction(fd),
    null,
  );
  const [reopenState, reopenAction, reopening] = useActionState<Result, FormData>(
    (_p, fd) => reopenKpiPeriodAction(fd),
    null,
  );
  const [reopenFor, setReopenFor] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <form action={runAction} className="flex flex-wrap items-end gap-3">
        <div>
          <Label>Year</Label>
          <Input name="year" type="number" defaultValue={defaultYear} min={2000} max={2100} className="mt-1.5 w-28" />
        </div>
        <div>
          <Label>Month</Label>
          <select name="month" defaultValue={defaultMonth} className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>{m}</option>
            ))}
          </select>
        </div>
        <Button type="submit" disabled={running}>
          {running ? "Running…" : "Run / recalculate"}
        </Button>
      </form>
      <Banner state={runState} />
      <Banner state={lockState} />
      <Banner state={reopenState} />

      <PerformanceTable>
        <PerformanceTableHeader>
          <PerformanceTableRow>
            <PerformanceTableHead>Period</PerformanceTableHead>
            <PerformanceTableHead>Status</PerformanceTableHead>
            <PerformanceTableHead>Results</PerformanceTableHead>
            <PerformanceTableHead>Last run</PerformanceTableHead>
            <PerformanceTableHead>Actions</PerformanceTableHead>
          </PerformanceTableRow>
        </PerformanceTableHeader>
        <PerformanceTableBody>
          {periods.length === 0 ? (
            <PerformanceTableRow>
              <PerformanceTableCell colSpan={5}>
                No periods yet — run one above.
              </PerformanceTableCell>
            </PerformanceTableRow>
          ) : (
            periods.map((p) => (
              <PerformanceTableRow key={p.id}>
                <PerformanceTableCell>
                  {MONTHS[p.month - 1]} {p.year}
                </PerformanceTableCell>
                <PerformanceTableCell>{p.status}</PerformanceTableCell>
                <PerformanceTableCell>{p.results}</PerformanceTableCell>
                <PerformanceTableCell>{fmtWhen(p.lastRunAt)}</PerformanceTableCell>
                <PerformanceTableCell>
                  {p.status === "LOCKED" ? (
                    reopenFor === p.id ? (
                      <form action={reopenAction} className="flex items-center gap-2">
                        <input type="hidden" name="periodId" value={p.id} />
                        <Input name="reason" placeholder="Reason (audited)" className="w-56" required />
                        <Button type="submit" size="sm" variant="destructive" disabled={reopening}>
                          Confirm reopen
                        </Button>
                        <Button type="button" size="sm" variant="ghost" onClick={() => setReopenFor(null)}>
                          Cancel
                        </Button>
                      </form>
                    ) : (
                      <Button type="button" size="sm" variant="outline" onClick={() => setReopenFor(p.id)}>
                        Reopen
                      </Button>
                    )
                  ) : (
                    <form action={lockAction} className="inline">
                      <input type="hidden" name="periodId" value={p.id} />
                      <Button type="submit" size="sm" variant="outline" disabled={locking}>
                        Lock
                      </Button>
                    </form>
                  )}
                </PerformanceTableCell>
              </PerformanceTableRow>
            ))
          )}
        </PerformanceTableBody>
      </PerformanceTable>
    </div>
  );
}
