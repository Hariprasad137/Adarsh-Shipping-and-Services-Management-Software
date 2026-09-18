import Link from "next/link";
import { redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatPayrollDate } from "@/modules/payroll/service";

function Badge({
  variant = "neutral",
  children,
}: {
  variant?: "neutral" | "success";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide",
        variant === "success"
          ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
      )}
    >
      {children}
    </span>
  );
}

const primaryButtonClass =
  "inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)";

const TYPE_LABELS: Record<string, string> = {
  REGULAR: "Regular Payroll",
  OFF_CYCLE: "Off-Cycle Payroll",
  TERMINATION: "Final Settlement Payroll",
  BULK_TERMINATION: "Bulk Termination Payroll",
  BONUS: "Statutory Bonus",
};

type BatchMetadataEntry = { employeeName?: string; employeeNumber?: string };

// Matches captured Payroll History tab exactly
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00066).
export default async function PayrollHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");
  const orgId = session.user.orgId;

  const { type } = await searchParams;
  const typeFilter = type && type !== "ALL" ? type : undefined;

  const batches = await db.payrollBatch.findMany({
    where: { orgId, status: { in: ["APPROVED_HRMS", "FINALIZED", "PAID"] }, ...(typeFilter ? { type: typeFilter } : {}) },
    orderBy: { month: "desc" },
    take: 50,
  });

  return (
    <div className="space-y-4">
      <form method="get" className="flex items-center gap-2">
        <span className="text-sm text-slate-500 dark:text-slate-400">Payroll Type:</span>
        <select
          name="type"
          defaultValue={type ?? "ALL"}
          className="w-auto rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary)"
        >
          <option value="ALL">All</option>
          <option value="REGULAR">Regular Payroll</option>
          <option value="OFF_CYCLE">Off-Cycle Payroll</option>
          <option value="TERMINATION">Final Settlement Payroll</option>
          <option value="BULK_TERMINATION">Bulk Termination Payroll</option>
          <option value="BONUS">Statutory Bonus</option>
        </select>
        <button type="submit" className={primaryButtonClass}>
          Apply
        </button>
      </form>

      {batches.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No payroll history yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <th className="px-3 py-2">Payment Date</th>
                <th className="px-3 py-2">Payroll Type</th>
                <th className="px-3 py-2">Details</th>
                <th className="px-3 py-2">Payroll Status</th>
              </tr>
            </thead>
            <tbody>
              {batches.map((batch) => (
                <tr key={batch.id} className="border-b border-slate-200 dark:border-slate-800 last:border-b-0">
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                    {formatPayrollDate(batch.month.toISOString())}
                  </td>
                  <td className="px-3 py-2 text-slate-900 dark:text-slate-100">
                    {TYPE_LABELS[batch.type] ?? batch.type}
                  </td>
                  <td className="px-3 py-2">
                    {batch.type === "REGULAR" ? (
                      <Link
                        href={`/payroll/pay-runs/regular?period=${batch.month.getUTCFullYear()}-${String(batch.month.getUTCMonth() + 1).padStart(2, "0")}`}
                        className="text-(--frappe-primary-strong) hover:underline"
                      >
                        {formatPayrollDate(batch.month.toISOString())}
                      </Link>
                    ) : (
                      <div>
                        <Link href={`/payroll/pay-runs/${batch.id}`} className="text-(--frappe-primary-strong) hover:underline">
                          {formatPayrollDate(batch.month.toISOString())}
                        </Link>
                        {(() => {
                          const entries = (batch.metadata as { entries?: BatchMetadataEntry[] } | null)?.entries;
                          if (!Array.isArray(entries) || entries.length === 0) return null;
                          return (
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {entries.length === 1
                                ? `Employee: ${entries[0]!.employeeName ?? "-"}`
                                : `No. of Employees: ${entries.length}`}
                            </div>
                          );
                        })()}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant={batch.status === "PAID" ? "success" : "neutral"}>
                      {batch.status === "PAID" ? "Paid" : batch.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
