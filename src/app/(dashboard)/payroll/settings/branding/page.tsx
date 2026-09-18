import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-4 py-3 text-sm text-(--frappe-primary-strong)"
    >
      {children}
    </div>
  );
}

const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

// Phase 48: reference settings_branding (docs/payroll/ZOHO_PAYROLL_REFERENCE_MANIFEST.md,
// page 00089). Theme/accent-color branding is already app-wide in Monolith
// (OrganisationThemeSettings, applied in the root dashboard layout) — Payroll
// pages already inherit it automatically. No duplicate branding system.
export default function PayrollBrandingSettingsPage() {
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
          title="Branding"
          description="Theme and accent color are configured once for the whole organisation and apply to every module, including Payroll."
        />
        <Link className={secondaryButtonClass} href="/admin/design-system">
          Open Organisation Branding
        </Link>
        <Alert>
          Payslip PDFs render with a fixed neutral style — they are generated
          server-side (@react-pdf/renderer) and are not theme-aware.
        </Alert>
      </Panel>
    </div>
  );
}
