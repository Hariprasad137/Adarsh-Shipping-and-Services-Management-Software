import Link from "next/link";
import { redirect } from "next/navigation";
import { FileBadge2, FolderOpen, Printer } from "lucide-react";
import { getSession } from "@/lib/auth";
import { formatPayrollMonth, getPayrollModuleSnapshot } from "@/modules/payroll/service";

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

function Metric({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400">
        <span className="text-(--frappe-primary)">{icon}</span>
        {label}
      </div>
      <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
    </div>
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

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

export default async function PayrollPayslipsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const snapshot = await getPayrollModuleSnapshot(session.user.orgId, new Date());
  const releasableBatches = snapshot.batches.filter((batch) =>
    ["FINALIZED", "POSTED", "PAID"].includes(batch.status),
  );

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-3" aria-label="Payroll payslip metrics">
        <Metric
          icon={<Printer className="size-4" aria-hidden="true" />}
          label="Payroll periods in history"
          value={snapshot.batches.length}
          detail="Approved and posted payroll periods known to the module"
        />
        <Metric
          icon={<FileBadge2 className="size-4" aria-hidden="true" />}
          label="Releasable periods"
          value={releasableBatches.length}
          detail="Periods that are posted enough to serve as a payslip release anchor"
        />
        <Metric
          icon={<FolderOpen className="size-4" aria-hidden="true" />}
          label="Employee profiles"
          value={snapshot.employees.length}
          detail="Potential ESS payroll recipients once payslip generation is wired"
        />
      </section>

      <Alert>
        Payslip, TDS sheet, and Form 16 document generation are not yet connected to
        a native Payroll document pipeline in this repository. This module tracks the
        release posture and historical periods without faking document output.
      </Alert>

      <Panel>
        <SectionHeading
          index="01"
          title="Payslip release staging"
          description="The reference screens separate payslips and tax forms per employee and per payroll period. This module now owns that staging area even though final document generation still needs implementation."
          actions={
            <Link className={secondaryButtonClass} href="/payroll/payments">
              Open payment history
            </Link>
          }
        />
        <div className="space-y-3">
          {snapshot.batches.map((batch) => (
            <div
              key={batch.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {formatPayrollMonth(batch.month)}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Batch status {batch.status}</p>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {["FINALIZED", "POSTED", "PAID"].includes(batch.status)
                    ? "Ready for payslip release pipeline"
                    : "Awaiting final posting"}
                </p>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
