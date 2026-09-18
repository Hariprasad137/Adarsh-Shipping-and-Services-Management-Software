import Link from "next/link";
import { redirect } from "next/navigation";
import { CircleCheckBig, Settings2, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { getPayrollModuleSnapshot } from "@/modules/payroll/service";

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
  actions,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        {description ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
    >
      {children}
    </div>
  );
}

function Metric({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: React.ReactNode;
  value: React.ReactNode;
  detail?: React.ReactNode;
}) {
  return (
    <div className={tileClass}>
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
        <span className="text-(--frappe-primary) [&_svg]:size-4">{icon}</span>
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">{value}</div>
      {detail ? <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</p> : null}
    </div>
  );
}

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
const tileClass = "rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4";

export default async function PayrollSettingsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const snapshot = await getPayrollModuleSnapshot(session.user.orgId, new Date());
  const configuredCount = [
    snapshot.settings.defaultSalaryExpenseConfigured,
    snapshot.settings.defaultSalaryPayableConfigured,
    snapshot.settings.defaultBankConfigured,
  ].filter(Boolean).length;

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-3" aria-label="Payroll settings metrics">
        <Metric
          icon={<Settings2 aria-hidden="true" />}
          label="Accounting mappings"
          value={`${configuredCount}/3`}
          detail="Salary expense, salary payable, and bank configuration coverage"
        />
        <Metric
          icon={<CircleCheckBig aria-hidden="true" />}
          label="Payroll run readiness"
          value={snapshot.workspace.settingsConfigured ? "Ready" : "Partial"}
          detail="Posting readiness for the current period"
        />
        <Metric
          icon={<TriangleAlert aria-hidden="true" />}
          label="Review dependencies"
          value={snapshot.workspace.issues.length}
          detail="Validation issues currently affecting run approval"
        />
      </section>

      {!snapshot.workspace.settingsConfigured ? (
        <Alert>
          The reference pay-schedule and settings screens are now mapped into this
          standalone Payroll area, but core posting settings still depend on the
          existing Accounting configuration surface.
        </Alert>
      ) : null}

      <Panel>
        <SectionHeading
          title="Settings map"
          description="The scrape corpus highlighted pay schedules, statutory components, salary components, claims and declarations, customisations, and automations as separate payroll configuration surfaces. This route is the standalone home for those settings in Monolith."
          actions={
            <div className="flex flex-wrap gap-2">
              <Link className={secondaryButtonClass} href="/payroll/settings/organization">
                Organization &amp; taxes
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/work-locations">
                Work locations
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/banking">
                Banking
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/record-locking">
                Record locking
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/branding">
                Branding
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/communications">
                Communications &amp; integrations
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/pay-schedule">
                Pay schedule
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/salary-components">
                Salary components
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/salary-templates">
                Salary templates
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/fbp">
                Flexible benefit plan
              </Link>
              <Link className={secondaryButtonClass} href="/accounting/settings">
                Accounting settings
              </Link>
              <Link className={secondaryButtonClass} href="/hrms/salary-structure">
                Salary structure
              </Link>
              <Link className={secondaryButtonClass} href="/hrms/salary-revisions">
                Salary revisions
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/automation">
                Automation
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/data-backup">
                Data backup / export
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/loan-custom-fields">
                Loan custom fields
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/portal-preferences">
                Portal preferences
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/org-profile">
                Organisation profile
              </Link>
              <Link className={secondaryButtonClass} href="/payroll/settings/reporting-tags">
                Reporting tags
              </Link>
            </div>
          }
        />
        <div className="grid gap-4 md:grid-cols-3">
          <div className={cn(tileClass, "text-sm text-slate-500 dark:text-slate-400")}>
            <strong className="block text-slate-900 dark:text-slate-100">Pay schedule</strong>
            Pay-schedule UX is now represented in standalone Payroll, but a native persisted pay-schedule engine still needs implementation.
          </div>
          <div className={cn(tileClass, "text-sm text-slate-500 dark:text-slate-400")}>
            <strong className="block text-slate-900 dark:text-slate-100">Statutory setup</strong>
            EPF, ESI, and Statutory Bonus are configured under Organization &amp; taxes (national law, safe defaults).
            PT and LWF are also configurable there, but need your org&apos;s own state figures — nothing is guessed.
          </div>
          <div className={cn(tileClass, "text-sm text-slate-500 dark:text-slate-400")}>
            <strong className="block text-slate-900 dark:text-slate-100">Automations</strong>
            A scoped set of real payroll triggers (loan fully repaid, salary revision approved) wired to
            real notification/to-do actions — not a general workflow builder. See Automation above.
          </div>
        </div>
      </Panel>
    </div>
  );
}
