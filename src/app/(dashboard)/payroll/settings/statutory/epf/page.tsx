import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getEpfConfig } from "@/modules/payroll/statutory-epf-actions";
import { EpfConfigClient } from "@/modules/payroll/components/epf-config-client";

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

// Phase 26: reference settings_statutory-details_list (EPF)
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, page 00108).
export default async function PayrollStatutoryEpfPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const config = await getEpfConfig(session.user.orgId);

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/settings/organization"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Organization &amp; Taxes
      </Link>
      <Panel>
        <SectionHeading title="Employees' Provident Fund" />
        <EpfConfigClient
          initial={{
            enabled: config.enabled,
            epfNumber: config.epfNumber,
            deductionCycle: config.deductionCycle,
            employeeContributionPercent: config.employeeContributionPercent,
            employerContributionPercent: config.employerContributionPercent,
            restrictToWageCeiling: config.restrictToWageCeiling,
            wageCeiling: config.wageCeiling,
            includeEmployerPfInCtc: config.includeEmployerPfInCtc,
            includeEdliInCtc: config.includeEdliInCtc,
            includeAdminChargesInCtc: config.includeAdminChargesInCtc,
            allowEmployeeOverride: config.allowEmployeeOverride,
            prorateRestrictedWage: config.prorateRestrictedWage,
            considerLopForApplicability: config.considerLopForApplicability,
            eligibleForAbry: config.eligibleForAbry,
          }}
        />
      </Panel>
    </div>
  );
}
