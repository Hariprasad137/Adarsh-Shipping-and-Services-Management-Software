import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/lib/auth";
import {
  createLoanCustomFieldAction,
  deleteLoanCustomFieldAction,
  listLoanCustomFields,
  toggleLoanCustomFieldActiveAction,
} from "@/modules/payroll/loan-custom-fields";

const DATA_TYPES = ["TEXT", "TEXTAREA", "NUMBER", "DATE", "SELECT", "BOOLEAN"] as const;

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

const fieldLabelClass = "block space-y-1 text-sm";
const fieldInputClass =
  "w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary)";
const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";
const btnPrimary =
  "py-1.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";
const btnSecondarySm =
  "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60";
const btnDestructiveSm =
  "py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-lg transition-all disabled:opacity-60 active:scale-[0.99]";

// Zoho reference settings_loan_custom-field_list. Reuses the existing
// AccountingCustomFieldDefinition table (scope="PAYROLL_LOAN") rather than a
// new model — see src/modules/payroll/loan-custom-fields.ts for why that
// needs no schema migration.
export default async function PayrollLoanCustomFieldsSettingsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const fields = await listLoanCustomFields(session.user.orgId);

  async function createAction(formData: FormData) {
    "use server";
    const result = await createLoanCustomFieldAction({
      label: String(formData.get("label") ?? ""),
      dataType: String(formData.get("dataType") ?? "TEXT") as
        | "TEXT"
        | "TEXTAREA"
        | "NUMBER"
        | "DATE"
        | "SELECT"
        | "BOOLEAN",
      helpText: String(formData.get("helpText") ?? ""),
      required: formData.get("required") === "on",
      active: formData.get("active") === "on",
      options: String(formData.get("options") ?? "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    });
    if (!result.ok) throw new Error(result.error);
  }

  async function toggleAction(formData: FormData) {
    "use server";
    const id = String(formData.get("id") ?? "");
    const active = String(formData.get("nextActive") ?? "") === "true";
    const result = await toggleLoanCustomFieldActiveAction(id, active);
    if (!result.ok) throw new Error(result.error);
  }

  async function deleteAction(formData: FormData) {
    "use server";
    const result = await deleteLoanCustomFieldAction(String(formData.get("id") ?? ""));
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
          title="Loan Custom Fields"
          description="Define additional fields captured on employee loans. Field definitions are stored here; entry-side capture on the loan form is a follow-up once this list has data your org actually wants."
        />

        <form action={createAction} className="grid gap-3 md:grid-cols-4">
          <label className={`${fieldLabelClass} md:col-span-1`}>
            <span className="font-medium text-slate-900 dark:text-slate-100">Label</span>
            <input name="label" required placeholder="e.g. Guarantor Name" className={fieldInputClass} />
          </label>
          <label className={`${fieldLabelClass} md:col-span-1`}>
            <span className="font-medium text-slate-900 dark:text-slate-100">Type</span>
            {/* eslint-disable-next-line no-restricted-syntax -- server-action form select, allowlisted */}
            <select name="dataType" defaultValue="TEXT" className={fieldInputClass}>
              {DATA_TYPES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className={`${fieldLabelClass} md:col-span-2`}>
            <span className="font-medium text-slate-900 dark:text-slate-100">Help text</span>
            <input name="helpText" placeholder="Shown under the field on the loan form" className={fieldInputClass} />
          </label>
          <label className={`${fieldLabelClass} md:col-span-2`}>
            <span className="font-medium text-slate-900 dark:text-slate-100">Options (for Select type)</span>
            <input name="options" placeholder="Comma-separated" className={fieldInputClass} />
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            {/* eslint-disable-next-line no-restricted-syntax -- boolean toggle in a server-action form, allowlisted */}
            <input name="required" type="checkbox" />
            Required
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
            {/* eslint-disable-next-line no-restricted-syntax -- boolean toggle in a server-action form, allowlisted */}
            <input defaultChecked name="active" type="checkbox" />
            Active
          </label>
          <div className="md:col-span-4">
            <button type="submit" className={btnPrimary}>Add field</button>
          </div>
        </form>

        {fields.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No loan custom fields configured yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className={tableHeadClass}>Label</th>
                  <th className={tableHeadClass}>Key</th>
                  <th className={tableHeadClass}>Type</th>
                  <th className={tableHeadClass}>Required</th>
                  <th className={tableHeadClass}>Status</th>
                  <th className={tableHeadClass} />
                </tr>
              </thead>
              <tbody>
                {fields.map((field) => (
                  <tr key={field.id}>
                    <td className={tableCellClass}>{field.label}</td>
                    <td className={tableCellClass}>{field.key}</td>
                    <td className={tableCellClass}>{field.dataType}</td>
                    <td className={tableCellClass}>{field.required ? "Yes" : "No"}</td>
                    <td className={tableCellClass}>{field.isActive ? "Active" : "Inactive"}</td>
                    <td className={`${tableCellClass} flex justify-end gap-2`}>
                      <form action={toggleAction}>
                        <input name="id" type="hidden" value={field.id} />
                        <input name="nextActive" type="hidden" value={(!field.isActive).toString()} />
                        <button type="submit" className={btnSecondarySm}>
                          {field.isActive ? "Deactivate" : "Activate"}
                        </button>
                      </form>
                      <form action={deleteAction}>
                        <input name="id" type="hidden" value={field.id} />
                        <button type="submit" className={btnDestructiveSm}>
                          Delete
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
