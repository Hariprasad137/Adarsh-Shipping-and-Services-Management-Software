import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import {
  createFieldDefinition,
  deleteFieldDefinition,
  listFieldDefinitions,
  CustomFieldError,
} from "@/modules/core/custom-fields";
import { FIELD_TYPES } from "@/modules/core/custom-fields/validate";
import { ENQUIRY_CUSTOMER_FIELDS_OBJECT_TYPE } from "@/modules/crm/customer-fields";
import { Button } from "@/components/ui/button";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4";
const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100";

export default async function CrmCustomerFieldsSettingsPage() {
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

  const fields = await listFieldDefinitions(orgId, ENQUIRY_CUSTOMER_FIELDS_OBJECT_TYPE, {
    includeInactive: true,
  });

  async function createAction(formData: FormData) {
    "use server";
    const s = await getSession();
    if (!s?.user?.orgId) return;
    await requirePermission(s.user.id, "crm.settings.manage");

    const optionsRaw = String(formData.get("options") ?? "").trim();
    try {
      await createFieldDefinition(s.user.orgId, ENQUIRY_CUSTOMER_FIELDS_OBJECT_TYPE, {
        key: String(formData.get("key") ?? ""),
        label: String(formData.get("label") ?? ""),
        fieldType: String(formData.get("fieldType") ?? "TEXT"),
        helpText: String(formData.get("helpText") ?? "") || null,
        required: formData.get("required") === "on",
        options: optionsRaw
          ? optionsRaw.split(",").map((v) => ({ value: v.trim(), label: v.trim() })).filter((o) => o.value)
          : undefined,
        position: fields.length,
      });
    } catch (err) {
      if (!(err instanceof CustomFieldError)) throw err;
      // Swallow validation errors here — a future pass can surface them inline;
      // for now the form simply doesn't add an invalid field.
    }
    revalidatePath("/crm/settings/customer-fields");
  }

  async function deleteAction(formData: FormData) {
    "use server";
    const s = await getSession();
    if (!s?.user?.orgId) return;
    await requirePermission(s.user.id, "crm.settings.manage");
    await deleteFieldDefinition(String(formData.get("id") ?? ""), s.user.orgId);
    revalidatePath("/crm/settings/customer-fields");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            Enquiry customer fields
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
            These fields appear as &ldquo;Customer additional details&rdquo; on step 1 of the
            enquiry workflow. Add or remove fields here — no code change needed.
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
        <form action={createAction} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Key</span>
            <input name="key" required placeholder="gst_number" className={fieldClass} />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Label</span>
            <input name="label" required placeholder="GST Number" className={fieldClass} />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Type</span>
            <select name="fieldType" defaultValue="TEXT" className={fieldClass}>
              {FIELD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 sm:col-span-2 lg:col-span-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Options (SELECT only, comma separated)
            </span>
            <input name="options" placeholder="Import,Export" className={fieldClass} />
          </label>
          <label className="space-y-1 sm:col-span-2 lg:col-span-1">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Help text</span>
            <input name="helpText" className={fieldClass} />
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input type="checkbox" name="required" />
            Required
          </label>
          <div className="sm:col-span-2 lg:col-span-5">
            <Button type="submit">Add field</Button>
          </div>
        </form>
      </div>

      <div className={cardClass}>
        {fields.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 italic">
            No customer fields configured yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {fields.map((field) => (
              <div key={field.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {field.label}{" "}
                    <span className="text-xs font-normal text-slate-400">({field.key})</span>
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {field.fieldType}
                    {field.required ? " · required" : ""}
                    {!field.active ? " · inactive" : ""}
                  </p>
                </div>
                <form action={deleteAction}>
                  <input type="hidden" name="id" value={field.id} />
                  <Button type="submit" variant="inverse">
                    Delete
                  </Button>
                </form>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
