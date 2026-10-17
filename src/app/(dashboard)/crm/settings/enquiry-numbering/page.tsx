import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import {
  CRM_ENQUIRY_RESET_POLICIES,
  getCrmEnquiryNumberingSettings,
  updateCrmEnquiryNumberingSettings,
  type CrmEnquiryResetPolicy,
} from "@/modules/crm/enquiry-numbering-settings";
import { Button } from "@/components/ui/button";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4";
const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100";

const RESET_POLICY_LABEL: Record<CrmEnquiryResetPolicy, string> = {
  NEVER: "Never — one running count for the org's entire history (recommended)",
  DAILY: "Daily — restart from 1 every calendar day",
  MONTHLY: "Monthly — restart from 1 on the 1st of each month",
  YEARLY: "Yearly — restart from 1 on 1 January",
};

function buildPreview(prefix: string, numberPadding: number, serial: number) {
  const date = new Date();
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${prefix || "ASS"}-IMP-SF-${y}${m}${d}-${String(serial).padStart(Math.max(numberPadding, 1), "0")}`;
}

export default async function CrmEnquiryNumberingSettingsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <div className={cardClass}>
        <p className="text-sm text-slate-500 dark:text-slate-400">Missing organisation context.</p>
      </div>
    );
  }

  try {
    await requirePermission(session.user.id, "crm.settings.manage");
  } catch {
    return (
      <div className={cardClass}>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          You do not have permission to manage CRM settings.
        </p>
      </div>
    );
  }

  const settings = await getCrmEnquiryNumberingSettings(orgId);

  async function saveAction(formData: FormData) {
    "use server";
    const s = await getSession();
    if (!s?.user?.orgId) return;
    await requirePermission(s.user.id, "crm.settings.manage");

    const prefix = String(formData.get("prefix") ?? "ASS").trim() || "ASS";
    const numberPadding = Number(formData.get("numberPadding") ?? 4) || 4;
    const resetPolicy = String(formData.get("resetPolicy") ?? "NEVER") as CrmEnquiryResetPolicy;

    await updateCrmEnquiryNumberingSettings(s.user.orgId, {
      prefix,
      numberPadding: Math.min(Math.max(numberPadding, 2), 8),
      resetPolicy: CRM_ENQUIRY_RESET_POLICIES.includes(resetPolicy) ? resetPolicy : "NEVER",
    });
    revalidatePath("/crm/settings/enquiry-numbering");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Enquiry numbering
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
            Controls the format of enquiry/department reference numbers (e.g.{" "}
            <code>{buildPreview(settings.prefix, settings.numberPadding, 1)}</code>) created across
            Freight Forwarding and Customs Clearance.
          </p>
        </div>
        <Link
          href="/crm/settings"
          className="text-xs font-semibold text-(--frappe-primary) hover:underline"
        >
          ← Back to CRM settings
        </Link>
      </div>

      <div className={cardClass}>
        <form action={saveAction} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Prefix</span>
            <input
              name="prefix"
              defaultValue={settings.prefix}
              maxLength={12}
              required
              className={fieldClass}
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Serial digits (padding)
            </span>
            <input
              type="number"
              name="numberPadding"
              min={2}
              max={8}
              defaultValue={settings.numberPadding}
              className={fieldClass}
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Serial resets
            </span>
            <select name="resetPolicy" defaultValue={settings.resetPolicy} className={fieldClass}>
              {CRM_ENQUIRY_RESET_POLICIES.map((policy) => (
                <option key={policy} value={policy}>
                  {RESET_POLICY_LABEL[policy]}
                </option>
              ))}
            </select>
          </label>
          <div className="sm:col-span-2">
            <Button type="submit">Save</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
