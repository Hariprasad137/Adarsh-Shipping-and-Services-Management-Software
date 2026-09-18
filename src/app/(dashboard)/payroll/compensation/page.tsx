import Link from "next/link";
import { redirect } from "next/navigation";
import { BarChart3, FileSpreadsheet, TrendingUp } from "lucide-react";
import { getSession } from "@/lib/auth";
import { formatPayrollMoney, getPayrollModuleSnapshot } from "@/modules/payroll/service";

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

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";

export default async function PayrollCompensationPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const snapshot = await getPayrollModuleSnapshot(session.user.orgId, new Date());
  const configuredEmployees = snapshot.employees.filter((employee) => employee.monthlyGross > 0);
  const averageAnnualCtc =
    configuredEmployees.length === 0
      ? 0
      : configuredEmployees.reduce((sum, employee) => sum + employee.annualCtc, 0) /
        configuredEmployees.length;

  return (
    <div className="space-y-6">
      <section
        className="grid gap-4 sm:grid-cols-3"
        aria-label="Payroll compensation metrics"
      >
        <Metric
          icon={<BarChart3 className="size-4" aria-hidden="true" />}
          label="Salary-revision records"
          value={snapshot.salaryRevisions.length}
          detail="Existing effective-dated compensation history from HRMS"
        />
        <Metric
          icon={<FileSpreadsheet className="size-4" aria-hidden="true" />}
          label="Configured employees"
          value={configuredEmployees.length}
          detail={`${snapshot.currentMonth.employeesMissingSalarySetup} active employees still missing setup`}
        />
        <Metric
          icon={<TrendingUp className="size-4" aria-hidden="true" />}
          label="Average annual CTC"
          value={formatPayrollMoney(averageAnnualCtc)}
          detail="Derived from active payroll-linked employee compensation"
        />
      </section>

      <Panel>
        <SectionHeading
          index="01"
          title="Compensation hub"
          description="The standalone Payroll module consumes the existing salary-structure and salary-revision engines rather than duplicating them."
          actions={
            <div className="flex flex-wrap gap-2">
              <Link className={secondaryButtonClass} href="/hrms/salary-structure">
                Salary structure
              </Link>
              <Link className={secondaryButtonClass} href="/hrms/salary-revisions">
                Salary revisions
              </Link>
            </div>
          }
        />
      </Panel>

      <Panel>
        <SectionHeading
          title="Employee compensation overview"
          description="This view gives Payroll its own read-model over HRMS compensation so pay runs, compliance, and payments can operate independently as a module."
        />
        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={tableHeadClass}>Employee</th>
                <th className={tableHeadClass}>Monthly gross</th>
                <th className={tableHeadClass}>Annual CTC</th>
                <th className={tableHeadClass}>Run posture</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.employees.map((employee) => (
                <tr key={employee.id}>
                  <td className={tableCellClass}>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {employee.employeeName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      #{employee.employeeNumber} {employee.designation ? `• ${employee.designation}` : ""}
                    </div>
                  </td>
                  <td className={tableCellClass}>{formatPayrollMoney(employee.monthlyGross)}</td>
                  <td className={tableCellClass}>{formatPayrollMoney(employee.annualCtc)}</td>
                  <td className={tableCellClass}>
                    <div className="text-sm text-slate-500 dark:text-slate-400">
                      {employee.runStatus} • {employee.issueCount} issues
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
