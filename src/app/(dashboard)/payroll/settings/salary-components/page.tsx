import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { listSalaryComponents } from "@/modules/payroll/salary-component-actions";
import { SalaryComponentsClient } from "@/modules/payroll/components/salary-components-client";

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

// Phase 7: reference settings_salary-components_earnings
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00106).
export default async function PayrollSalaryComponentsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const components = await listSalaryComponents(session.user.orgId);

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
        <SectionHeading
          title="Salary Components"
          description="Configurable earnings, deductions, benefits, and reimbursements used to build salary templates and compute payroll."
        />
        <SalaryComponentsClient components={components} />
      </Panel>
    </div>
  );
}
