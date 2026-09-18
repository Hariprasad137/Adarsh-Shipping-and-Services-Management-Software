import Link from "next/link";
import { revalidatePath } from "next/cache";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import {
  accountingAutomationRuleInputSchema,
  accountingCustomFieldInputSchema,
  accountingWorkspaceModuleInputSchema,
  createAccountingAutomationRule,
  createAccountingCustomFieldDefinition,
  createAccountingWorkspaceModule,
  deleteAccountingAutomationRule,
  deleteAccountingCustomFieldDefinition,
  deleteAccountingWorkspaceModule,
} from "@/modules/accounting/customization";
import { getAccountingCustomizationWorkspace } from "@/modules/accounting/phase9-workspaces";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed";
const linkClass =
  "inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

function AccountingSection({
  actions,
  children,
  description,
  eyebrow,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  description: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <section className={`${cardClass} p-5 space-y-4`}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            {eyebrow}
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function Field({ children, label, span }: { children: ReactNode; label: string; span?: boolean }) {
  return (
    <label className={cn("space-y-1 block", span ? "sm:col-span-2" : undefined)}>
      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</span>
      {children}
    </label>
  );
}

function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={fieldClass} {...props} />;
}

function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldClass, "font-mono text-xs")} {...props} />;
}

function SelectInput({ children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={fieldClass} {...props}>
      {children}
    </select>
  );
}

function CheckboxField({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
      <input type="checkbox" {...props} />
      {label}
    </label>
  );
}

function AccountingTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={
          "w-full min-w-[720px] border-collapse text-sm " +
          "[&_thead_th]:bg-slate-50 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-slate-500 " +
          "dark:[&_thead_th]:bg-slate-800/40 dark:[&_thead_th]:text-slate-400 " +
          "[&_tbody_td]:border-t [&_tbody_td]:border-slate-200/90 [&_tbody_td]:px-3 [&_tbody_td]:py-2.5 [&_tbody_td]:align-top [&_tbody_td]:text-slate-700 " +
          "dark:[&_tbody_td]:border-slate-800 dark:[&_tbody_td]:text-slate-300"
        }
      >
        {children}
      </table>
    </div>
  );
}

