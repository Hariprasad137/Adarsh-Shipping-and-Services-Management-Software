import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import {
  getOrganisationProfile,
  saveOrganisationProfileAction,
  type OrganisationProfile,
} from "@/modules/core/organisation/org-profile-settings";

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
  actions,
}: {
  index?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {index ? <span className="mr-2 text-(--frappe-primary)">{index}</span> : null}
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        ) : null}
      </div>
      {actions ? <div>{actions}</div> : null}
    </header>
  );
}

const fieldLabelClass = "text-xs font-medium text-slate-500 dark:text-slate-400";
const fieldInputClass =
  "mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary)";
const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

// Zoho reference settings_orgprofile (non-tax half — name, address, logo).
// Payroll's settings/organization page already covers the tax half
// (PAN/TAN, TDS circle). General company identity has no home anywhere else
// in Monolith today (confirmed: no orgprofile/OrganisationProfile page
// app-wide), so this is built here, minimally, under Payroll Settings.
// Ideally this belongs at the app level (it applies to every module, not
// just Payroll) — ownership should move once an app-level settings surface
// exists.
export default async function PayrollOrgProfileSettingsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const profile = await getOrganisationProfile(session.user.orgId);

  async function saveAction(formData: FormData) {
    "use server";
    const next: OrganisationProfile = {
      legalName: String(formData.get("legalName") ?? ""),
      addressLine1: String(formData.get("addressLine1") ?? ""),
      addressLine2: String(formData.get("addressLine2") ?? ""),
      city: String(formData.get("city") ?? ""),
      state: String(formData.get("state") ?? ""),
      postalCode: String(formData.get("postalCode") ?? ""),
      country: String(formData.get("country") ?? ""),
      logoUrl: String(formData.get("logoUrl") ?? ""),
    };
    const result = await saveOrganisationProfileAction(next);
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
          index="01"
          title="Organisation Profile"
          description="General company identity — name, registered address, and logo. Separate from the PAN/TAN tax profile below."
          actions={
            <Link className={secondaryButtonClass} href="/payroll/settings/organization">
              Tax profile (PAN/TAN)
            </Link>
          }
        />
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-3 text-sm text-slate-700 dark:text-slate-300">
          This is currently scoped to Payroll Settings, but the data itself is
          not payroll-specific — it belongs at the app level once a general
          organisation-settings surface exists in Monolith.
        </div>
        <form action={saveAction} className="grid gap-3 md:grid-cols-2">
          <label className="block md:col-span-2">
            <span className={fieldLabelClass}>Organisation name</span>
            <input className={fieldInputClass} defaultValue={profile.legalName} name="legalName" required />
          </label>
          <label className="block md:col-span-2">
            <span className={fieldLabelClass}>Address line 1</span>
            <input className={fieldInputClass} defaultValue={profile.addressLine1} name="addressLine1" />
          </label>
          <label className="block md:col-span-2">
            <span className={fieldLabelClass}>Address line 2</span>
            <input className={fieldInputClass} defaultValue={profile.addressLine2} name="addressLine2" />
          </label>
          <label className="block">
            <span className={fieldLabelClass}>City</span>
            <input className={fieldInputClass} defaultValue={profile.city} name="city" />
          </label>
          <label className="block">
            <span className={fieldLabelClass}>State</span>
            <input className={fieldInputClass} defaultValue={profile.state} name="state" />
          </label>
          <label className="block">
            <span className={fieldLabelClass}>Postal code</span>
            <input className={fieldInputClass} defaultValue={profile.postalCode} name="postalCode" />
          </label>
          <label className="block">
            <span className={fieldLabelClass}>Country</span>
            <input className={fieldInputClass} defaultValue={profile.country} name="country" />
          </label>
          <label className="block md:col-span-2">
            <span className={fieldLabelClass}>Logo URL</span>
            <input
              className={fieldInputClass}
              defaultValue={profile.logoUrl}
              name="logoUrl"
              placeholder="https://…"
              type="url"
            />
          </label>
          <div className="md:col-span-2">
            <button type="submit" className={btnPrimary}>Save profile</button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
