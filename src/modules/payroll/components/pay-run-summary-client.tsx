"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  CheckCircle2,
  Loader2,
  MessageSquare,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/tabs";
import { finalizePayrollBatchAction } from "@/modules/accounting/actions";
import { approvePayrollRunAction } from "@/modules/hrms/payroll-actions";
import type { PayrollEmployeeRow, PayrollWorkspaceData } from "@/modules/hrms/payroll";
import { SummaryCardGrid, PeriodCostCard, PayDayCard, TaxesDeductionsCard } from "@/modules/payroll/components/pay-run-summary-header";

const btnPrimary =
  "inline-flex items-center gap-2 py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";
const btnSecondary =
  "inline-flex items-center gap-2 py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnIcon =
  "inline-flex items-center justify-center size-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-all disabled:opacity-60";
const selectClass =
  "rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20";

function Badge({
  variant = "neutral",
  children,
}: {
  variant?: "neutral" | "success" | "warning" | "danger" | "accent";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
        variant === "success"
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
          : variant === "warning"
            ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
            : variant === "danger"
              ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
              : variant === "accent"
                ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
      )}
    >
      {children}
    </span>
  );
}

function Alert({
  variant = "info",
  children,
}: {
  variant?: "info" | "warning";
  children: React.ReactNode;
}) {
  const tone =
    variant === "warning"
      ? "border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300"
      : "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)";
  return (
    <div role="alert" className={cn("rounded-2xl border p-4 text-sm", tone)}>
      {children}
    </div>
  );
}

function formatMoney(value: number) {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));
}

function formatDeadlineLabel(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(value));
}

// The payroll pay-day convention used elsewhere in this workspace (see
// pay-runs-list-client.tsx's RegularCard) is "end of the period"; Zoho shows
// the disbursal day as the 1st of the following month. We keep the real
// period-end date as the due date (unchanged business logic) but derive the
// displayed "pay day" tile the way Zoho's UI frames it.
function derivePayDay(periodEndIso: string) {
  const end = new Date(periodEndIso);
  const payDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 1));
  return {
    day: String(payDay.getUTCDate()).padStart(2, "0"),
    monthYear: new Intl.DateTimeFormat("en-IN", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    })
      .format(payDay)
      .toUpperCase(),
  };
}

type TabKey = "summary" | "taxes" | "insights";

