import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import {
  getPayrollPortalPreferences,
  savePayrollPortalPreferencesAction,
  type PayrollPortalPreferences,
} from "@/modules/payroll/portal-preferences";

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
      className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
    >
      {children}
    </div>
  );
}

const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

const TOGGLES: { key: keyof PayrollPortalPreferences; label: string; description: string }[] = [
  {
    key: "showPayslips",
    label: "Payslips",
    description: "Employees can view and download their own payslips.",
  },
  {
    key: "showLoanRequests",
    label: "Loan requests",
    description: "Employees can submit loan requests for approval.",
  },
  {
    key: "showInvestmentDeclarations",
    label: "Investment declarations",
    description: "Employees can submit and edit tax investment declarations.",
  },
  {
    key: "showAttendance",
    label: "Attendance",
    description: "Employees can view their own attendance and shift records.",
  },
  {
    key: "allowProfileEdits",
    label: "Profile edits",
    description: "Employees can edit their own contact and bank details, subject to review.",
  },
];

// Zoho reference settings_portal_preferences. No Employee Portal
// (/payroll/my) exists in this repository yet, so these toggles are stored
// but not enforced by anything — see portal-preferences.ts for the storage
// approach (reused SystemSetting key-value table, no new model/migration).
export default async function PayrollPortalPreferencesSettingsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const preferences = await getPayrollPortalPreferences(session.user.orgId);

  async function saveAction(formData: FormData) {
    "use server";
    const next: PayrollPortalPreferences = {
      showPayslips: formData.get("showPayslips") === "on",
      showLoanRequests: formData.get("showLoanRequests") === "on",
      showInvestmentDeclarations: formData.get("showInvestmentDeclarations") === "on",
      showAttendance: formData.get("showAttendance") === "on",
      allowProfileEdits: formData.get("allowProfileEdits") === "on",
    };
    const result = await savePayrollPortalPreferencesAction(next);
    if (!result.ok) throw new Error(result.error);
  }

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
          title="Portal Preferences"
          description="Controls what the Employee Portal would expose to employees, once one exists."
        />
        <Alert>
          Not yet enforced: this repository has no Employee Portal route
          (/payroll/my). These toggles are saved for when one is built, but
          nothing currently reads them to hide or show anything.
        </Alert>
        <form action={saveAction} className="space-y-3">
          {TOGGLES.map((toggle) => (
            <label
              key={toggle.key}
              className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-sm"
            >
              <input
                defaultChecked={preferences[toggle.key]}
                name={toggle.key}
                type="checkbox"
                className="mt-0.5"
              />
              <span>
                <span className="block font-medium text-slate-900 dark:text-slate-100">{toggle.label}</span>
                <span className="text-slate-500 dark:text-slate-400">{toggle.description}</span>
              </span>
            </label>
          ))}
          <button type="submit" className={btnPrimary}>Save preferences</button>
        </form>
      </Panel>
    </div>
  );
}
