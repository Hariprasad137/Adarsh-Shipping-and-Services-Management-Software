import Link from "next/link";
import { redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { REPORT_CATALOG, REPORT_CATEGORIES } from "@/modules/payroll/reports-catalog";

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

function SectionHeading({
  title,
  description,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

// Phase 37: Reports Centre, matching the captured category/report catalogue
// exactly (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00011).
export default async function PayrollReportsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const implementedCount = REPORT_CATALOG.filter((r) => r.key).length;

  return (
    <div className="space-y-6">
      <Panel>
        <SectionHeading
          title="Reports Centre"
          description={`All Reports ${REPORT_CATALOG.length} — ${implementedCount} backed by real data today, the rest honestly marked unavailable rather than faked.`}
        />
        <div className="flex flex-wrap gap-2">
          <Link className={secondaryButtonClass} href="/payroll/reports/reconciliation">
            Open Accounting Reconciliation
          </Link>
          <Link className={secondaryButtonClass} href="/payroll/reports/variance">
            Open Variance &amp; Anomaly Review
          </Link>
        </div>
      </Panel>

      {REPORT_CATEGORIES.map((category) => {
        const reports = REPORT_CATALOG.filter((r) => r.category === category);
        return (
          <Panel key={category}>
            <SectionHeading title={category} />
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {reports.map((report) => (
                <li key={report.name} className="flex items-center justify-between py-2 text-sm">
                  {report.key ? (
                    <Link
                      href={`/payroll/reports/${report.key}`}
                      className="text-(--frappe-primary-strong) hover:underline"
                    >
                      {report.name}
                    </Link>
                  ) : (
                    <span className="text-slate-900 dark:text-slate-100">{report.name}</span>
                  )}
                  {!report.key ? (
                    <span className="text-xs text-slate-500 dark:text-slate-400">Not available</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </Panel>
        );
      })}
    </div>
  );
}
