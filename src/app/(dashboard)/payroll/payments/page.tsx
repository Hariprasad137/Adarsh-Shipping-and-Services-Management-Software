import Link from "next/link";
import { redirect } from "next/navigation";
import { Building2, Landmark, ReceiptIndianRupee, WalletCards } from "lucide-react";
import { getSession } from "@/lib/auth";
import { formatPayrollMoney, formatPayrollMonth, getPayrollModuleSnapshot } from "@/modules/payroll/service";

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

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
const tileClass = "rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4";

export default async function PayrollPaymentsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const snapshot = await getPayrollModuleSnapshot(session.user.orgId, new Date());

  return (
    <div className="space-y-6">
      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Payroll payment metrics"
      >
        <Metric
          icon={<ReceiptIndianRupee className="size-4" aria-hidden="true" />}
          label="Approved batches"
          value={snapshot.currentMonth.approvedBatchCount}
          detail="Current-period immutable HRMS payroll approvals"
        />
        <Metric
          icon={<Landmark className="size-4" aria-hidden="true" />}
          label="Posted batches"
          value={snapshot.currentMonth.postedBatchCount}
          detail="Current-period payrolls already handed into Accounting"
        />
        <Metric
          icon={<WalletCards className="size-4" aria-hidden="true" />}
          label="Net payroll"
          value={formatPayrollMoney(snapshot.workspace.summary.netPayroll)}
          detail="Current-month salary liability after employee deductions"
        />
        <Metric
          icon={<Building2 className="size-4" aria-hidden="true" />}
          label="Accounting defaults"
          value={snapshot.workspace.settingsConfigured ? "Configured" : "Attention needed"}
          detail="Salary expense, payable, and bank mapping posture"
        />
      </section>

      {!snapshot.workspace.settingsConfigured ? (
        <Alert variant="warning">
          Finance posting is blocked until Accounting defaults are configured.
        </Alert>
      ) : null}

      <Panel>
        <SectionHeading
          index="01"
          title="Payroll payment and posting timeline"
          description="This section follows the standalone payroll model from the reference corpus: approve the pay run, hand off to Accounting, then continue banking operations without duplicating the finance engine."
          actions={
            <div className="flex flex-wrap gap-2">
              <Link className={secondaryButtonClass} href="/payroll/pay-runs">
                Open pay runs
              </Link>
              <Link className={secondaryButtonClass} href="/accounting/banking">
                Banking
              </Link>
            </div>
          }
        />
        <div className="space-y-3">
          {snapshot.batches.length === 0 ? (
            <div className={`${tileClass} text-sm text-slate-500 dark:text-slate-400`}>
              No payroll batches have been approved yet.
            </div>
          ) : (
            snapshot.batches.map((batch) => (
              <article key={batch.id} className={tileClass}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {formatPayrollMonth(batch.month)}
                    </h3>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Total {formatPayrollMoney(batch.totalAmount)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Status {batch.status}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {batch.journalEntryId ? (
                      <Link
                        className={secondaryButtonClass}
                        href={`/accounting/journal-entries/${batch.journalEntryId}`}
                      >
                        Open journal
                      </Link>
                    ) : null}
                    <Link className={secondaryButtonClass} href="/accounting/banking">
                      Banking follow-up
                    </Link>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </Panel>
    </div>
  );
}