export function PayRunSummaryClient({
  workspace,
  canApproveRun,
  canPostAccrual,
}: {
  workspace: PayrollWorkspaceData;
  canApproveRun: boolean;
  canPostAccrual: boolean;
}) {
  const router = useRouter();
  const [isApproving, startApproveTransition] = useTransition();
  const [isPosting, setIsPosting] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("summary");
  const [search, setSearch] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState<"ALL" | "READY" | "REVIEW">("ALL");
  const [tasksExpanded, setTasksExpanded] = useState(false);
  const [selectedRow, setSelectedRow] = useState<PayrollEmployeeRow | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const payDay = useMemo(() => derivePayDay(workspace.period.end), [workspace.period.end]);

  const payrollCost = workspace.summary.grossPayroll + workspace.summary.employerContributions;
  const taxesTotal = workspace.summary.tdsLiability + workspace.summary.professionalTaxLiability;
  const benefitsTotal = workspace.summary.epfEmployerLiability + workspace.summary.esiEmployerLiability;
  const otherDeductionsTotal = Math.max(
    0,
    workspace.summary.employeeDeductions - taxesTotal - workspace.summary.epfEmployeeLiability - workspace.summary.esiEmployeeLiability - workspace.summary.lwfEmployeeLiability,
  );

  const filteredRows = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return workspace.rows.filter((row) => {
      const matchesSearch =
        normalized.length === 0 ||
        row.employeeName.toLowerCase().includes(normalized) ||
        row.employeeNumber.toLowerCase().includes(normalized);
      const matchesFilter = employeeFilter === "ALL" || row.status === employeeFilter;
      return matchesSearch && matchesFilter;
    });
  }, [search, employeeFilter, workspace.rows]);

  const pendingTasks: Array<{ label: string; href?: string }> = [];
  if (workspace.issues.length > 0) {
    pendingTasks.push({
      label: `${workspace.issues.length} employee(s) have unresolved payroll issues and need review.`,
    });
  }
  if (!workspace.settingsConfigured) {
    pendingTasks.push({
      label: "Accounting defaults (salary expense, payable, bank account) are not configured.",
      href: "/accounting/settings",
    });
  }

  function handleApprove() {
    startApproveTransition(async () => {
      const result = await approvePayrollRunAction(workspace.period.start);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Approved payroll run created for ${workspace.period.label}.`);
      router.refresh();
    });
  }

  async function handlePostAccrual() {
    if (!workspace.existingBatch) return;
    setIsPosting(true);
    try {
      const result = await finalizePayrollBatchAction(workspace.existingBatch.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Payroll accrual journal posted successfully.");
      router.refresh();
    } finally {
      setIsPosting(false);
    }
  }

  const canSubmit = canApproveRun && !workspace.existingBatch && workspace.issues.length === 0 && workspace.settingsConfigured;
  const showPostAccrual = workspace.existingBatch?.status === "APPROVED_HRMS" && canPostAccrual;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href="/payroll/pay-runs"
            aria-label="Back to Pay Runs"
            className="inline-flex size-8 items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-slate-100"
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
          </Link>
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Regular Payroll for {workspace.period.label}
          </h1>
          <Badge
            variant={
              !workspace.existingBatch
                ? "neutral"
                : workspace.existingBatch.status === "FINALIZED" || workspace.existingBatch.status === "POSTED"
                  ? "success"
                  : "accent"
            }
          >
            {workspace.existingBatch ? workspace.existingBatch.status.replaceAll("_", " ") : "DRAFT"}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {!workspace.existingBatch ? (
            <button
              type="button"
              onClick={handleApprove}
              disabled={!canSubmit || isApproving}
              title={
                canSubmit
                  ? "Submit this payroll run for approval"
                  : "Resolve validation issues and accounting setup before approving"
              }
              className={btnPrimary}
            >
              {isApproving ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Submitting
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Submit and Approve
                </>
              )}
            </button>
          ) : showPostAccrual ? (
            <button
              type="button"
              onClick={handlePostAccrual}
              disabled={isPosting}
              title="Post the accrual journal so Finance can complete the payroll handoff."
              className={btnPrimary}
            >
              {isPosting ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Posting
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Post accrual journal
                </>
              )}
            </button>
          ) : workspace.existingBatch.journalEntryId ? (
            <Link href={`/accounting/journal-entries/${workspace.existingBatch.journalEntryId}`} className={btnPrimary}>
              View journal
            </Link>
          ) : null}
          <button type="button" title="Comments" className={btnIcon}>
            <MessageSquare className="size-4" aria-hidden="true" />
          </button>
          <div className="relative">
            <button
              type="button"
              title="More options"
              onClick={() => setMenuOpen((v) => !v)}
              className={btnIcon}
            >
              <MoreHorizontal className="size-4" aria-hidden="true" />
            </button>
            {menuOpen ? (
              <div className="absolute right-0 z-10 mt-1 w-56 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 shadow-lg">
                {workspace.existingBatch?.journalEntryId ? (
                  <Link
                    href={`/accounting/journal-entries/${workspace.existingBatch.journalEntryId}`}
                    className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    onClick={() => setMenuOpen(false)}
                  >
                    View journal
                  </Link>
                ) : null}
                <Link
                  href="/payroll/reports"
                  className="block w-full rounded px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  onClick={() => setMenuOpen(false)}
                >
                  Payroll reports
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {!workspace.existingBatch ? (
        <Alert variant="info">
          Please approve this payroll before{" "}
          <strong>{formatDeadlineLabel(workspace.period.end)} IST</strong>. As per labour laws,
          salaries must be credited by the 7th of every month.
        </Alert>
      ) : null}

      {pendingTasks.length > 0 ? (
        <Alert variant="warning">
          <p className="font-medium uppercase tracking-wide text-xs">Pending Tasks</p>
          <p className="mt-1">
            {pendingTasks[0].href ? (
              <Link href={pendingTasks[0].href} className="underline">
                {pendingTasks[0].label}
              </Link>
            ) : (
              pendingTasks[0].label
            )}
          </p>
          {pendingTasks.length > 1 ? (
            <>
              {tasksExpanded ? (
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {pendingTasks.slice(1).map((task) => (
                    <li key={task.label}>
                      {task.href ? (
                        <Link href={task.href} className="underline">
                          {task.label}
                        </Link>
                      ) : (
                        task.label
                      )}
                    </li>
                  ))}
                </ul>
              ) : null}
              {/* eslint-disable-next-line no-restricted-syntax -- inline expand/collapse toggle, not a standard action button */}
              <button
                type="button"
                onClick={() => setTasksExpanded((v) => !v)}
                className="mt-1 underline"
              >
                {tasksExpanded
                  ? "Show fewer tasks"
                  : `+${pendingTasks.length - 1} more task(s) to be completed before you approve this payroll.`}
              </button>
            </>
          ) : null}
        </Alert>
      ) : null}

      <SummaryCardGrid>
        <PeriodCostCard
          periodLabel={`Period: ${formatDate(workspace.period.start)} - ${formatDate(workspace.period.end)}`}
          baseDays={workspace.period.daysInMonth}
          payrollCost={payrollCost}
          totalNetPay={workspace.summary.netPayroll}
        />
        <PayDayCard day={payDay.day} monthYear={payDay.monthYear} employeeCount={workspace.summary.employeesInPayroll} />
        <TaxesDeductionsCard taxesTotal={taxesTotal} benefitsTotal={benefitsTotal} otherDeductionsTotal={otherDeductionsTotal} />
      </SummaryCardGrid>

      <Tabs
        items={[
          { value: "summary", label: "Employee Summary" },
          { value: "taxes", label: "Taxes & Deductions" },
          { value: "insights", label: "Overall Insights" },
        ]}
        value={activeTab}
        onChange={(value) => setActiveTab(value as TabKey)}
      />

      {activeTab === "summary" ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={employeeFilter}
                onChange={(event) => setEmployeeFilter(event.target.value as "ALL" | "READY" | "REVIEW")}
                className={`${selectClass} h-9`}
              >
                <option value="ALL">All Employees</option>
                <option value="READY">Ready</option>
                <option value="REVIEW">Review</option>
              </select>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 z-10 size-4 -translate-y-1/2 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search Employee"
                  className="h-9 pl-8"
                />
              </div>
              <button type="button" title="Filter" className={btnIcon}>
                <SlidersHorizontal className="size-4" aria-hidden="true" />
              </button>
            </div>
            <Link href="/payroll/employees/import" className={btnSecondary}>
              Import / Export
            </Link>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[960px] text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <th className="w-10 px-3 py-2">
                    <Input type="checkbox" aria-label="Select all employees" />
                  </th>
                  <th className="px-3 py-2">Employee Name</th>
                  <th className="px-3 py-2">Paid Days</th>
                  <th className="px-3 py-2">Gross Pay</th>
                  <th className="px-3 py-2">Deductions</th>
                  <th className="px-3 py-2">Taxes</th>
                  <th className="px-3 py-2">Benefits</th>
                  <th className="px-3 py-2">Reimbursements</th>
                  <th className="px-3 py-2">Net Pay</th>
                  <th className="w-10 px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-3 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No employees match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((row) => (
                    <tr
                      key={row.employeeId}
                      onClick={() => setSelectedRow(row)}
                      className="cursor-pointer border-b border-slate-200 dark:border-slate-800 last:border-b-0 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-3 py-2" onClick={(event) => event.stopPropagation()}>
                        <Input type="checkbox" aria-label={`Select ${row.employeeName}`} />
                      </td>
                      <td className="px-3 py-2">
                        <span className="font-medium text-(--frappe-primary-strong)">{row.employeeName}</span>{" "}
                        <span className="text-xs text-slate-500 dark:text-slate-400">({row.employeeNumber})</span>
                      </td>
                      <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{row.payableDays}</td>
                      <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{formatMoney(row.grossEarnings)}</td>
                      <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                        {formatMoney(row.employeeDeductions - row.tdsAmount - row.professionalTaxAmount)}
                      </td>
                      <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                        {formatMoney(row.tdsAmount + row.professionalTaxAmount)}
                      </td>
                      <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                        {formatMoney(row.epfEmployerAmount + row.esiEmployerAmount)}
                      </td>
                      <td className="px-3 py-2 text-slate-900 dark:text-slate-100">{formatMoney(row.reimbursements)}</td>
                      <td className="px-3 py-2 font-semibold text-slate-900 dark:text-slate-100">{formatMoney(row.netPay)}</td>
                      <td className="px-3 py-2" onClick={(event) => event.stopPropagation()}>
                        <button
                          type="button"
                          title="Row actions"
                          onClick={() => setSelectedRow(row)}
                          className={`${btnIcon} size-7`}
                        >
                          <MoreHorizontal className="size-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {activeTab === "taxes" ? (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <th className="px-3 py-2">Employee Name</th>
                <th className="px-3 py-2">Taxes</th>
                <th className="px-3 py-2">Benefits</th>
                <th className="px-3 py-2">Deductions</th>
              </tr>
            </thead>
            <tbody>
              {workspace.rows.map((row) => (
                <tr key={row.employeeId} className="border-b border-slate-200 dark:border-slate-800 last:border-b-0">
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                    {row.employeeName} <span className="text-xs text-slate-500 dark:text-slate-400">({row.employeeNumber})</span>
                  </td>
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                    {formatMoney(row.tdsAmount + row.professionalTaxAmount)}
                  </td>
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                    {formatMoney(row.epfEmployerAmount + row.esiEmployerAmount)}
                  </td>
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                    {formatMoney(row.employeeDeductions - row.tdsAmount - row.professionalTaxAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {activeTab === "insights" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Gross Payroll", value: workspace.summary.grossPayroll },
            { label: "Net Payroll", value: workspace.summary.netPayroll },
            { label: "Employee Deductions", value: workspace.summary.employeeDeductions },
            { label: "Employer Contributions", value: workspace.summary.employerContributions },
            { label: "Overtime Paid", value: workspace.summary.overtimeAmount },
            { label: "Incentives", value: workspace.summary.incentives },
            { label: "Reimbursements", value: workspace.summary.reimbursements },
            { label: "LOP Impact", value: workspace.summary.lopImpact },
          ].map((tile) => (
            <div
              key={tile.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{tile.label}</p>
              <p className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">{formatMoney(tile.value)}</p>
            </div>
          ))}
        </div>
      ) : null}

      <EmployeeDrawer row={selectedRow} onClose={() => setSelectedRow(null)} />
    </div>
  );
}

function EmployeeDrawer({
  row,
  onClose,
}: {
  row: PayrollEmployeeRow | null;
  onClose: () => void;
}) {
  const [lopExpanded, setLopExpanded] = useState(false);
  const open = row != null;

  // Saving isn't wired to a mutation yet — no per-employee payroll-line
  // adjustment endpoint exists in this codebase (calculatePayrollEmployeeRow
  // derives every row live from HRMS attendance/leave/OT/comp records on each
  // read; there's nowhere to persist a manual override yet). Save currently
  // just closes the drawer so the UI doesn't lie about persisting an edit.
  function handleSave() {
    toast.info("Payroll line edits aren't wired to a save mutation yet.");
    onClose();
  }

  return (
    <>
      <div
        aria-hidden={!open}
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity ${
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-hidden={!open}
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-[420px] flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl transition-transform duration-200 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {row ? (
          <>
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 p-4">
              <div>
                <p className="text-base font-semibold text-(--frappe-primary-strong)">{row.employeeName}</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Emp. ID: {row.employeeNumber}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Net Pay</p>
                <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{formatMoney(row.netPay)}</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close" className={`${btnIcon} shrink-0 rounded-full`}>
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500 dark:text-slate-400">Payable Days</span>
                <span className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                  {row.payableDays}
                  <Pencil className="size-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                </span>
              </div>
              {/* eslint-disable-next-line no-restricted-syntax -- inline expand toggle for the LOP note, not a standard action button */}
              <button
                type="button"
                onClick={() => setLopExpanded((v) => !v)}
                className="mt-2 flex items-center gap-1 text-sm text-(--frappe-primary-strong)"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Add LOP
                <ChevronDown
                  className={`size-3.5 transition-transform ${lopExpanded ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
              {lopExpanded ? (
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Manual LOP entry isn&apos;t wired to a mutation yet — LOP days are currently sourced from
                  approved leave and the HRMS LOP register for this period.
                </p>
              ) : null}

              <section className="mt-5">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                  <span>(+) Earnings</span>
                  <span>Amount</span>
                </div>
                <div className="mt-2 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-900 dark:text-slate-100">Basic &amp; Fixed Pay</span>
                    <span className="text-slate-900 dark:text-slate-100">
                      {formatMoney(Math.max(0, row.grossEarnings - row.otAmount - row.incentives))}
                    </span>
                  </div>
                  {row.otAmount > 0 ? (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-900 dark:text-slate-100">Overtime</span>
                      <span className="text-slate-900 dark:text-slate-100">{formatMoney(row.otAmount)}</span>
                    </div>
                  ) : null}
                  {row.incentives > 0 ? (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-900 dark:text-slate-100">Incentives</span>
                      <span className="text-slate-900 dark:text-slate-100">{formatMoney(row.incentives)}</span>
                    </div>
                  ) : null}
                  {row.reimbursements > 0 ? (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-900 dark:text-slate-100">Reimbursements</span>
                      <span className="text-slate-900 dark:text-slate-100">{formatMoney(row.reimbursements)}</span>
                    </div>
                  ) : null}
                </div>
                <p className="mt-2 flex items-center gap-1 text-sm text-(--frappe-primary-strong)">
                  <Plus className="size-3.5" aria-hidden="true" />
                  Add Earning
                </p>
              </section>

              <section className="mt-5">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-semibold uppercase tracking-wide text-red-600 dark:text-red-400">
                  <span>(-) Deductions</span>
                  <span>Amount</span>
                </div>

                {(row.epfEmployeeAmount > 0 || row.esiEmployeeAmount > 0) ? (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Benefits</p>
                    <div className="mt-1 space-y-2 text-sm">
                      {row.epfEmployeeAmount > 0 ? (
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-slate-900 dark:text-slate-100">EPF Contribution</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Employer Contribution: {formatMoney(row.epfEmployerAmount)}
                            </p>
                          </div>
                          <span className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            {formatMoney(row.epfEmployeeAmount)}
                            <Pencil className="size-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                          </span>
                        </div>
                      ) : null}
                      {row.esiEmployeeAmount > 0 ? (
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-slate-900 dark:text-slate-100">ESI Contribution</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Employer Contribution: {formatMoney(row.esiEmployerAmount)}
                            </p>
                          </div>
                          <span className="text-slate-900 dark:text-slate-100">{formatMoney(row.esiEmployeeAmount)}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {(row.tdsAmount > 0 || row.professionalTaxAmount > 0) ? (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Taxes</p>
                    <div className="mt-1 space-y-2 text-sm">
                      {row.tdsAmount > 0 ? (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-900 dark:text-slate-100">Income Tax</span>
                          <span className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            {formatMoney(row.tdsAmount)}
                            <Pencil className="size-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                          </span>
                        </div>
                      ) : null}
                      {row.professionalTaxAmount > 0 ? (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-900 dark:text-slate-100">Professional Tax</span>
                          <span className="text-slate-900 dark:text-slate-100">{formatMoney(row.professionalTaxAmount)}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                {(row.loanEmiDeduction > 0 || row.lwfAmount > 0) ? (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Deductions</p>
                    <div className="mt-1 space-y-2 text-sm">
                      {row.loanEmiDeduction > 0 ? (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-900 dark:text-slate-100">Loan Repayment</span>
                          <span className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                            {formatMoney(row.loanEmiDeduction)}
                            <Pencil className="size-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                          </span>
                        </div>
                      ) : null}
                      {row.lwfAmount > 0 ? (
                        <div className="flex items-center justify-between">
                          <span className="text-slate-900 dark:text-slate-100">Labour Welfare Fund</span>
                          <span className="text-slate-900 dark:text-slate-100">{formatMoney(row.lwfAmount)}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                <p className="mt-3 flex items-center gap-1 text-sm text-(--frappe-primary-strong)">
                  <Plus className="size-3.5" aria-hidden="true" />
                  Add Deduction
                </p>
              </section>

              <div className="mt-5 flex items-center justify-between rounded-lg bg-slate-50 dark:bg-slate-800/40 px-3 py-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <span>Net Pay</span>
                <span>{formatMoney(row.netPay)}</span>
              </div>

              {row.issues.length > 0 ? (
                <ul className="mt-3 space-y-1 text-xs text-amber-600 dark:text-amber-400">
                  {row.issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              ) : null}
            </div>

            <div className="flex items-center gap-2 border-t border-slate-200 dark:border-slate-800 p-4">
              <button type="button" onClick={handleSave} className={`${btnPrimary} flex-1 justify-center`}>
                Save
              </button>
              <button type="button" onClick={onClose} className={`${btnSecondary} flex-1 justify-center`}>
                Cancel
              </button>
            </div>
          </>
        ) : null}
      </aside>
    </>
  );
}
