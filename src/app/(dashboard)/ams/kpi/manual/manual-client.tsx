"use client";

import { useActionState } from "react";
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
  decideManualEntryAction,
  submitManualEntryAction,
} from "./actions";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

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

export function ManualClient({
  canEvaluate,
  canDecide,
  periods,
  employees,
  definitions,
  entries,
}: {
  canEvaluate: boolean;
  canDecide: boolean;
  periods: { id: string; year: number; month: number; status: string }[];
  employees: { id: string; name: string }[];
  definitions: { id: string; code: string; name: string }[];
  entries: {
    id: string;
    kind: string;
    employeeName: string;
    proposedValue: number;
    originalValue: number | null;
    reason: string;
    status: string;
    submitterRole: string;
    createdAt: string;
  }[];
}) {
  const [submitState, submitAction, submitting] = useActionState<Result, FormData>(
    (_p, fd) => submitManualEntryAction(fd),
    null,
  );
  const [decideState, decideAction] = useActionState<Result, FormData>(
    (_p, fd) => decideManualEntryAction(fd),
    null,
  );

  return (
    <div className="space-y-8">
      {canEvaluate && (
        <form action={submitAction} className="grid gap-4 rounded-lg border p-4 md:grid-cols-3">
          <div>
            <Label>Period</Label>
            <select name="periodId" required className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              {periods.map((p) => (
                <option key={p.id} value={p.id}>{MONTHS[p.month - 1]} {p.year} ({p.status})</option>
              ))}
            </select>
          </div>
          <div>
            <Label>Employee</Label>
            <select name="employeeId" required className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <Label>Kind</Label>
            <select name="kind" defaultValue="MANUAL_KPI_SCORE" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              <option value="MANUAL_KPI_SCORE">Manual KPI score</option>
              <option value="OVERRIDE">Override an automatic score</option>
              <option value="ADJUSTMENT">Signed adjustment</option>
            </select>
          </div>
          <div>
            <Label>KPI (for score / override)</Label>
            <select name="kpiDefinitionId" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              <option value="">—</option>
              {definitions.map((d) => <option key={d.id} value={d.id}>{d.code} — {d.name}</option>)}
            </select>
          </div>
          <div>
            <Label>Points</Label>
            <Input name="proposedValue" type="number" required className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div>
            <Label>Your role</Label>
            <select name="submitterRole" defaultValue="MANAGER" className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
              <option value="MANAGER">Manager</option>
              <option value="TL">Team Leader</option>
              <option value="HR">HR</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <Label>Reason (mandatory, audited)</Label>
            <Input name="reason" required minLength={8} className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100" />
          </div>
          <div className="md:col-span-3">
            <Button type="submit" disabled={submitting}>{submitting ? "Submitting…" : "Submit"}</Button>
          </div>
        </form>
      )}
      <Banner state={submitState} />
      <Banner state={decideState} />

      <PerformanceTable>
        <PerformanceTableHeader>
          <PerformanceTableRow>
            <PerformanceTableHead>Employee</PerformanceTableHead>
            <PerformanceTableHead>Kind</PerformanceTableHead>
            <PerformanceTableHead>Original → proposed</PerformanceTableHead>
            <PerformanceTableHead>Reason</PerformanceTableHead>
            <PerformanceTableHead>By</PerformanceTableHead>
            <PerformanceTableHead>Status</PerformanceTableHead>
            {canDecide && <PerformanceTableHead />}
          </PerformanceTableRow>
        </PerformanceTableHeader>
        <PerformanceTableBody>
          {entries.map((e) => (
            <PerformanceTableRow key={e.id}>
              <PerformanceTableCell>{e.employeeName}</PerformanceTableCell>
              <PerformanceTableCell>{e.kind}</PerformanceTableCell>
              <PerformanceTableCell>
                {e.originalValue ?? "—"} → {e.proposedValue}
              </PerformanceTableCell>
              <PerformanceTableCell>{e.reason}</PerformanceTableCell>
              <PerformanceTableCell>{e.submitterRole}</PerformanceTableCell>
              <PerformanceTableCell>{e.status}</PerformanceTableCell>
              {canDecide && (
                <PerformanceTableCell>
                  {e.status === "PENDING" && (
                    <div className="flex gap-2">
                      <form action={decideAction} className="inline">
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="decision" value="APPROVED" />
                        <Button type="submit" size="sm" variant="outline">Approve</Button>
                      </form>
                      <form action={decideAction} className="inline">
                        <input type="hidden" name="id" value={e.id} />
                        <input type="hidden" name="decision" value="REJECTED" />
                        <Button type="submit" size="sm" variant="ghost">Reject</Button>
                      </form>
                    </div>
                  )}
                </PerformanceTableCell>
              )}
            </PerformanceTableRow>
          ))}
          {entries.length === 0 && (
            <PerformanceTableRow>
              <PerformanceTableCell colSpan={canDecide ? 7 : 6}>No manual entries.</PerformanceTableCell>
            </PerformanceTableRow>
          )}
        </PerformanceTableBody>
      </PerformanceTable>
    </div>
  );
}
