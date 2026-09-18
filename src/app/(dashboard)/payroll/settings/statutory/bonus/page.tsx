import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getBonusConfig } from "@/modules/payroll/statutory-bonus-actions";
import { BonusConfigClient } from "@/modules/payroll/components/bonus-config-client";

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

const primaryButtonClass =
  "inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)";

export default async function PayrollStatutoryBonusPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const config = await getBonusConfig(session.user.orgId);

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
        <SectionHeading title="Statutory Bonus" />
        <BonusConfigClient
          initial={{
            enabled: config.enabled,
            percent: config.percent,
            eligibilityWageCeiling: config.eligibilityWageCeiling,
            calculationWageCeiling: config.calculationWageCeiling,
          }}
        />
      </Panel>
      <Panel>
        <SectionHeading title="Run annual bonus" description="Preview and confirm a Statutory Bonus payout for a fiscal year." />
        <Link href="/payroll/bonus/run" className={cn(primaryButtonClass, "w-fit")}>
          Go to Bonus Run
        </Link>
      </Panel>
    </div>
  );
}
