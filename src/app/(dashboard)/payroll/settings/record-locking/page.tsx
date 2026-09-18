import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPayrollDate } from "@/modules/payroll/service";

function Panel({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4",
        className,
      )}
      {...props}
    />
  );
}

function SectionHeading({
  title,
  description,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

function Badge({
  variant = "neutral",
  children,
}: {
  variant?: "neutral" | "danger";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
        variant === "danger"
          ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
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
      className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
    >
      {children}
    </div>
  );
}

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

// Phase 47: reference settings_payrun_record-locking
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00103). The
// reference itself shows an empty "no configuration created" state — this
// page instead documents the real, already-enforced lock policy rather than
// a configurable rule engine: once a REGULAR batch is approved for a month,
// leave/LOP edits for that month are blocked (PayrollLockedError in
// src/modules/leave/payroll-bridge.ts) and a second regular run for the same
// month is rejected (approvePayrollRun's existingBatch guard).
export default async function PayrollRecordLockingPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const batches = await db.payrollBatch.findMany({
    where: { orgId: session.user.orgId, type: "REGULAR" },
    orderBy: { month: "desc" },
    take: 12,
    select: { month: true, status: true },
  });

  const isLocked = (status: string) => ["APPROVED_HRMS", "FINALIZED", "PAID"].includes(status);

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/settings"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Settings
      </Link>

      <Panel>
        <SectionHeading
          title="Pay Run Record Locking"
          description="Once a regular pay run is approved for a period, that period's leave/LOP records and a second regular run are both locked."
        />
        {batches.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No pay runs processed yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-4">Period</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Lock State</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((batch) => (
                  <tr key={batch.month.toISOString()} className="border-b border-slate-100 dark:border-slate-800/60">
                    <td className="py-2 pr-4 text-slate-900 dark:text-slate-100">{formatPayrollDate(batch.month.toISOString())}</td>
                    <td className="py-2 pr-4 text-slate-900 dark:text-slate-100">{batch.status}</td>
                    <td className="py-2 pr-4">
                      <Badge variant={isLocked(batch.status) ? "danger" : "neutral"}>
                        {isLocked(batch.status) ? "Locked" : "Open"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel className="space-y-2">
        <SectionHeading title="Accounting Period Locks" />
        <Alert>
          Accounting has its own period-lock request/approval workflow, but
          the payroll posting path (acceptApprovedPayrollRun) does not
          currently check it before posting — a payroll run can still post
          into a period Accounting has locked. This is a real gap, not yet
          wired.
        </Alert>
        <Link className={secondaryButtonClass} href="/accounting/settings">
          Open Accounting Settings
        </Link>
      </Panel>
    </div>
  );
}
