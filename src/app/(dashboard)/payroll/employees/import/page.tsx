import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { PayrollImportClient } from "@/modules/payroll/components/payroll-import-client";

function Panel({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3",
        className,
      )}
      {...props}
    />
  );
}

function SectionHeading({ title }: { title: React.ReactNode }) {
  return <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>;
}

// Phase 6: reference employees/import wizard
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00115).
export default async function PayrollEmployeeImportPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/employees"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Employees
      </Link>
      <PayrollImportClient />
      <Panel>
        <SectionHeading title="Things to Note" />
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-500 dark:text-slate-400">
          <li>Create all work locations under HRMS &gt; Branches before importing.</li>
          <li>Employees are matched by employee number — unmatched numbers are reported as errors, not created.</li>
          <li>Only payroll-owned fields are written: compensation breakup, payment mode, bank/PAN/UAN.</li>
          <li>Canonical employee records (name, joining, department) are owned by HRMS — use its bulk onboarding import for new hires.</li>
        </ul>
      </Panel>
    </div>
  );
}
