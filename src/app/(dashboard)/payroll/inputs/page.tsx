import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarClock, CircleDollarSign, TimerReset, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { formatPayrollMoney, getPayrollModuleSnapshot } from "@/modules/payroll/service";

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
          {index ? <span className="mr-2 text-slate-400 dark:text-slate-500">{index}</span> : null}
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
  detail?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        <span className="text-(--frappe-primary)">{icon}</span>
        {label}
      </div>
      <div className="mt-2 text-xl font-semibold text-slate-900 dark:text-slate-100">{value}</div>
      {detail ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</p> : null}
    </div>
  );
}

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

export default async function PayrollInputsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const snapshot = await getPayrollModuleSnapshot(session.user.orgId, new Date());
  const rows = snapshot.workspace.rows.filter(
    (row) =>
      row.otHours > 0 ||
      row.unpaidLeaveDays > 0 ||
      row.manualLopDays > 0 ||
      row.partialPayDeductionDays > 0 ||
      row.incentives > 0,
  );

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Payroll input metrics">
        <Metric
          icon={<CalendarClock className="size-4" aria-hidden="true" />}
          label="LOP impact"
          value={formatPayrollMoney(snapshot.workspace.summary.lopImpact)}
          detail="Current period proration impact from unpaid leave, manual LOP, and partial-pay leave"
        />
        <Metric
          icon={<TimerReset className="size-4" aria-hidden="true" />}
          label="Overtime amount"
          value={formatPayrollMoney(snapshot.workspace.summary.overtimeAmount)}
          detail="Approved OT amount flowing from attendance operations"
        />
        <Metric
          icon={<CircleDollarSign className="size-4" aria-hidden="true" />}
          label="Incentives"
          value={formatPayrollMoney(snapshot.currentMonth.approvedIncentiveAmount)}
          detail={`${snapshot.currentMonth.incentiveCount} current-month incentive entries`}
        />
        <Metric
          icon={<TriangleAlert className="size-4" aria-hidden="true" />}
          label="Review blockers"
          value={snapshot.workspace.issues.length}
          detail="Employees blocked from approval because of input issues"
        />
      </section>

      <Panel>
        <SectionHeading
          index="01"
          title="Input sources"
          description="Payroll consumes upstream modules instead of creating duplicate timesheets or employee finance records."
          actions={
            <div className="flex flex-wrap gap-2">
              <Link className={secondaryButtonClass} href="/attendance/leaves">
                Leave
              </Link>
              <Link className={secondaryButtonClass} href="/attendance/ot">
                Attendance and OT
              </Link>
              <Link className={secondaryButtonClass} href="/hrms/incentives">
                Incentives
              </Link>
              <Link className={secondaryButtonClass} href="/hrms/reimbursement">
                Reimbursements
              </Link>
            </div>
          }
        />
      </Panel>

      <Panel>
        <SectionHeading
          title="Employees with payroll-affecting inputs"
          description="Rows below surface the same categories repeatedly highlighted in the reference product screens: attendance shortfall, OT, incentives, and leave-driven proration."
        />
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <th className="px-3 py-2">Employee</th>
                <th className="px-3 py-2">Attendance and leave</th>
                <th className="px-3 py-2">OT and incentive</th>
                <th className="px-3 py-2">Result</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.employeeId} className="border-b border-slate-200 dark:border-slate-800 last:border-b-0">
                  <td className="px-3 py-2">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{row.employeeName}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      #{row.employeeNumber} {row.designation ? `• ${row.designation}` : ""}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="space-y-1 text-sm text-slate-500 dark:text-slate-400">
                      <div>Present {row.presentDays}</div>
                      <div>Paid leave {row.paidLeaveDays}</div>
                      <div>Unpaid leave {row.unpaidLeaveDays}</div>
                      <div>Manual LOP {row.manualLopDays}</div>
                      <div>Partial-pay deduction {row.partialPayDeductionDays}</div>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="space-y-1 text-sm text-slate-500 dark:text-slate-400">
                      <div>OT {row.otHours}h</div>
                      <div>OT amount {formatPayrollMoney(row.otAmount)}</div>
                      <div>Incentives {formatPayrollMoney(row.incentives)}</div>
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="space-y-1 text-sm">
                      <div className="text-slate-900 dark:text-slate-100">Payable days {row.payableDays}</div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Gross earnings {formatPayrollMoney(row.grossEarnings)}
                      </div>
                      <div className="text-slate-500 dark:text-slate-400">{row.status}</div>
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
