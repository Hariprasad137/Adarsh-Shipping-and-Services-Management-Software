import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { EmployeeTabNav } from "@/modules/payroll/components/employee-tab-nav";
import { getPayrollEmployeeDetail } from "@/modules/payroll/employee-detail-service";

// Phase 5: employee payroll profile shell. Tab set matches the captured
// Zoho employee record exactly (Overview / Salary Details / Investments /
// Payslips & Forms / Loans) — docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md,
// pages 00027 and 00138-00164.
export default async function PayrollEmployeeLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const { id } = await params;
  const employee = await getPayrollEmployeeDetail(session.user.orgId, id);
  if (!employee) notFound();

  return (
    <div className="space-y-4">
      <Link
        href="/payroll/employees"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Employees
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
          {employee.employeeNumber} - {employee.name}
        </h1>
        <span
          className={cn(
            "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold",
            employee.active
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
          )}
        >
          {employee.active ? "Active" : "Inactive"}
        </span>
        {employee.designation ? (
          <span className="text-sm text-slate-500 dark:text-slate-400">{employee.designation}</span>
        ) : null}
      </div>
      <EmployeeTabNav employeeId={id} />
      {children}
    </div>
  );
}
