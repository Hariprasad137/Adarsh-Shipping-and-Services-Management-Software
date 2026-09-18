import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

function Panel({ className = "", ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 ${className}`}
      {...props}
    />
  );
}

function SectionHeading({ index, title }: { index?: string; title: React.ReactNode }) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {index ? <span className="mr-2 text-(--frappe-primary)">{index}</span> : null}
        {title}
      </h2>
    </header>
  );
}

const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";

// Phase 12: reference settings_preferences_fbp
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00105).
export default async function PayrollFbpSettingsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const fbpComponents = await db.salaryComponent.findMany({
    where: { orgId: session.user.orgId, category: "REIMBURSEMENT", fbpEligible: true, active: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/settings"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Settings
      </Link>

      <Panel>
        <SectionHeading index="01" title="Flexible Benefit Plan" />
        {fbpComponents.length === 0 ? (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3 text-sm text-slate-700 dark:text-slate-300">
            <strong className="block text-slate-900 dark:text-slate-100">No Active FBP component</strong>
            Your organisation does not have an active FBP component associated to an
            employee. Mark a reimbursement as FBP component under{" "}
            <Link href="/payroll/settings/salary-components" className="underline">
              Settings &gt; Salary Components &gt; Reimbursements
            </Link>{" "}
            and associate it to the employee&apos;s salary.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
            <table className="w-full min-w-[420px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={tableHeadClass}>Component</th>
                  <th className={tableHeadClass}>Type</th>
                </tr>
              </thead>
              <tbody>
                {fbpComponents.map((component) => (
                  <tr key={component.id}>
                    <td className={tableCellClass}>{component.name}</td>
                    <td className={tableCellClass}>{component.componentType}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
