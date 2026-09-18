import { notFound, redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { listPayrollLoans } from "@/modules/payroll/loan-actions";
import { LoansClient } from "@/modules/payroll/components/loans-client";
import { getPayrollEmployeeDetail } from "@/modules/payroll/employee-detail-service";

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

function SectionHeading({ title }: { title: React.ReactNode }) {
  return <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>;
}

// Phase 22: employee-scoped loan list/creation, matching the captured
// Zoho employee Loans tab.
export default async function PayrollEmployeeLoansPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const { id } = await params;
  const employee = await getPayrollEmployeeDetail(session.user.orgId, id);
  if (!employee) notFound();

  const loans = await listPayrollLoans(session.user.orgId, id);

  return (
    <Panel>
      <SectionHeading title="Loans" />
      <LoansClient
        loans={loans}
        employees={[{ id: employee.id, name: employee.name, employeeNumber: employee.employeeNumber }]}
        fixedEmployeeId={id}
      />
    </Panel>
  );
}
