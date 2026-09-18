import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function PayrollMyPayslipsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const employeeId = session.user.id;

  const batches = await db.payrollBatch.findMany({
    where: { orgId: session.user.orgId, type: "REGULAR", status: { in: ["APPROVED_HRMS", "FINALIZED", "PAID"] } },
    orderBy: { month: "desc" },
    take: 24,
    select: { month: true },
  });

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Payslips</h2>
      {batches.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No payslips available yet.</p>
      ) : (
        <ul className="space-y-2">
          {batches.map((batch) => {
            const key = `${batch.month.getUTCFullYear()}-${String(batch.month.getUTCMonth() + 1).padStart(2, "0")}`;
            return (
              <li
                key={key}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-sm"
              >
                <span className="text-slate-900 dark:text-slate-100">
                  {new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(batch.month)}
                </span>
                <a className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800" href={`/api/payroll/employees/${employeeId}/payslip?period=${key}`}>
                  Download
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
