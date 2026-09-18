import { notFound, redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getEmployeeDeclaration } from "@/modules/payroll/investment-declaration-actions";
import { getPayrollEmployeeDetail } from "@/modules/payroll/employee-detail-service";
import { InvestmentDeclarationClient } from "@/modules/payroll/components/investment-declaration-client";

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

function currentFiscalYear() {
  const now = new Date();
  const startYear = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

// Phase 24-25: IT Declaration / Proof of Investments
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00140).
export default async function PayrollEmployeeInvestmentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const { id } = await params;
  const employee = await getPayrollEmployeeDetail(session.user.orgId, id);
  if (!employee) notFound();

  const fiscalYear = currentFiscalYear();
  const declaration = await getEmployeeDeclaration(session.user.orgId, id, fiscalYear);

  return (
    <Panel>
      <SectionHeading title="IT Declaration / Proof of Investments" />
      <InvestmentDeclarationClient
        employeeId={id}
        fiscalYear={fiscalYear}
        declaration={declaration ? { status: declaration.status, lines: declaration.lines } : null}
      />
    </Panel>
  );
}
