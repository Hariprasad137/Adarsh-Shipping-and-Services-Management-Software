import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { can } from "@/lib/rbac";
import { cn } from "@/lib/utils";
import { formatPayrollMoney, formatPayrollDate } from "@/modules/payroll/service";
import { MarkPaidControl } from "@/modules/payroll/components/mark-paid-control";
import { SummaryCardGrid, PeriodCostCard, PayDayCard, TaxesDeductionsCard } from "@/modules/payroll/components/pay-run-summary-header";
import type { OffCycleBatchMetadata } from "@/modules/hrms/off-cycle-payroll";
import type { TerminationBatchMetadata } from "@/modules/hrms/termination-payroll";

function Panel({ className = "", ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 ${className}`}
      {...props}
    />
  );
}

function SectionHeading({
  index,
  title,
  description,
  actions,
}: {
  index?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {index ? <span className="mr-2 text-(--frappe-primary)">{index}</span> : null}
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}

function Badge({
  variant = "neutral",
  children,
}: {
  variant?: "neutral" | "success" | "warning";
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
            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
      )}
    >
      {children}
    </span>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-sky-200 dark:border-sky-900 bg-sky-50 dark:bg-sky-950/40 p-4 text-sm text-sky-900 dark:text-sky-200"
    >
      {children}
    </div>
  );
}

const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";

const TYPE_LABELS: Record<string, string> = {
  OFF_CYCLE: "Off-Cycle Payroll",
  TERMINATION: "Final Settlement Payroll",
  BULK_TERMINATION: "Bulk Termination Payroll",
  BONUS: "Statutory Bonus",
};

type EmployeeRow = {
  employeeId: string;
  employeeName: string;
  employeeNumber: string;
  subLabel: string | null;
  paidDays: number | string;
  netPay: number;
};

// Phase 34 (Zoho pay-run parity, pages 00010/00065/00067): off-cycle and
// termination/bulk-termination batch detail — header summary cards, a real
// "Initiate Payment" action (the same batch status-transition action Mark
// as Paid always used — see its comment for why there's no real bank
// transfer), and a per-employee table sourced from the batch's
// PayrollBatch.metadata snapshot (src/modules/hrms/off-cycle-payroll.ts /
// termination-payroll.ts). Batches created before that metadata field
// existed only have the aggregate GL total — the alert below says so rather
// than fabricating rows.
export default async function PayrollBatchDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const { batchId } = await params;
  const batch = await db.payrollBatch.findFirst({
    where: { id: batchId, orgId: session.user.orgId, type: { in: ["OFF_CYCLE", "TERMINATION", "BULK_TERMINATION", "BONUS"] } },
    include: { journalEntry: { select: { voucherNo: true, id: true } } },
  });
  if (!batch) notFound();

  const canPost = await can(session.user.id, "accounting.integration.post");

  const isTermination = batch.type === "TERMINATION" || batch.type === "BULK_TERMINATION";
  const isOffCycle = batch.type === "OFF_CYCLE";

  let rows: EmployeeRow[] = [];
  let notesFromMetadata: string | null = null;
  if (isOffCycle && batch.metadata) {
    const metadata = batch.metadata as unknown as OffCycleBatchMetadata;
    rows = metadata.entries.map((e) => ({
      employeeId: e.employeeId,
      employeeName: e.employeeName,
      employeeNumber: e.employeeNumber,
      subLabel: e.componentLabel,
      paidDays: "—",
      netPay: e.amount,
    }));
  } else if (isTermination && batch.metadata) {
    const metadata = batch.metadata as unknown as TerminationBatchMetadata;
    notesFromMetadata = metadata.notes;
    rows = metadata.entries.map((e) => ({
      employeeId: e.employeeId,
      employeeName: e.employeeName,
      employeeNumber: e.employeeNumber,
      subLabel: `Last Day of Work: ${formatPayrollDate(e.lastWorkingDay)}`,
      paidDays: e.payableDays,
      netPay: e.netPay,
    }));
  }

  const totalAmount = Number(batch.totalAmount);
  const payDay = {
    day: String(batch.month.getUTCDate()).padStart(2, "0"),
    monthYear: new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "UTC" })
      .format(batch.month)
      .toUpperCase(),
  };
  const totalDeductions = isTermination
    ? (batch.metadata as unknown as TerminationBatchMetadata | null)?.entries.reduce((sum, e) => sum + e.deductionsTotal, 0) ?? 0
    : 0;

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/pay-runs"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Pay Runs
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            {TYPE_LABELS[batch.type] ?? batch.type} — {formatPayrollDate(batch.month.toISOString())}
          </h1>
          <Badge variant={batch.status === "PAID" ? "success" : "warning"}>
            {batch.status === "PAID" ? "Paid" : "Payment Due"}
          </Badge>
        </div>
        {batch.status !== "PAID" && canPost ? (
          <MarkPaidControl batchId={batch.id} label="Initiate Payment" pendingLabel="Initiating…" />
        ) : batch.status === "PAID" && canPost ? (
          <span className="text-sm text-slate-500 dark:text-slate-400">Payment recorded — see Payment Status below.</span>
        ) : null}
      </div>

      <SummaryCardGrid>
        <PeriodCostCard
          periodLabel={`Pay Date: ${formatPayrollDate(batch.month.toISOString())}`}
          baseDays={isTermination ? (batch.metadata as unknown as TerminationBatchMetadata | null)?.entries[0]?.baseDays ?? null : null}
          payrollCost={totalAmount}
          totalNetPay={totalAmount}
        />
        <PayDayCard day={payDay.day} monthYear={payDay.monthYear} employeeCount={rows.length} />
        <TaxesDeductionsCard taxesTotal={0} benefitsTotal={0} otherDeductionsTotal={totalDeductions} />
      </SummaryCardGrid>

      <Panel>
        <SectionHeading index="02" title="Employees" />
        {notesFromMetadata ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-900 dark:text-slate-100">Notes: </span>
            {notesFromMetadata}
          </p>
        ) : null}
        {rows.length === 0 ? (
          <Alert>
            No per-employee breakdown is stored for this pay run — it was processed before the
            per-employee snapshot (Phase 34) existed, so only the aggregate total below is
            available.
          </Alert>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
            <table className="w-full min-w-[860px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={tableHeadClass}>Employee Name</th>
                  <th className={tableHeadClass}>{isOffCycle ? "Component" : "Paid Days"}</th>
                  <th className={tableHeadClass}>Net Pay</th>
                  <th className={tableHeadClass}>Payslip</th>
                  <th className={tableHeadClass}>TDS Sheet</th>
                  <th className={tableHeadClass}>Payment Mode</th>
                  <th className={tableHeadClass}>Payment Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.employeeId}>
                    <td className={tableCellClass}>
                      <div className="font-medium text-(--frappe-primary-strong)">
                        {row.employeeName} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">({row.employeeNumber})</span>
                      </div>
                      {row.subLabel ? <div className="text-xs text-slate-500 dark:text-slate-400">{row.subLabel}</div> : null}
                    </td>
                    <td className={tableCellClass}>{row.paidDays}</td>
                    <td className={cn(tableCellClass, "font-semibold text-slate-900 dark:text-slate-100")}>{formatPayrollMoney(row.netPay)}</td>
                    {/* No batch-specific payslip/TDS-sheet document generator exists for
                        off-cycle/termination settlements yet — the regular monthly payslip
                        generator (src/modules/payroll/pdf/generate-payslip.tsx) computes from
                        attendance-based monthly pay and would show the wrong figures here, so
                        this is left honestly unavailable rather than linking to it. */}
                    <td className={tableCellClass}>Not available</td>
                    <td className={tableCellClass}>Not available</td>
                    <td className={tableCellClass}>Not tracked</td>
                    <td className={tableCellClass}>
                      <Badge variant={batch.status === "PAID" ? "success" : "warning"}>
                        {batch.status === "PAID" ? "Paid" : "Payment Due"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Voucher</div>
            <div className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">{batch.journalEntry?.voucherNo ?? "—"}</div>
          </div>
          {/* No bank-advice/payment-file generator exists in this codebase yet
              (grepped for "bank advice"/"payment advice" — no hits). Left as a
              clearly-labeled disabled stub instead of faking a download. */}
          <button
            type="button"
            disabled
            title="No bank-advice file generator is wired up yet"
            className="py-3 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl cursor-not-allowed opacity-60"
          >
            Download Bank Advice
          </button>
        </div>
        <Alert>
          No bank-transfer provider is integrated — &quot;Initiate Payment&quot; records that this
          amount was paid outside Monolith; it does not initiate a real transfer. Statutory
          deduction recompute (taxes/benefits) is not applied to off-cycle/termination amounts —
          they post as entered (Phase 26 work), so the Taxes &amp; Benefits rows above are not
          computed for this pay run.
        </Alert>
      </Panel>
    </div>
  );
}
