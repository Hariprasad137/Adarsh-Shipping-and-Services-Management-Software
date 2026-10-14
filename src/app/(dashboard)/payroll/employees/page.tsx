import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BadgeIndianRupee,
  Building2,
  ShieldCheck,
  TriangleAlert,
  UserRoundSearch,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import {
  formatPayrollDate,
  formatPayrollMoney,
  getPayrollModuleSnapshot,
} from "@/modules/payroll/service";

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
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        {eyebrow ? (
          <span className="text-[11px] font-bold uppercase tracking-wide text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
            {eyebrow}
          </span>
        ) : null}
        <h2 className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {description ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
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
      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</div>
      {detail ? <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</div> : null}
    </div>
  );
}

function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={cn(
          "w-full min-w-[960px] border-collapse text-sm",
          "[&_thead_th]:bg-slate-50 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-slate-500",
          "dark:[&_thead_th]:bg-slate-800/40 dark:[&_thead_th]:text-slate-400",
          "[&_tbody_td]:border-t [&_tbody_td]:border-slate-200/90 [&_tbody_td]:px-3 [&_tbody_td]:py-2.5 [&_tbody_td]:align-top",
          "dark:[&_tbody_td]:border-slate-800",
        )}
      >
        {children}
      </table>
    </div>
  );
}

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

type SearchParams = { q?: string; status?: string };

