import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getPayrollWorkspaceData } from "@/modules/hrms/payroll";
import { formatPayrollMoney } from "@/modules/payroll/service";

function currentFiscalYearStart() {
  const now = new Date();
  const fyStartYear = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return new Date(Date.UTC(fyStartYear, 3, 1));
}

export default async function PayrollMyHomePage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;
  const employeeId = session.user.id;

  const currentWorkspace = await getPayrollWorkspaceData(orgId, new Date());
  const currentRow = currentWorkspace.rows.find((r) => r.employeeId === employeeId);

  const batches = await db.payrollBatch.findMany({
    where: { orgId, type: "REGULAR", status: { in: ["APPROVED_HRMS", "FINALIZED", "PAID"] } },
    orderBy: { month: "desc" },
    take: 4,
    select: { month: true },
  });

  const fyStart = currentFiscalYearStart();
  const fyBatches = await db.payrollBatch.findMany({
    where: { orgId, type: "REGULAR", month: { gte: fyStart }, status: { in: ["APPROVED_HRMS", "FINALIZED", "PAID"] } },
    select: { month: true },
  });
  const fyRows = await Promise.all(fyBatches.map((b) => getPayrollWorkspaceData(orgId, b.month)));
  const ytdEpf = fyRows.reduce((sum, ws) => {
    const row = ws.rows.find((r) => r.employeeId === employeeId);
    return sum + (row?.epfAmount ?? 0);
  }, 0);

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <header>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Your Payslips</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{currentWorkspace.period.label}</p>
        </header>
        {currentRow ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Take Home</div>
              <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">{formatPayrollMoney(currentRow.netPay)}</div>
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Deductions</div>
              <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">{formatPayrollMoney(currentRow.employeeDeductions)}</div>
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">Gross Pay</div>
              <div className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-100">{formatPayrollMoney(currentRow.grossEarnings)}</div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">No payroll data for the current period yet.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {batches.map((batch) => {
            const key = `${batch.month.getUTCFullYear()}-${String(batch.month.getUTCMonth() + 1).padStart(2, "0")}`;
            return (
              <a
                key={key}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                href={`/api/payroll/employees/${employeeId}/payslip?period=${key}`}
              >
                {new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric", timeZone: "UTC" }).format(batch.month)}
              </a>
            );
          })}
        </div>
      </section>

      <section className="space-y-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">EPF Summary — Year to Date</h2>
        <div className="text-xl font-semibold text-slate-900 dark:text-slate-100">{formatPayrollMoney(ytdEpf)}</div>
        <p className="text-sm text-slate-500 dark:text-slate-400">Combined employee and employer contribution this financial year.</p>
      </section>

      <div className="flex flex-wrap gap-2">
        <Link className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800" href="/my-payroll/salary-details">
          Salary Details
        </Link>
        <Link className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800" href="/my-payroll/investments">
          Investments
        </Link>
      </div>
    </div>
  );
}
