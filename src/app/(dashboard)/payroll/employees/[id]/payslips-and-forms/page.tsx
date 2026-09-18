import { notFound, redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getPayrollBatches } from "@/modules/accounting/service";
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

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

// Phase 34-35: real payslip PDF, generated server-side from the same
// calculated pay-run row the engine already produces
// (src/modules/payroll/pdf/generate-payslip.tsx).
export default async function PayrollEmployeePayslipsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const { id } = await params;
  const employee = await getPayrollEmployeeDetail(session.user.orgId, id);
  if (!employee) notFound();

  const batches = (await getPayrollBatches(session.user.orgId)).filter((b) => b.type === "REGULAR");

  return (
    <div className="space-y-6">
      <Panel>
        <SectionHeading title="Payslips and TDS Sheets" />
        {batches.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No payroll batches processed yet.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {batches.slice(0, 12).map((batch) => {
              const periodKey = `${batch.month.getUTCFullYear()}-${String(batch.month.getUTCMonth() + 1).padStart(2, "0")}`;
              return (
                <li
                  key={batch.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3"
                >
                  <span className="text-slate-900 dark:text-slate-100">
                    {new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(batch.month)}
                  </span>
                  <a className={secondaryButtonClass} href={`/api/payroll/employees/${id}/payslip?period=${periodKey}`}>
                    Download Payslip
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel>
        <SectionHeading title="Form 16" />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Form 16 hasn&apos;t been generated for this employee yet — Form 16
          generation is not implemented (Phase 28).
        </p>
      </Panel>
    </div>
  );
}
