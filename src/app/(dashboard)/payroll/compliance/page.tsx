import { redirect } from "next/navigation";
import { FileBadge2, Landmark, ShieldCheck, TriangleAlert } from "lucide-react";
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

const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";

export default async function PayrollCompliancePage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const snapshot = await getPayrollModuleSnapshot(session.user.orgId, new Date());
  const missingIdentity = snapshot.employees.filter(
    (employee) =>
      employee.payrollEligibility === "PAYROLL_ACTIVE" &&
      (!employee.panMasked || !employee.uanMasked),
  );

  return (
    <div className="space-y-6">
      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Payroll compliance metrics"
      >
        <Metric
          icon={<Landmark className="size-4" aria-hidden="true" />}
          label="Employee deductions"
          value={formatPayrollMoney(snapshot.workspace.summary.employeeDeductions)}
          detail="Current-month payroll deductions flowing through employee payroll"
        />
        <Metric
          icon={<ShieldCheck className="size-4" aria-hidden="true" />}
          label="Employer contribution"
          value={formatPayrollMoney(snapshot.workspace.summary.employerContributions)}
          detail="Employer-side contribution burden in the current payroll"
        />
        <Metric
          icon={<FileBadge2 className="size-4" aria-hidden="true" />}
          label="Identity coverage"
          value={`${snapshot.currentMonth.employeesWithPan}/${snapshot.employees.length}`}
          detail={`${snapshot.currentMonth.employeesWithUan} employees also carry UAN data`}
        />
        <Metric
          icon={<TriangleAlert className="size-4" aria-hidden="true" />}
          label="Compliance review queue"
          value={missingIdentity.length}
          detail="Payroll-active employees missing PAN or UAN identity coverage"
        />
      </section>

      {missingIdentity.length > 0 ? (
        <Alert variant="warning">
          Some payroll-active employees still lack the tax and statutory identity
          fields needed for richer payroll compliance workflows.
        </Alert>
      ) : null}

      <Panel>
        <SectionHeading
          index="01"
          title="Current compliance scope"
          description="The module already exposes payroll-side deduction and contribution visibility. Full statutory engines such as PF, ESI, PT, LWF, TDS, declarations, Form 16, and filing outputs still require deeper implementation."
        />
      </Panel>

      <Panel>
        <SectionHeading
          title="Employee statutory-readiness register"
          description="This view maps the scraped Taxes & Forms and employee-proof concepts into Monolith payroll readiness without pretending government filing workflows already exist."
        />
        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={tableHeadClass}>Employee</th>
                <th className={tableHeadClass}>PAN</th>
                <th className={tableHeadClass}>UAN</th>
                <th className={tableHeadClass}>Payment mode</th>
                <th className={tableHeadClass}>Current run posture</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.employees.map((employee) => (
                <tr key={employee.id}>
                  <td className={tableCellClass}>
                    <div className="font-semibold text-slate-900 dark:text-slate-100">{employee.employeeName}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">#{employee.employeeNumber}</div>
                  </td>
                  <td className={tableCellClass}>{employee.panMasked ?? "Missing"}</td>
                  <td className={tableCellClass}>{employee.uanMasked ?? "Missing"}</td>
                  <td className={tableCellClass}>{employee.paymentMode ?? "Missing"}</td>
                  <td className={tableCellClass}>
                    {employee.runStatus} • {employee.issueCount} issues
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
