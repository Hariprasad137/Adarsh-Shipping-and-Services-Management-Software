import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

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

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

const DATASETS: { dataset: string; title: string; description: string }[] = [
  {
    dataset: "employees",
    title: "Employees",
    description: "Employee ID, name, email, designation, department, location, date of joining, and annual gross.",
  },
  {
    dataset: "salary-components",
    title: "Salary components",
    description: "Every configured earning, deduction, benefit, and reimbursement component with its calculation rule.",
  },
  {
    dataset: "loans",
    title: "Employee loans",
    description: "Loan number, employee, principal, EMI, disbursed date, status, and notes for every payroll loan.",
  },
];

// Zoho reference settings_data-backup. Real CSV export, generated on request
// (no scheduled/background backup engine exists in this repo, so this page
// only covers on-demand export — not automated periodic backups).
export default async function PayrollDataBackupSettingsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;

  const [employeeCount, componentCount, loanCount] = await Promise.all([
    db.user.count({ where: { orgId } }),
    db.salaryComponent.count({ where: { orgId } }),
    db.payrollLoan.count({ where: { orgId } }),
  ]);
  const counts: Record<string, number> = {
    employees: employeeCount,
    "salary-components": componentCount,
    loans: loanCount,
  };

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
          index="01"
          title="Data Backup / Export"
          description="Download the current state of payroll data as CSV. Each export streams directly from the live database — there is no scheduled backup job in this repository."
        />
        <div className="grid gap-4 md:grid-cols-3">
          {DATASETS.map((entry) => (
            <div
              key={entry.dataset}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-slate-900 dark:text-slate-100">{entry.title}</strong>
                  <span className="text-xs text-slate-500 dark:text-slate-400">{counts[entry.dataset]} rows</span>
                </div>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{entry.description}</p>
              </div>
              <a
                className={`${secondaryButtonClass} justify-center`}
                href={`/api/payroll/settings/data-backup/export?dataset=${entry.dataset}`}
              >
                <Download className="size-4" aria-hidden="true" />
                Download CSV
              </a>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
