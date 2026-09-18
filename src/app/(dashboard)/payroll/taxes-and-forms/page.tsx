import Link from "next/link";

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

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

// Phase 27-31: Zoho's Taxes & Forms area — Form 16, Form 24Q, Tax
// Liabilities, and Tax Payments (docs/payroll/MONOLITH_PAYROLL_INTEGRATION_MAP.md,
// section 4). All four sub-areas are real: identity/deductor verification
// (Form 16), computed quarterly due dates (Form 24Q), recomputed monthly TDS
// (Tax Liabilities), and challan recording/association (Tax Payments).
export default function PayrollTaxesAndFormsPage() {
  return (
    <div className="space-y-6">
      <Panel>
        <SectionHeading
          index="01"
          title="Taxes & Forms"
          description="The Compliance tab shows employee identity (PAN/UAN) readiness for payroll."
        />
        <div className="flex flex-wrap gap-2">
          <Link className={secondaryButtonClass} href="/payroll/compliance">
            Open Compliance
          </Link>
          <Link className={secondaryButtonClass} href="/payroll/taxes-and-forms/form16">
            Open Form 16
          </Link>
          <Link className={secondaryButtonClass} href="/payroll/taxes-and-forms/form24q">
            Open Form 24Q
          </Link>
          <Link className={secondaryButtonClass} href="/payroll/taxes-and-forms/tax-liabilities">
            Open Tax Liabilities
          </Link>
          <Link className={secondaryButtonClass} href="/payroll/taxes-and-forms/tax-payments">
            Open Tax Payments
          </Link>
        </div>
      </Panel>
    </div>
  );
}
