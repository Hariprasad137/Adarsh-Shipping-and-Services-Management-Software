import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getEmployeeDeclaration } from "@/modules/payroll/investment-declaration-actions";
import { InvestmentDeclarationClient } from "@/modules/payroll/components/investment-declaration-client";

function currentFiscalYear() {
  const now = new Date();
  const startYear = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  return `${startYear}-${String((startYear + 1) % 100).padStart(2, "0")}`;
}

export default async function PayrollMyInvestmentsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const fiscalYear = currentFiscalYear();
  const declaration = await getEmployeeDeclaration(session.user.orgId, session.user.id, fiscalYear);

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Investment Declaration</h2>
      <InvestmentDeclarationClient
        employeeId={session.user.id}
        fiscalYear={fiscalYear}
        declaration={declaration ? { status: declaration.status, lines: declaration.lines } : null}
      />
    </section>
  );
}
