import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getSession } from "@/lib/auth";
import { getPayrollOrgTaxProfile } from "@/modules/payroll/org-tax-profile-actions";
import { OrgTaxProfileClient } from "@/modules/payroll/components/org-tax-profile-client";
import { getEpfConfig } from "@/modules/payroll/statutory-epf-actions";
import { getEsiConfig } from "@/modules/payroll/statutory-esi-actions";
import { listPtSlabs } from "@/modules/payroll/statutory-pt-actions";
import { listLwfConfigs } from "@/modules/payroll/statutory-lwf-actions";
import { getBonusConfig } from "@/modules/payroll/statutory-bonus-actions";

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

const statutoryLinkClass =
  "flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3 text-sm hover:bg-slate-100 dark:hover:bg-slate-800";

// PT/LWF are state-specific slab tables — no default VALUES are guessed
// (a real compliance-risk if wrong), but the org-configurable infrastructure
// is fully built: org enters their own state's correct figures. Statutory
// Bonus is central law (Payment of Bonus Act, 1965), safe to default like
// EPF/ESI.

// Phase 11: reference settings_orgprofile / settings_statutory-details_list /
// settings_taxes / settings_employee_contractor
// (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md, pages 00101/00108/00110/00096).
// Organisation Profile (name/logo/address) is NOT payroll-specific and has no
// canonical home in Monolith yet — not duplicated here, flagged as a gap.
// Statutory component configuration (EPF/ESI/PT/LWF/Bonus rates) is deep
// enough to be its own phase (26) — shown here as an honest status list.
export default async function PayrollOrganizationSettingsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const [profile, epfConfig, esiConfig, ptSlabs, lwfConfigs, bonusConfig] = await Promise.all([
    getPayrollOrgTaxProfile(session.user.orgId),
    getEpfConfig(session.user.orgId),
    getEsiConfig(session.user.orgId),
    listPtSlabs(session.user.orgId),
    listLwfConfigs(session.user.orgId),
    getBonusConfig(session.user.orgId),
  ]);
  const ptStates = new Set(ptSlabs.map((s) => s.state)).size;
  const lwfStates = lwfConfigs.filter((c) => c.enabled).length;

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
          index="01"
          title="Tax Details"
          description="Organisation TDS deductor details used for Form 16/24Q filing."
        />
        <OrgTaxProfileClient
          initial={{
            pan: profile?.pan ?? "",
            tan: profile?.tan ?? "",
            tdsCircleAoCode: profile?.tdsCircleAoCode ?? "",
            taxPaymentFrequency: profile?.taxPaymentFrequency ?? "",
            deductorType: (profile?.deductorType as "EMPLOYEE" | "NON_EMPLOYEE") ?? "EMPLOYEE",
            deductorName: profile?.deductorName ?? "",
            deductorFatherName: profile?.deductorFatherName ?? "",
          }}
        />
      </Panel>

      <Panel>
        <SectionHeading
          index="02"
          title="Statutory Components"
          description="EPF/ESI/Bonus use safe national defaults. PT/LWF need your org's own state figures — nothing is pre-filled."
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/payroll/settings/statutory/epf" className={statutoryLinkClass}>
            <span className="text-slate-900 dark:text-slate-100">EPF</span>
            <span className="inline-flex items-center gap-1 text-xs text-(--frappe-primary)">
              {epfConfig.enabled ? `${epfConfig.employeeContributionPercent}% / ${epfConfig.employerContributionPercent}%` : "Disabled"}
              <ArrowRight className="size-3" aria-hidden="true" />
            </span>
          </Link>
          <Link href="/payroll/settings/statutory/esi" className={statutoryLinkClass}>
            <span className="text-slate-900 dark:text-slate-100">ESI</span>
            <span className="inline-flex items-center gap-1 text-xs text-(--frappe-primary)">
              {esiConfig.enabled ? `${esiConfig.employeeContributionPercent}% / ${esiConfig.employerContributionPercent}%` : "Disabled"}
              <ArrowRight className="size-3" aria-hidden="true" />
            </span>
          </Link>
          <Link href="/payroll/settings/statutory/pt" className={statutoryLinkClass}>
            <span className="text-slate-900 dark:text-slate-100">Professional Tax</span>
            <span className="inline-flex items-center gap-1 text-xs text-(--frappe-primary)">
              {ptStates > 0 ? `${ptStates} state${ptStates === 1 ? "" : "s"}` : "Not configured"}
              <ArrowRight className="size-3" aria-hidden="true" />
            </span>
          </Link>
          <Link href="/payroll/settings/statutory/lwf" className={statutoryLinkClass}>
            <span className="text-slate-900 dark:text-slate-100">Labour Welfare Fund</span>
            <span className="inline-flex items-center gap-1 text-xs text-(--frappe-primary)">
              {lwfStates > 0 ? `${lwfStates} state${lwfStates === 1 ? "" : "s"}` : "Not configured"}
              <ArrowRight className="size-3" aria-hidden="true" />
            </span>
          </Link>
          <Link href="/payroll/settings/statutory/bonus" className={statutoryLinkClass}>
            <span className="text-slate-900 dark:text-slate-100">Statutory Bonus</span>
            <span className="inline-flex items-center gap-1 text-xs text-(--frappe-primary)">
              {bonusConfig.enabled ? `${bonusConfig.percent}%` : "Disabled"}
              <ArrowRight className="size-3" aria-hidden="true" />
            </span>
          </Link>
        </div>
      </Panel>

      <Panel className="space-y-2">
        <SectionHeading index="03" title="Employees & Contractors" />
        <p className="text-sm text-slate-500 dark:text-slate-400">
          This repository has no contractor concept distinct from employees —
          the Contractors module from the reference is not applicable until
          that distinction exists in HRMS.
        </p>
      </Panel>
    </div>
  );
}
