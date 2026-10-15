import { notFound, redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getPayrollEmployeeDetail } from "@/modules/payroll/employee-detail-service";
import { formatPayrollMoney } from "@/modules/payroll/service";
import { listSalaryTemplates } from "@/modules/payroll/salary-template-actions";
import { AssignTemplateControl } from "@/modules/payroll/components/assign-template-control";
import { ProposeRevisionControl } from "@/modules/payroll/components/propose-revision-control";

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
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {description ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}

function Table({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={cn(
          "w-full min-w-[600px] border-collapse text-sm",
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

export default async function PayrollEmployeeSalaryDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const { id } = await params;
  const employee = await getPayrollEmployeeDetail(session.user.orgId, id);
  if (!employee) notFound();

  const templates = await listSalaryTemplates(session.user.orgId);
  const revisions = employee.salaryRevision?.revisions ?? [];

  return (
    <div className="space-y-6">
      <Panel className="space-y-1">
        <SectionHeading
          title="Salary Details"
          actions={
            <div className="flex gap-2">
              <AssignTemplateControl employeeId={id} templates={templates} />
              <ProposeRevisionControl
                employeeId={id}
                currentCtc={employee.salary.annualCtc}
                currentComponents={employee.salary.rawComponents}
              />
            </div>
          }
        />
        <div className="flex flex-wrap items-baseline gap-6">
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Annual CTC
            </div>
            <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {formatPayrollMoney(employee.salary.annualCtc)} <span className="text-sm font-normal text-slate-500 dark:text-slate-400">per year</span>
            </div>
          </div>
          <div>
            <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Monthly CTC
            </div>
            <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {formatPayrollMoney(employee.salary.monthlyCtc)} <span className="text-sm font-normal text-slate-500 dark:text-slate-400">per month</span>
            </div>
          </div>
        </div>
      </Panel>

      <Panel>
        <SectionHeading title="Salary Structure" description="Earnings" />
        {employee.salary.components.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No salary components configured yet.</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Salary Components</th>
                <th>Monthly Amount</th>
                <th>Annual Amount</th>
              </tr>
            </thead>
            <tbody>
              {employee.salary.components.map((component) => (
                <tr key={component.label}>
                  <td>{component.label}</td>
                  <td>{formatPayrollMoney(component.monthly)}</td>
                  <td>{formatPayrollMoney(component.annual)}</td>
                </tr>
              ))}
              <tr>
                <td className="font-semibold text-slate-900 dark:text-slate-100">
                  Cost to Company
                </td>
                <td className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatPayrollMoney(employee.salary.monthlyCtc)}
                </td>
                <td className="font-semibold text-slate-900 dark:text-slate-100">
                  {formatPayrollMoney(employee.salary.annualCtc)}
                </td>
              </tr>
            </tbody>
          </Table>
        )}
      </Panel>

      <Panel>
        <SectionHeading title="Salary Revision History" />
        {revisions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No salary revisions on record.</p>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Previous CTC</th>
                <th>Revised CTC</th>
                <th>Change</th>
                <th>Effective From</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {revisions.map((revision) => (
                <tr key={revision.id}>
                  <td>{revision.ctcAnnual != null ? formatPayrollMoney(revision.ctcAnnual) : "—"}</td>
                  <td>
                    {revision.revisedCtcAnnual != null ? formatPayrollMoney(revision.revisedCtcAnnual) : "—"}
                  </td>
                  <td>{revision.revisionPercent != null ? `${revision.revisionPercent.toFixed(2)}%` : "—"}</td>
                  <td>{revision.effectiveLabel}</td>
                  <td>{revision.statusLabel}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Panel>
    </div>
  );
}