function checkboxValue(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function numberValue(formData: FormData, key: string) {
  const raw = Number(formData.get(key) ?? 0);
  return Number.isFinite(raw) ? raw : 0;
}

export default async function AccountingCustomizationPage() {
  const { orgId } = await requireAccountingRouteAccess("/accounting/customization", [
    "accounting.settings.manage",
    "accounting.capability-policy.manage",
  ]);
  const workspace = await getAccountingCustomizationWorkspace(orgId);

  async function createCustomFieldAction(formData: FormData) {
    "use server";
    const { orgId: actionOrgId } = await requireAccountingRouteAccess(
      "/accounting/customization",
      ["accounting.settings.manage"],
    );
    const parsed = accountingCustomFieldInputSchema.parse({
      scope: String(formData.get("scope") ?? ""),
      label: String(formData.get("label") ?? ""),
      dataType: String(formData.get("dataType") ?? "TEXT"),
      helpText: String(formData.get("helpText") ?? ""),
      required: checkboxValue(formData, "required"),
      active: checkboxValue(formData, "active"),
      position: numberValue(formData, "position"),
      options: String(formData.get("options") ?? "")
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean),
    });
    await createAccountingCustomFieldDefinition(actionOrgId, parsed);
    revalidatePath("/accounting/customization");
  }

  async function createAutomationRuleAction(formData: FormData) {
    "use server";
    const { orgId: actionOrgId } = await requireAccountingRouteAccess(
      "/accounting/customization",
      ["accounting.settings.manage"],
    );
    const parsed = accountingAutomationRuleInputSchema.parse({
      name: String(formData.get("name") ?? ""),
      triggerType: String(formData.get("triggerType") ?? ""),
      targetScope: String(formData.get("targetScope") ?? ""),
      actionType: String(formData.get("actionType") ?? ""),
      conditionsJson: String(formData.get("conditionsJson") ?? ""),
      configurationJson: String(formData.get("configurationJson") ?? ""),
      active: checkboxValue(formData, "active"),
    });
    await createAccountingAutomationRule(actionOrgId, parsed);
    revalidatePath("/accounting/customization");
  }

  async function createWorkspaceModuleAction(formData: FormData) {
    "use server";
    const { orgId: actionOrgId } = await requireAccountingRouteAccess(
      "/accounting/customization",
      ["accounting.settings.manage"],
    );
    const parsed = accountingWorkspaceModuleInputSchema.parse({
      code: String(formData.get("code") ?? ""),
      name: String(formData.get("name") ?? ""),
      routePath: String(formData.get("routePath") ?? ""),
      description: String(formData.get("description") ?? ""),
      configurationJson: String(formData.get("configurationJson") ?? ""),
      active: checkboxValue(formData, "active"),
    });
    await createAccountingWorkspaceModule(actionOrgId, parsed);
    revalidatePath("/accounting/customization");
  }

  async function deleteFieldAction(formData: FormData) {
    "use server";
    const { orgId: actionOrgId } = await requireAccountingRouteAccess(
      "/accounting/customization",
      ["accounting.settings.manage"],
    );
    await deleteAccountingCustomFieldDefinition(
      actionOrgId,
      String(formData.get("id") ?? ""),
    );
    revalidatePath("/accounting/customization");
  }

  async function deleteAutomationAction(formData: FormData) {
    "use server";
    const { orgId: actionOrgId } = await requireAccountingRouteAccess(
      "/accounting/customization",
      ["accounting.settings.manage"],
    );
    await deleteAccountingAutomationRule(
      actionOrgId,
      String(formData.get("id") ?? ""),
    );
    revalidatePath("/accounting/customization");
  }

  async function deleteModuleAction(formData: FormData) {
    "use server";
    const { orgId: actionOrgId } = await requireAccountingRouteAccess(
      "/accounting/customization",
      ["accounting.settings.manage"],
    );
    await deleteAccountingWorkspaceModule(
      actionOrgId,
      String(formData.get("id") ?? ""),
    );
    revalidatePath("/accounting/customization");
  }

  return (
    <div className="space-y-4">
      <AccountingSection
        eyebrow="Custom fields"
        title="Accounting metadata registry"
        description="Define reusable custom fields for customers, vendors, items, documents, and payments without changing posting behavior."
        actions={
          <Link href="/api/accounting/custom-fields" className={linkClass}>
            API
          </Link>
        }
      >
        <form action={createCustomFieldAction} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label="Scope">
              <SelectInput name="scope" defaultValue="SALES_INVOICE">
                {["CUSTOMER", "VENDOR", "ITEM", "SALES_INVOICE", "PURCHASE_INVOICE", "PAYMENT", "JOURNAL_ENTRY", "QUOTATION"].map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Label">
              <TextInput name="label" required />
            </Field>
            <Field label="Data type">
              <SelectInput name="dataType" defaultValue="TEXT">
                {["TEXT", "TEXTAREA", "NUMBER", "DATE", "SELECT", "BOOLEAN"].map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Position">
              <TextInput defaultValue={0} min={0} name="position" type="number" />
            </Field>
            <Field label="Help text" span>
              <TextInput name="helpText" />
            </Field>
            <Field label="Options" span>
              <TextInput name="options" placeholder="Comma-separated select options" />
            </Field>
            <CheckboxField defaultChecked name="active" label="Active" />
            <CheckboxField name="required" label="Required" />
          </div>
          <Button type="submit">Add custom field</Button>
        </form>
        <AccountingTable>
          <thead>
            <tr>
              <th>Scope</th>
              <th>Label</th>
              <th>Key</th>
              <th>Type</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {workspace.customFields.map((field) => (
              <tr key={field.id}>
                <td>{field.scope}</td>
                <td>{field.label}</td>
                <td>{field.key}</td>
                <td>{field.dataType}</td>
                <td>{field.isActive ? "Active" : "Inactive"}</td>
                <td>
                  <form action={deleteFieldAction}>
                    <input name="id" type="hidden" value={field.id} />
                    <Button variant="inverse" type="submit">
                      Delete
                    </Button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingSection
        eyebrow="Automation"
        title="Accounting automation rules"
        description="Register trigger and action intent for notifications, exports, outbox recovery, and manual-review routing."
        actions={
          <Link href="/api/accounting/automation-rules" className={linkClass}>
            API
          </Link>
        }
      >
        <form action={createAutomationRuleAction} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label="Name">
              <TextInput name="name" required />
            </Field>
            <Field label="Trigger">
              <SelectInput defaultValue="DOCUMENT_APPROVED" name="triggerType">
                {["DOCUMENT_APPROVED", "PAYMENT_APPROVED", "REPORT_SCHEDULED", "PORTAL_PUBLISHED", "OUTBOX_FAILED", "PERIOD_CLOSED"].map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Scope">
              <SelectInput defaultValue="DOCUMENT" name="targetScope">
                {["DOCUMENT", "PAYMENT", "REPORT", "PORTAL", "OUTBOX", "PERIOD"].map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Action">
              <SelectInput defaultValue="QUEUE_EMAIL" name="actionType">
                {["QUEUE_EMAIL", "QUEUE_PORTAL_NOTIFICATION", "QUEUE_OUTBOX_RETRY", "FLAG_MANUAL_REVIEW", "GENERATE_REPORT_EXPORT"].map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </SelectInput>
            </Field>
            <Field label="Conditions JSON" span>
              <TextArea name="conditionsJson" rows={4} />
            </Field>
            <Field label="Configuration JSON" span>
              <TextArea name="configurationJson" rows={4} />
            </Field>
            <CheckboxField defaultChecked name="active" label="Active" />
          </div>
          <Button type="submit">Add automation rule</Button>
        </form>
        <AccountingTable>
          <thead>
            <tr>
              <th>Name</th>
              <th>Trigger</th>
              <th>Scope</th>
              <th>Action</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {workspace.automationRules.map((rule) => (
              <tr key={rule.id}>
                <td>{rule.name}</td>
                <td>{rule.triggerType}</td>
                <td>{rule.targetScope}</td>
                <td>{rule.actionType}</td>
                <td>{rule.isActive ? "Active" : "Inactive"}</td>
                <td>
                  <form action={deleteAutomationAction}>
                    <input name="id" type="hidden" value={rule.id} />
                    <Button variant="inverse" type="submit">Delete</Button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingSection
        eyebrow="Workspace modules"
        title="Accounting module registry"
        description="Track optional Accounting workspaces and owned route paths without enabling legacy posting paths."
        actions={
          <Link href="/api/accounting/workspace-modules" className={linkClass}>
            API
          </Link>
        }
      >
        <form action={createWorkspaceModuleAction} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Field label="Code">
              <TextInput name="code" required />
            </Field>
            <Field label="Name">
              <TextInput name="name" required />
            </Field>
            <Field label="Route path" span>
              <TextInput defaultValue="/accounting/" name="routePath" required />
            </Field>
            <Field label="Description" span>
              <TextInput name="description" />
            </Field>
            <Field label="Configuration JSON" span>
              <TextArea name="configurationJson" rows={4} />
            </Field>
            <CheckboxField defaultChecked name="active" label="Active" />
          </div>
          <Button type="submit">Add workspace module</Button>
        </form>
        <AccountingTable>
          <thead>
            <tr>
              <th>Code</th>
              <th>Name</th>
              <th>Route</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {workspace.workspaceModules.map((module) => (
              <tr key={module.id}>
                <td>{module.code}</td>
                <td>{module.name}</td>
                <td>{module.routePath}</td>
                <td>{module.isActive ? "Active" : "Inactive"}</td>
                <td>
                  <form action={deleteModuleAction}>
                    <input name="id" type="hidden" value={module.id} />
                    <Button variant="inverse" type="submit">Delete</Button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>
    </div>
  );
}
