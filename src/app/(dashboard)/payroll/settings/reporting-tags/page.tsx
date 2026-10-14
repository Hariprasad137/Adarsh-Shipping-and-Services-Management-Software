import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import {
  createPayrollReportingTagAction,
  listPayrollReportingTags,
  toggleReportingTagActiveAction,
} from "@/modules/payroll/reporting-tags";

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
      className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-4 py-3 text-sm text-(--frappe-primary-strong)"
    >
      {children}
    </div>
  );
}

function Field({ label, className, children }: { label: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <label className={cn("flex flex-col gap-1 text-sm", className)}>
      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400";
const secondaryButtonClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";
const btnSecondarySm =
  "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60";

// Zoho reference settings_advanced-reportingtags. Reuses
// AccountingReportingTag (org-wide tag registry) instead of a payroll-only
// duplicate — see reporting-tags.ts for why.
export default async function PayrollReportingTagsSettingsPage() {
  const session = await getSession();
  if (!session?.user?.orgId) redirect("/login");

  const tags = await listPayrollReportingTags(session.user.orgId);

  async function createAction(formData: FormData) {
    "use server";
    const result = await createPayrollReportingTagAction({
      code: String(formData.get("code") ?? ""),
      name: String(formData.get("name") ?? ""),
      description: String(formData.get("description") ?? ""),
      active: formData.get("active") === "on",
    });
    if (!result.ok) throw new Error(result.error);
  }

  async function toggleAction(formData: FormData) {
    "use server";
    const id = String(formData.get("id") ?? "");
    const active = String(formData.get("nextActive") ?? "") === "true";
    const result = await toggleReportingTagActiveAction(id, active);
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
          title="Advanced Reporting Tags"
          description="Free-form tags for categorising payroll transactions in reports. Shared with Accounting's reporting-tag registry — the same tag applies across both modules."
          actions={
            <Link className={secondaryButtonClass} href="/accounting/customization">
              Open Accounting customization
            </Link>
          }
        />
        <Alert>
          Tags are registered here; nothing in payroll transaction entry
          applies them to a line item yet. That wiring is a follow-up once
          this registry has tags your org actually wants.
        </Alert>
        <form action={createAction} className="grid gap-3 md:grid-cols-4">
          <Field label="Code" className="md:col-span-1">
            <input name="code" required placeholder="e.g. COST_CENTER_A" className={inputClass} />
          </Field>
          <Field label="Name" className="md:col-span-1">
            <input name="name" required placeholder="e.g. Cost Centre A" className={inputClass} />
          </Field>
          <Field label="Description" className="md:col-span-2">
            <input name="description" className={inputClass} />
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input defaultChecked name="active" type="checkbox" />
            Active
          </label>
          <div className="md:col-span-4">
            <button type="submit" className={btnPrimary}>Add tag</button>
          </div>
        </form>

        {tags.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No reporting tags configured yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <th className="py-2 pr-4">Code</th>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Description</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4" />
                </tr>
              </thead>
              <tbody>
                {tags.map((tag) => (
                  <tr key={tag.id} className="border-b border-slate-100 dark:border-slate-800/60">
                    <td className="py-2 pr-4 text-slate-900 dark:text-slate-100">{tag.code}</td>
                    <td className="py-2 pr-4 text-slate-900 dark:text-slate-100">{tag.name}</td>
                    <td className="py-2 pr-4 text-slate-500 dark:text-slate-400">{tag.description ?? ""}</td>
                    <td className="py-2 pr-4 text-slate-900 dark:text-slate-100">{tag.isActive ? "Active" : "Inactive"}</td>
                    <td className="py-2 pr-4">
                      <form action={toggleAction} className="flex justify-end">
                        <input name="id" type="hidden" value={tag.id} />
                        <input name="nextActive" type="hidden" value={(!tag.isActive).toString()} />
                        <button type="submit" className={btnSecondarySm}>
                          {tag.isActive ? "Deactivate" : "Activate"}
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
