import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getEsiConfig } from "@/modules/payroll/statutory-esi-actions";
import { EsiConfigClient } from "@/modules/payroll/components/esi-config-client";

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

// ESI has no field-level reference capture (unlike EPF), but its rates are
// nationally uniform statutory law, not guessed — same reasoning as EPF's
// settings page, sibling route to it.
export default async function PayrollStatutoryEsiPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const config = await getEsiConfig(session.user.orgId);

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
        <SectionHeading title="Employees' State Insurance" />
        <EsiConfigClient
          initial={{
            enabled: config.enabled,
            employeeContributionPercent: config.employeeContributionPercent,
            employerContributionPercent: config.employerContributionPercent,
            wageCeiling: config.wageCeiling,
          }}
        />
      </Panel>
    </div>
  );
}