export default async function PayrollEmployeesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const { q = "", status = "" } = await searchParams;

  const snapshot = await getPayrollModuleSnapshot(session.user.orgId, new Date());
  const activeEmployees = snapshot.employees.filter(
    (employee) => employee.payrollEligibility === "PAYROLL_ACTIVE",
  );
  const incompleteEmployees = snapshot.employees.filter((employee) => employee.issueCount > 0);

  const query = q.trim().toLowerCase();
  const visibleEmployees = snapshot.employees.filter((employee) => {
    const matchesQuery =
      query.length === 0 ||
      employee.employeeName.toLowerCase().includes(query) ||
      employee.employeeNumber.toLowerCase().includes(query) ||
      (employee.departmentName ?? "").toLowerCase().includes(query);
    const matchesStatus = status.length === 0 || employee.payrollEligibility === status;
    return matchesQuery && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Payroll employee metrics">
        <Metric
          icon={<UserRoundSearch className="size-4" aria-hidden="true" />}
          label="Payroll active"
          value={activeEmployees.length}
          detail={`${snapshot.employees.length} employee profiles in payroll view`}
        />
        <Metric
          icon={<BadgeIndianRupee className="size-4" aria-hidden="true" />}
          label="Configured monthly gross"
          value={activeEmployees.filter((employee) => employee.monthlyGross > 0).length}
          detail={`${snapshot.currentMonth.employeesMissingSalarySetup} active employees still missing salary setup`}
        />
        <Metric
          icon={<ShieldCheck className="size-4" aria-hidden="true" />}
          label="Payment-ready"
          value={activeEmployees.filter((employee) => employee.paymentMode && employee.bankAccountMasked).length}
          detail={`${snapshot.currentMonth.employeesMissingPaymentSetup} missing payment setup`}
        />
        <Metric
          icon={<Building2 className="size-4" aria-hidden="true" />}
          label="Review queue"
          value={snapshot.workspace.summary.reviewEmployees}
          detail="Employees currently failing payroll validation in this period"
        />
      </section>

      {incompleteEmployees.length > 0 ? (
        <Alert>
          <span className="flex items-center gap-2">
            <TriangleAlert className="size-4" aria-hidden="true" />
            You have {incompleteEmployees.length} incomplete employee
            {incompleteEmployees.length === 1 ? "" : "s"}.
          </span>
        </Alert>
      ) : null}

      <Panel>
        <SectionHeading
          eyebrow="Payroll employee master"
          title="Payroll-linked employee register"
          description="This module references canonical HRMS employees and extends them with payroll status, payment setup, compensation visibility, and masked tax and bank identity details."
          actions={
            <Link className={secondaryButtonClass} href="/payroll/employees/import">
              Import
            </Link>
          }
        />
        <form
          className="flex flex-wrap items-center gap-2"
          method="get"
          aria-label="Filter payroll employees"
        >
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search by name, number, or department"
            className="min-w-60 flex-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary)"
          />
          <select
            name="status"
            defaultValue={status}
            className="w-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary)"
          >
            <option value="">All eligibility</option>
            <option value="PAYROLL_ACTIVE">Payroll active</option>
            <option value="ON_HOLD">On hold</option>
            <option value="EXITED">Exited</option>
            <option value="NOT_ELIGIBLE">Not eligible</option>
          </select>
          <button type="submit" className={secondaryButtonClass}>
            Apply
          </button>
          {(q || status) && (
            <Link className={secondaryButtonClass} href="/payroll/employees">
              Clear
            </Link>
          )}
        </form>
        <Table>
          <thead>
            <tr>
              <th>Employee</th>
              <th>Organisation</th>
              <th>Compensation</th>
              <th>Payment setup</th>
              <th>Tax IDs</th>
              <th>Eligibility</th>
            </tr>
          </thead>
          <tbody>
            {visibleEmployees.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-sm text-slate-500 dark:text-slate-400">
                  No employees match this search.
                </td>
              </tr>
            ) : null}
            {visibleEmployees.map((employee) => (
              <tr key={employee.id}>
                <td>
                  <div className="space-y-1">
                    <Link
                      href={`/payroll/employees/${employee.id}`}
                      className="font-semibold text-slate-900 dark:text-slate-100 hover:text-(--frappe-primary-strong) hover:underline"
                    >
                      {employee.employeeName}
                    </Link>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      #{employee.employeeNumber} {employee.designation ? `• ${employee.designation}` : ""}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Join {formatPayrollDate(employee.joinDate)}
                      {employee.exitDate ? ` • Exit ${formatPayrollDate(employee.exitDate)}` : ""}
                    </div>
                  </div>
                </td>
                <td>
                  <div className="space-y-1 text-sm text-slate-500 dark:text-slate-400">
                    <div>{employee.departmentName ?? "No department"}</div>
                    <div>{employee.branchName ?? "No branch"}</div>
                    <div>{employee.employmentType ?? "No employment type"}</div>
                  </div>
                </td>
                <td>
                  <div className="space-y-1 text-sm">
                    <div className="text-slate-900 dark:text-slate-100">
                      Monthly {formatPayrollMoney(employee.monthlyGross)}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      Annual CTC {formatPayrollMoney(employee.annualCtc)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Run status {employee.runStatus}
                    </div>
                  </div>
                </td>
                <td>
                  <div className="space-y-1 text-sm text-slate-500 dark:text-slate-400">
                    <div>{employee.paymentMode ?? "No payment mode"}</div>
                    <div>{employee.bankName ?? "No bank"}</div>
                    <div>{employee.bankAccountMasked ?? "No account"}</div>
                  </div>
                </td>
                <td>
                  <div className="space-y-1 text-sm text-slate-500 dark:text-slate-400">
                    <div>PAN {employee.panMasked ?? "Missing"}</div>
                    <div>UAN {employee.uanMasked ?? "Missing"}</div>
                    <div>IFSC {employee.ifscMasked ?? "Missing"}</div>
                  </div>
                </td>
                <td>
                  <div className="space-y-1 text-sm">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {employee.payrollEligibility}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400">
                      {employee.issueCount} payroll issues this period
                    </div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Panel>

      <Panel>
        <SectionHeading
          title="Standalone payroll employee surface"
          description="The reference corpus showed payroll as its own employee-facing subspace with salary details, investments, payslips, and loans. This register is the native Monolith entry point for that split."
        />
      </Panel>
    </div>
  );
}
