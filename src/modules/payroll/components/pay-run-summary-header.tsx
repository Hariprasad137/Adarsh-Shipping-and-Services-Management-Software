"use client";

import type { ReactNode } from "react";
import { Pencil } from "lucide-react";

function formatMoney(value: number) {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Phase 34: the summary-card strip matching the captured Zoho pay-run
// summary layout (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md pages
// 00010/00065/00067) — Period/Base Days + Payroll Cost/Total Net Pay, Pay
// Day + employee count, Taxes & Deductions. Extracted out of
// pay-run-summary-client.tsx (regular payroll) so the off-cycle/termination
// batch detail page (src/app/(dashboard)/payroll/pay-runs/[batchId]/page.tsx)
// reuses the same card presentations instead of duplicating markup. Callers
// compose the exact set of cards they have data for inside
// <SummaryCardGrid>.
export function SummaryCardGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 lg:grid-cols-3">{children}</div>;
}

export function PeriodCostCard({
  periodLabel,
  baseDays,
  payrollCost,
  totalNetPay,
}: {
  periodLabel: string;
  baseDays: number | null;
  payrollCost: number;
  totalNetPay: number;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <span>
          {periodLabel}
          {baseDays != null ? ` | ${baseDays} Base Days` : ""}
        </span>
        <Pencil className="size-3.5 shrink-0" aria-hidden="true" />
      </div>
      <div className="mt-3">
        <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{formatMoney(payrollCost)}</p>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Payroll Cost</p>
      </div>
      <div className="mt-3">
        <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{formatMoney(totalNetPay)}</p>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Total Net Pay</p>
      </div>
    </div>
  );
}

export function PayDayCard({ day, monthYear, employeeCount }: { day: string; monthYear: string; employeeCount: number }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Pay Day</p>
      <p className="mt-1 text-3xl font-semibold text-slate-900 dark:text-slate-100">{day}</p>
      <p className="text-sm text-slate-500 dark:text-slate-400">{monthYear}</p>
      <p className="mt-3 text-sm text-slate-900 dark:text-slate-100">{employeeCount} Employees</p>
    </div>
  );
}

export function TaxesDeductionsCard({
  taxesTotal,
  benefitsTotal,
  otherDeductionsTotal,
}: {
  taxesTotal: number;
  benefitsTotal: number;
  otherDeductionsTotal: number;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Taxes &amp; Deductions</p>
      <dl className="mt-3 space-y-2 text-sm">
        <div className="flex items-center justify-between">
          <dt className="text-slate-500 dark:text-slate-400">Taxes</dt>
          <dd className="font-medium text-slate-900 dark:text-slate-100">{formatMoney(taxesTotal)}</dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="text-slate-500 dark:text-slate-400">Benefits</dt>
          <dd className="font-medium text-slate-900 dark:text-slate-100">{formatMoney(benefitsTotal)}</dd>
        </div>
        <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-2">
          <dt className="text-slate-500 dark:text-slate-400">Total Deductions</dt>
          <dd className="font-medium text-slate-900 dark:text-slate-100">{formatMoney(otherDeductionsTotal)}</dd>
        </div>
      </dl>
    </div>
  );
}
