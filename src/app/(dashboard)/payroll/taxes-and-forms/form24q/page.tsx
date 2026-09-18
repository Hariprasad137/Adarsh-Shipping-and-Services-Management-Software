import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";

function Panel({ className = "", ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4 ${className}`}
      {...props}
    />
  );
}

function SectionHeading({
  index,
  title,
  description,
}: {
  index?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {index ? <span className="mr-2 text-(--frappe-primary)">{index}</span> : null}
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

function Alert({
  children,
  variant = "info",
}: {
  children: React.ReactNode;
  variant?: "info" | "warning";
}) {
  const tone =
    variant === "warning"
      ? "border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-500/10 text-amber-800 dark:text-amber-300"
      : "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)";
  return (
    <div role="alert" className={`rounded-xl border px-4 py-3 text-sm ${tone}`}>
      {children}
    </div>
  );
}

function Badge({
  children,
  variant = "neutral",
}: {
  children: React.ReactNode;
  variant?: "neutral" | "danger";
}) {
  const tone =
    variant === "danger"
      ? "bg-red-50 dark:bg-red-500/10 text-red-700 dark:text-red-300 border-red-200 dark:border-red-900/60"
      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${tone}`}>
      {children}
    </span>
  );
}

// Phase 29: reference taxes-and-forms_form24q (labeled "Form 138 (Formerly
// Form 24Q)" in the captured org) — docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md,
// page 00019. Quarterly due dates below are standard, publicly-fixed TDS
// return deadlines (31 Jul / 31 Oct / 31 Jan / 31 May), not guessed. Per-quarter
// TDS totals are not shown — this repo's GL lines bundle TDS inside
// EMPLOYEE_DEDUCTIONS rather than storing it as its own component, so an
// accurate quarterly figure isn't available yet without fabricating one.
function fiscalYearQuarters() {
  const now = new Date();
  const fyStartYear = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  const quarters = [
    { label: "Q1", start: new Date(Date.UTC(fyStartYear, 3, 1)), end: new Date(Date.UTC(fyStartYear, 5, 30)), due: new Date(Date.UTC(fyStartYear, 6, 31)) },
    { label: "Q2", start: new Date(Date.UTC(fyStartYear, 6, 1)), end: new Date(Date.UTC(fyStartYear, 8, 30)), due: new Date(Date.UTC(fyStartYear, 9, 31)) },
    { label: "Q3", start: new Date(Date.UTC(fyStartYear, 9, 1)), end: new Date(Date.UTC(fyStartYear, 11, 31)), due: new Date(Date.UTC(fyStartYear + 1, 0, 31)) },
    { label: "Q4", start: new Date(Date.UTC(fyStartYear + 1, 0, 1)), end: new Date(Date.UTC(fyStartYear + 1, 2, 31)), due: new Date(Date.UTC(fyStartYear + 1, 4, 31)) },
  ];
  return { fyStartYear, quarters };
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).format(date);
}

export default async function PayrollForm24QPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const { fyStartYear, quarters } = fiscalYearQuarters();
  const now = new Date();

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/taxes-and-forms"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Taxes &amp; Forms
      </Link>

      <Panel>
        <SectionHeading
          index="01"
          title={`Form 24Q — FY ${fyStartYear}-${fyStartYear + 1}`}
          description="Quarterly TDS return filing periods."
        />
        <ul className="space-y-2">
          {quarters.map((q) => {
            const overdueDays = now > q.due ? Math.floor((now.getTime() - q.due.getTime()) / 86_400_000) : 0;
            return (
              <li
                key={q.label}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-sm"
              >
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    {q.label} · Deposit Period {formatDate(q.start)} - {formatDate(q.end)}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Due Date {formatDate(q.due)}</div>
                </div>
                {overdueDays > 0 ? (
                  <Badge variant="danger">Overdue by {overdueDays} days</Badge>
                ) : (
                  <Badge variant="neutral">Upcoming</Badge>
                )}
              </li>
            );
          })}
        </ul>
        <Alert variant="info">
          Per-quarter TDS totals and return preparation/export are not
          implemented — this repository does not store a per-component TDS
          breakdown per pay run yet (Phase 29 gap).
        </Alert>
      </Panel>
    </div>
  );
}
