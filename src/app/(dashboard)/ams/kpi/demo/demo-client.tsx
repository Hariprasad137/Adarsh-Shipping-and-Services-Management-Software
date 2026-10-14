"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetDemoAction, seedDemoAction } from "./actions";

type Result = { ok: true; message: string } | { ok: false; error: string } | null;

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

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

export function DemoClient({
  seeded,
  defaultYear,
  defaultMonth,
}: {
  seeded: boolean;
  defaultYear: number;
  defaultMonth: number;
}) {
  const [seedState, seedAction, seeding] = useActionState<Result, FormData>(
    (_p, fd) => seedDemoAction(fd),
    null,
  );
  const [resetState, resetAction, resetting] = useActionState<Result, FormData>(
    () => resetDemoAction(),
    null,
  );

  return (
    <div className="space-y-6 max-w-2xl">
      <ul className="text-sm text-muted-foreground list-disc pl-5 space-y-1">
        <li><strong>Flawless Month</strong> — perfect attendance + commitment bonus, 16 tasks on time → ~20,500.</li>
        <li><strong>Minor Misses</strong> — 1 late, 1 missing report, 1 overdue task.</li>
        <li><strong>Missing Work Reports</strong> — 6 missing daily reports.</li>
        <li><strong>Attendance Deductions</strong> — 5 late arrivals + 2 absences.</li>
        <li><strong>Leave Deductions</strong> — 6 non-exempt approved leave days.</li>
        <li><strong>Serious Underperformance</strong> — 3 absences, 4 missing reports, 3 tasks.</li>
      </ul>
      <p className="text-xs text-muted-foreground">
        Demo employees sit in an isolated department that carries only the common
        KPI baseline (no department KPIs), so their ceiling is about 20,500. Real
        employees also carry department and role KPIs.
      </p>

      <form action={seedAction} className="flex flex-wrap items-end gap-3">
        <div>
          <Label>Year</Label>
          <Input name="year" type="number" defaultValue={defaultYear} className="mt-1.5 w-28" />
        </div>
        <div>
          <Label>Month</Label>
          <select name="month" defaultValue={defaultMonth} className="mt-1.5 w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100">
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <Button type="submit" disabled={seeding}>
          {seeding ? "Seeding & scoring…" : "Seed demo + run scoring"}
        </Button>
      </form>
      <Banner state={seedState} />

      {seeded && (
        <>
          <p className="text-sm">
            Demo data is present. Review it in{" "}
            <Link href="/ams/kpi/scores" className="underline">Employee scores</Link> or the{" "}
            <Link href="/ams/kpi" className="underline">dashboard</Link>.
          </p>
          <form action={resetAction}>
            <Button type="submit" variant="destructive" disabled={resetting}>
              {resetting ? "Removing…" : "Reset demo data"}
            </Button>
          </form>
          <Banner state={resetState} />
        </>
      )}
    </div>
  );
}
