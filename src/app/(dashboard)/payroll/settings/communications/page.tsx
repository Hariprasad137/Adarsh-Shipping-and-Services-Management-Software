import Link from "next/link";
import { ArrowLeft, CheckCircle2, CircleDashed } from "lucide-react";
import { cn } from "@/lib/utils";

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

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
const tileClass = "rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3";

// Phase 49-58 (Email, Notifications, Automation x4, Portal Preferences,
// Custom Fields, Data Backup, Integrations): consolidated into one page.
// Each item honestly reflects what's real vs. a gap rather than shipping ten
// near-empty route files for settings areas this repo doesn't have dedicated
// infrastructure for yet (docs/payroll/MONOLITH_PAYROLL_INTEGRATION_MAP.md).
const ITEMS: { title: string; status: "real" | "gap"; description: string; href?: string; linkLabel?: string }[] = [
  {
    title: "Email (Phase 49)",
    status: "real",
    description: "Payroll emails (payslip availability, salary revision, reimbursement decisions) are not yet wired to auto-send, but the underlying queue/send infrastructure (EmailQueue, Gmail integration) already exists and is reused, not duplicated.",
    href: "/communication/mail",
    linkLabel: "Open Communication",
  },
  {
    title: "Notifications (Phase 50)",
    status: "real",
    description: "Approval-required, salary-revised, and payroll-ready style events are not yet wired to fire notifications automatically, but the notification system itself (Notification/NotificationActivity) is reused, not duplicated.",
    href: "/admin/notifications",
    linkLabel: "Open Notifications",
  },
  {
    title: "Automation Workflows / Actions / Schedules / Logs (Phase 51-54)",
    status: "gap",
    description: "No generic workflow-trigger engine exists in this repository for payroll events (Employee Added, Pay Run Approved, etc.) to hook into. Building one is a real, standalone feature, not yet started.",
  },
  {
    title: "Portal Preferences (Phase 55)",
    status: "real",
    description: "Toggles for what the Employee Portal would expose are now stored (SystemSetting key-value table), but no Employee Portal (/payroll/my) exists in this repository yet, so nothing enforces them.",
    href: "/payroll/settings/portal-preferences",
    linkLabel: "Open Portal Preferences",
  },
  {
    title: "Loan Custom Fields (Phase 56)",
    status: "real",
    description: "Wired into the existing generic custom-field-definition table (AccountingCustomFieldDefinition, scope=\"PAYROLL_LOAN\") — admin CRUD for field definitions is live; capturing values on individual loans is a follow-up.",
    href: "/payroll/settings/loan-custom-fields",
    linkLabel: "Open Loan Custom Fields",
  },
  {
    title: "Data Backup / Export (Phase 57)",
    status: "real",
    description: "Real CSV export for employees, salary components, and loans, following the employee-directory-export.ts pattern.",
    href: "/payroll/settings/data-backup",
    linkLabel: "Open Data Backup / Export",
  },
  {
    title: "Organisation Profile — non-tax half (Phase 59)",
    status: "real",
    description: "General org name/address/logo had no home anywhere in Monolith. Built minimally under Payroll Settings (SystemSetting key-value table) — ideally this belongs at the app level once a general org-settings surface exists.",
    href: "/payroll/settings/org-profile",
    linkLabel: "Open Organisation Profile",
  },
  {
    title: "Advanced Reporting Tags (Phase 60)",
    status: "real",
    description: "Reuses the existing AccountingReportingTag registry (shared with Accounting) for payroll transaction tagging, rather than a duplicate tag table.",
    href: "/payroll/settings/reporting-tags",
    linkLabel: "Open Reporting Tags",
  },
  {
    title: "Integrations (Phase 58)",
    status: "real",
    description: "Zoho Expense -> Reimbursements (Phase 23), Zoho Books -> Accounting (Phase 32), Zoho People -> HRMS, and Zoho Analytics -> Reports Centre (Phase 37-45) are all mapped to real Monolith equivalents already built this session. WhatsApp has no equivalent integration in this repository.",
  },
];

export default function PayrollCommunicationsSettingsPage() {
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
          title="Communications, Automation &amp; Integrations"
          description="Consolidated status for the remaining settings-tier phases."
        />
        <div className="space-y-3">
          {ITEMS.map((item) => (
            <div key={item.title} className={tileClass}>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {item.status === "real" ? (
                  <CheckCircle2 className="size-4 text-emerald-500" aria-hidden="true" />
                ) : (
                  <CircleDashed className="size-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                )}
                {item.title}
              </div>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{item.description}</p>
              {item.href ? (
                <Link className={cn(secondaryButtonClass, "mt-2 inline-flex")} href={item.href}>
                  {item.linkLabel}
                </Link>
              ) : null}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
