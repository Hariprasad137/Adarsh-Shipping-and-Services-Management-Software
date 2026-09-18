import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPayrollWorkspaceData } from "@/modules/hrms/payroll";
import {
  PeopleTable,
  PeopleTableBody,
  PeopleTableCell,
  PeopleTableHead,
  PeopleTableHeader,
  PeopleTableRow,
} from "@/modules/people/components";
import { formatPayrollMoney } from "@/modules/payroll/service";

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
}: {
  index?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {index ? <span className="mr-2 text-(--frappe-primary)">{index}</span> : null}
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

function Alert({
  children,
  variant = "info",
}: {
  children: React.ReactNode;
  variant?: "info" | "warning";
}) {
  const tone =
    variant === "warning"
      ? "border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300"
      : "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)";
  return (
    <div role="alert" className={`rounded-xl border px-4 py-3 text-sm ${tone}`}>
      {children}
    </div>
  );
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}
function endOfMonth(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0));
}

// Phase 30: reference taxes-and-forms_tax-liabilities_pending/completed
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, pages 00020/00124).
// TDS per month is recomputed live from the same workspace calc used for
// payroll processing rather than fabricated — this repo does not persist a
// per-component TDS figure per historical batch yet, so this is an accurate
// derived view, not a stored ledger. "Paid" stays empty until Phase 31 (Tax
// Payments) exists to mark a liability settled against a real payment.
export default async function PayrollTaxLiabilitiesPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;

  const batches = await db.payrollBatch.findMany({
    where: { orgId, type: "REGULAR", status: { in: ["APPROVED_HRMS", "FINALIZED", "PAID"] } },
    orderBy: { month: "desc" },
    take: 12,
    select: { month: true },
  });

  const rows = await Promise.all(
    batches.map(async (batch) => {
      const workspace = await getPayrollWorkspaceData(orgId, batch.month);
      return {
        month: batch.month,
        employeesCount: workspace.summary.employeesInPayroll,
        totalTds: workspace.summary.tdsLiability,
      };
    }),
  );

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/taxes-and-forms"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Taxes &amp; Forms
      </Link>

      <Panel>
        <SectionHeading index="01" title="TDS Liabilities — Unpaid" />
        {rows.length === 0 ? (
          <>
            <p className="text-sm text-slate-500 dark:text-slate-400">You have no liabilities as of now</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Your liabilities will be displayed here after you approve your next pay run.
            </p>
          </>
        ) : (
          <PeopleTable>
            <PeopleTableHeader>
              <PeopleTableRow>
                <PeopleTableHead>Deposit Period</PeopleTableHead>
                <PeopleTableHead>Tax Authority</PeopleTableHead>
                <PeopleTableHead>Employees Count</PeopleTableHead>
                <PeopleTableHead>Challans</PeopleTableHead>
                <PeopleTableHead>Total TDS</PeopleTableHead>
              </PeopleTableRow>
            </PeopleTableHeader>
            <PeopleTableBody>
              {rows.map((row) => (
                <PeopleTableRow key={row.month.toISOString()}>
                  <PeopleTableCell>
                    {formatDate(row.month)} - {formatDate(endOfMonth(row.month))}
                  </PeopleTableCell>
                  <PeopleTableCell>Income Tax Department</PeopleTableCell>
                  <PeopleTableCell>{row.employeesCount}</PeopleTableCell>
                  <PeopleTableCell>0</PeopleTableCell>
                  <PeopleTableCell>{formatPayrollMoney(row.totalTds)}</PeopleTableCell>
                </PeopleTableRow>
              ))}
            </PeopleTableBody>
          </PeopleTable>
        )}
      </Panel>

      <Panel className="space-y-2 p-5">
        <SectionHeading index="02" title="TDS Liabilities — Paid" />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          No liabilities marked paid yet — this repository has no tax-payment
          association model (Phase 31 gap).
        </p>
        <Alert variant="info">
          Challan tracking (count/reference against each deposit period) is
          not implemented — Challans always shows 0.
        </Alert>
      </Panel>
    </div>
  );
}
