import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { listSalaryComponents } from "@/modules/payroll/salary-component-actions";
import { listSalaryTemplates } from "@/modules/payroll/salary-template-actions";
import { SalaryTemplatesClient } from "@/modules/payroll/components/salary-templates-client";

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
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
    </header>
  );
}

// Phase 8: reference settings_salary-templates
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00107).
export default async function PayrollSalaryTemplatesPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const [components, templates] = await Promise.all([
    listSalaryComponents(session.user.orgId),
    listSalaryTemplates(session.user.orgId),
  ]);

  const earningComponents = components
    .filter((c) => c.category === "EARNING" && c.active)
    .map((c) => ({ id: c.id, name: c.name, category: c.category }));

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
        <SectionHeading title="Salary Templates" />
        <SalaryTemplatesClient templates={templates} earningComponents={earningComponents} />
      </Panel>
    </div>
  );
}
