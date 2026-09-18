import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { listPayrollLoans } from "@/modules/payroll/loan-actions";
import { LoansClient } from "@/modules/payroll/components/loans-client";
import { db } from "@/lib/db";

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
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
    </header>
  );
}

// Phase 22: reference loans (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md,
// page 00008). v1 scope: full loan CRUD + repayment tracking. Automatic EMI
// deduction inside the pay-run calculation engine is a documented near-term
// gap (docs/payroll/MONOLITH_PAYROLL_INTEGRATION_MAP.md).
export default async function PayrollLoansPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;

  const [loans, employees] = await Promise.all([
    listPayrollLoans(orgId),
    db.user.findMany({
      where: { orgId, active: true },
      select: { id: true, name: true, employeeNumber: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const employeeOptions = employees.map((e) => ({
    id: e.id,
    name: e.name,
    employeeNumber: e.employeeNumber == null ? "-" : String(e.employeeNumber),
  }));

  return (
    <div className="space-y-6">
      <Panel>
        <SectionHeading title="All Loans" />
        <LoansClient loans={loans} employees={employeeOptions} />
      </Panel>
    </div>
  );
}
