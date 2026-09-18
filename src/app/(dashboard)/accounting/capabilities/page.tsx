import Link from "next/link";
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import {
  type AccountingCapabilityPolicyListItem,
  getAccountingCapabilityPolicyEditor,
  listAccountingCapabilityPolicies,
  listAccountingCapabilityPolicyAudit,
  ACCOUNTING_CAPABILITY_CODES,
} from "@/modules/accounting/capability-policies";
import {
  approveAccountingCapabilityPolicyAction,
  rejectAccountingCapabilityPolicyAction,
  revokeAccountingCapabilityPolicyAction,
  saveAccountingCapabilityPolicyDraftAction,
  submitAccountingCapabilityPolicyAction,
  supersedeAccountingCapabilityPolicyAction,
} from "@/modules/accounting/capability-policy-actions";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingConfigurationOverview } from "@/modules/accounting/operational-queries";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 disabled:opacity-60 disabled:cursor-not-allowed";

function AccountingSection({
  actions,
  children,
  description,
  eyebrow,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  description?: ReactNode;
  eyebrow?: string;
  title?: ReactNode;
}) {
  return (
    <section className={cn(cardClass, "p-5 space-y-4")}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          {eyebrow ? (
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
              {eyebrow}
            </p>
          ) : null}
          {title ? (
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {title}
            </h2>
          ) : null}
          {description ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
          ) : null}
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

function AccountingField({
  children,
  hint,
  htmlFor,
  label,
}: {
  children: ReactNode;
  hint?: ReactNode;
  htmlFor?: string;
  label?: ReactNode;
}) {
  return (
    <div className="space-y-1">
      {label ? (
        <label className="text-xs font-medium text-slate-600 dark:text-slate-400" htmlFor={htmlFor}>
          {label}
        </label>
      ) : null}
      {children}
      {hint ? <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
    </div>
  );
}

function AccountingInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldClass, className)} {...props} />;
}

function AccountingTextarea({
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(fieldClass, "font-mono text-xs", className)}
      {...props}
    />
  );
}

function AccountingSelect({
  children,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldClass, className)} {...props}>
      {children}
    </select>
  );
}

function AccountingActionLink({
  children,
  className,
  href,
}: {
  children: ReactNode;
  className?: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800",
        className,
      )}
    >
      {children}
    </Link>
  );
}

function AccountingTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={cn(
          "w-full min-w-[1080px] border-collapse text-sm",
          "[&_thead_th]:bg-slate-50 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-slate-500",
          "dark:[&_thead_th]:bg-slate-800/40 dark:[&_thead_th]:text-slate-400",
          "[&_tbody_td]:border-t [&_tbody_td]:border-slate-200/90 [&_tbody_td]:px-3 [&_tbody_td]:py-2.5 [&_tbody_td]:align-top [&_tbody_td]:text-slate-700",
          "dark:[&_tbody_td]:border-slate-800 dark:[&_tbody_td]:text-slate-300",
        )}
      >
        {children}
      </table>
    </div>
  );
}

function AccountingDetailList({ children }: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 [&>div>dt]:text-xs [&>div>dt]:font-medium [&>div>dt]:text-slate-500 dark:[&>div>dt]:text-slate-400 [&>div>dd]:text-sm [&>div>dd]:text-slate-900 dark:[&>div>dd]:text-slate-100 [&>div>dd]:mt-0.5">
      {children}
    </dl>
  );
}

function AccountingDetail({ label, value }: { label: ReactNode; value: ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value ?? "—"}</dd>
    </div>
  );
}

const badgeTones: Record<string, string> = {
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

function AccountingStatus({ status }: { status: string | null | undefined }) {
  const normalized = (status ?? "UNKNOWN").toUpperCase();
  const tone =
    normalized.includes("APPROVED") || normalized.includes("READY")
      ? "success"
      : normalized.includes("REJECTED") ||
          normalized.includes("REVOKED") ||
          normalized.includes("EXPIRED")
        ? "danger"
        : normalized.includes("DRAFT") || normalized.includes("PENDING")
          ? "warning"
          : "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        badgeTones[tone],
      )}
    >
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

function AccountingAlert({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-4 py-3 text-sm text-(--frappe-primary-strong)"
    >
      {children}
    </div>
  );
}

function AccountingFormActions({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-2">{children}</div>;
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default async function AccountingCapabilityPoliciesPage({
  searchParams,
}: {
  searchParams: Promise<{
    capability?: string;
    legalEntityId?: string;
    status?: string;
    edit?: string;
  }>;
}) {
  const { orgId } = await requireAccountingRouteAccess("/accounting/capabilities");
  const params = await searchParams;
  const configuration = await getAccountingConfigurationOverview(orgId);
  const policies = await listAccountingCapabilityPolicies(orgId, {
    capabilityCode:
      params.capability &&
      ACCOUNTING_CAPABILITY_CODES.includes(params.capability as never)
        ? (params.capability as (typeof ACCOUNTING_CAPABILITY_CODES)[number])
        : null,
    legalEntityId: params.legalEntityId ?? null,
    status: params.status ?? null,
  });
  const editor = params.edit
    ? await getAccountingCapabilityPolicyEditor(orgId, params.edit)
    : null;
  const audit = editor
    ? await listAccountingCapabilityPolicyAudit(orgId, editor.id)
    : [];

  async function rejectSelectedPolicy(formData: FormData) {
    "use server";
    if (!editor) return;
    await rejectAccountingCapabilityPolicyAction(
      editor.id,
      editor.rowVersion,
      String(formData.get("reason") ?? ""),
    );
  }

  async function saveSelectedPolicyDraft(formData: FormData) {
    "use server";
    await saveAccountingCapabilityPolicyDraftAction(formData);
  }

  async function submitSelectedPolicy() {
    "use server";
    if (!editor) return;
    await submitAccountingCapabilityPolicyAction(editor.id, editor.rowVersion);
  }

  async function approveSelectedPolicy() {
    "use server";
    if (!editor) return;
    await approveAccountingCapabilityPolicyAction(editor.id, editor.rowVersion);
  }

  async function supersedeSelectedPolicy() {
    "use server";
    if (!editor) return;
    await supersedeAccountingCapabilityPolicyAction(editor.id);
  }

  async function revokeSelectedPolicy(formData: FormData) {
    "use server";
    if (!editor) return;
    await revokeAccountingCapabilityPolicyAction(
      editor.id,
      editor.rowVersion,
      String(formData.get("reason") ?? ""),
    );
  }

  const defaultConfiguration = JSON.stringify(
    {
      enabled: false,
      mode: "ACTIVE",
      allowOrganisationFallback: true,
      checklist: [
        {
          code: "APPROVAL",
          label: "Independent approval evidence",
          status: "PENDING",
        },
      ],
      blockers: ["Approved operational configuration is still required."],
      warnings: [],
      notes: "",
    },
    null,
    2,
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <AccountingActionLink href="/accounting/configuration">
          Back to configuration
        </AccountingActionLink>
      </div>

      <AccountingAlert>
        Capability activation remains fail-closed until an approved,
        effective, hash-valid policy is present. Saving a draft does not enable
        any workflow.
      </AccountingAlert>

      <AccountingSection
        eyebrow="Filters"
        title="Capability policy registry"
        description="Filter the versioned policy register by capability, scope, and lifecycle state."
      >
        <form className="space-y-4" method="get">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <AccountingField label="Capability" htmlFor="capability-filter">
              <AccountingSelect
                id="capability-filter"
                name="capability"
                defaultValue={params.capability ?? ""}
              >
                <option value="">All capabilities</option>
                {ACCOUNTING_CAPABILITY_CODES.map((capability) => (
                  <option key={capability} value={capability}>
                    {capability.replaceAll("_", " ")}
                  </option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Legal entity" htmlFor="legal-entity-filter">
              <AccountingSelect
                id="legal-entity-filter"
                name="legalEntityId"
                defaultValue={params.legalEntityId ?? ""}
              >
                <option value="">All scopes</option>
                <option value="__ORG_WIDE__">Organisation wide only</option>
                {configuration.legalEntities.map((entity) => (
                  <option key={entity.id} value={entity.id}>
                    {entity.code} — {entity.legalName}
                  </option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Status" htmlFor="status-filter">
              <AccountingSelect
                id="status-filter"
                name="status"
                defaultValue={params.status ?? ""}
              >
                <option value="">All statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="PENDING_APPROVAL">Pending approval</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
                <option value="REVOKED">Revoked</option>
                <option value="SUPERSEDED">Superseded</option>
                <option value="EXPIRED">Expired</option>
              </AccountingSelect>
            </AccountingField>
          </div>
          <AccountingFormActions>
            <Button variant="inverse" type="submit">
              Apply filters
            </Button>
            <AccountingActionLink href="/accounting/capabilities">
              Clear filters
            </AccountingActionLink>
          </AccountingFormActions>
        </form>
      </AccountingSection>

      <AccountingSection
        eyebrow={editor ? "Edit or review" : "Create draft"}
        title={
          editor
            ? `${editor.capabilityCode.replaceAll("_", " ")} v${editor.version}`
            : "New capability policy draft"
        }
        description="Drafts remain editable until submitted. Approved policies can only be superseded or revoked."
      >
        <form action={saveSelectedPolicyDraft} className="space-y-4">
          <input type="hidden" name="policyId" value={editor?.id ?? ""} />
          <input
            type="hidden"
            name="expectedVersion"
            value={editor?.rowVersion ?? ""}
          />
          <input
            type="hidden"
            name="supersedesId"
            value={editor?.status === "APPROVED" ? editor.id : ""}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <AccountingField label="Capability" htmlFor="capability-code">
              <AccountingSelect
                id="capability-code"
                name="capabilityCode"
                defaultValue={editor?.capabilityCode ?? "RECURRING_GENERATION"}
                disabled={Boolean(editor && editor.status !== "DRAFT")}
              >
                {ACCOUNTING_CAPABILITY_CODES.map((capability) => (
                  <option key={capability} value={capability}>
                    {capability.replaceAll("_", " ")}
                  </option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Legal entity scope" htmlFor="legal-entity-id">
              <AccountingSelect
                id="legal-entity-id"
                name="legalEntityId"
                defaultValue={editor?.legalEntityId ?? ""}
                disabled={Boolean(editor && editor.status !== "DRAFT")}
              >
                <option value="">Organisation wide</option>
                {configuration.legalEntities.map((entity) => (
                  <option key={entity.id} value={entity.id}>
                    {entity.code} — {entity.legalName}
                  </option>
                ))}
              </AccountingSelect>
            </AccountingField>
            <AccountingField label="Effective from" htmlFor="effective-from">
              <AccountingInput
                id="effective-from"
                name="effectiveFrom"
                type="date"
                defaultValue={editor?.effectiveFrom ?? ""}
                disabled={Boolean(editor && editor.status !== "DRAFT")}
              />
            </AccountingField>
            <AccountingField label="Effective to" htmlFor="effective-to">
              <AccountingInput
                id="effective-to"
                name="effectiveTo"
                type="date"
                defaultValue={editor?.effectiveTo ?? ""}
                disabled={Boolean(editor && editor.status !== "DRAFT")}
              />
            </AccountingField>
          </div>
          <AccountingField
            label="Configuration JSON"
            htmlFor="configuration-json"
            hint="The hash is recalculated server-side before every save and read."
          >
            <AccountingTextarea
              id="configuration-json"
              name="configurationJson"
              defaultValue={editor?.configurationJson ?? defaultConfiguration}
              rows={16}
              disabled={Boolean(editor && editor.status !== "DRAFT")}
            />
          </AccountingField>
          <AccountingFormActions>
            <Button
              type="submit"
              disabled={Boolean(editor && editor.status !== "DRAFT")}
            >
              {editor ? "Save draft" : "Create draft"}
            </Button>
          </AccountingFormActions>
        </form>

        {editor ? (
          <AccountingDetailList>
            <AccountingDetail label="Current status" value={<AccountingStatus status={editor.status} />} />
            <AccountingDetail label="Current readiness" value={<AccountingStatus status={editor.readiness.uiStatus} />} />
            <AccountingDetail label="Configuration hash" value={editor.configurationHash} />
            <AccountingDetail label="Row version" value={editor.rowVersion} />
          </AccountingDetailList>
        ) : null}

        {editor?.status === "DRAFT" ? (
          <form action={submitSelectedPolicy}>
            <Button variant="inverse" type="submit">
              Submit for approval
            </Button>
          </form>
        ) : null}

        {editor?.status === "APPROVED" ? (
          <form action={supersedeSelectedPolicy}>
            <Button variant="inverse" type="submit">
              Supersede with new draft
            </Button>
          </form>
        ) : null}
      </AccountingSection>

      {editor?.status === "PENDING_APPROVAL" ? (
        <AccountingSection
          eyebrow="Review"
          title="Independent approval"
          description="Approvers must remain distinct from the draft creator."
        >
          <AccountingFormActions>
            <form action={approveSelectedPolicy}>
              <Button type="submit">
                Approve policy
              </Button>
            </form>
            <form action={rejectSelectedPolicy} className="space-y-2">
              <AccountingField label="Rejection reason" htmlFor="reject-reason">
                <AccountingTextarea id="reject-reason" name="reason" rows={3} />
              </AccountingField>
              <Button variant="destructive" type="submit">
                Reject policy
              </Button>
            </form>
          </AccountingFormActions>
        </AccountingSection>
      ) : null}

      {editor?.status === "APPROVED" ? (
        <AccountingSection
          eyebrow="Revocation"
          title="Revoke approved policy"
          description="Revocation preserves history and keeps the capability fail-closed until a replacement is approved."
        >
          <form action={revokeSelectedPolicy} className="space-y-2">
            <AccountingField label="Revocation reason" htmlFor="revoke-reason">
              <AccountingTextarea id="revoke-reason" name="reason" rows={3} />
            </AccountingField>
            <Button variant="destructive" type="submit">
              Revoke policy
            </Button>
          </form>
        </AccountingSection>
      ) : null}

      {editor ? (
        <AccountingSection
          eyebrow="Audit"
          title="Capability policy history"
          description="Maker, checker, revocation, and supersession activity are preserved in the Accounting audit log."
        >
          <ul className="divide-y divide-slate-200/90 dark:divide-slate-800">
            {audit.length === 0 ? (
              <li className="py-2.5 text-sm text-slate-500 dark:text-slate-400">
                No audit events are available for this policy yet.
              </li>
            ) : (
              audit.map((entry) => (
                <li
                  className="flex items-center justify-between gap-4 py-2.5 text-sm"
                  key={entry.id}
                >
                  <div>
                    <b className="text-slate-900 dark:text-slate-100">
                      {entry.action.replaceAll("_", " ")}
                    </b>
                    <small className="block text-xs text-slate-500 dark:text-slate-400">
                      {entry.actor}
                    </small>
                  </div>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatDateTime(entry.occurredAt)}
                  </span>
                </li>
              ))
            )}
          </ul>
        </AccountingSection>
      ) : null}

      <AccountingSection
        eyebrow="Registry"
        title="Versioned capability policies"
        description="Each row shows the current policy lifecycle, effective scope, configuration hash, and evaluated readiness."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Capability</th>
              <th>Scope</th>
              <th>Version</th>
              <th>Status</th>
              <th>Readiness</th>
              <th>Effective dates</th>
              <th>Hash</th>
              <th>Maker / checker</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {policies.length === 0 ? (
              <tr>
                <td colSpan={9} className="!border-t-0">
                  <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    No capability policies match these filters.
                  </div>
                </td>
              </tr>
            ) : (
              policies.map((policy: AccountingCapabilityPolicyListItem) => (
                <tr key={policy.id}>
                  <td>{policy.capabilityCode.replaceAll("_", " ")}</td>
                  <td>{policy.legalEntityLabel}</td>
                  <td>{policy.version}</td>
                  <td>
                    <AccountingStatus status={policy.status} />
                  </td>
                  <td>
                    <AccountingStatus status={policy.readiness.uiStatus} />
                  </td>
                  <td>
                    <div className="flex flex-col gap-1">
                      <span>{policy.effectiveFrom}</span>
                      <small>{policy.effectiveTo ?? "Open ended"}</small>
                    </div>
                  </td>
                  <td>
                    <code className="text-xs">{policy.configurationHash}</code>
                  </td>
                  <td>
                    <div className="flex flex-col gap-1">
                      <span>{policy.createdByName}</span>
                      <small>{policy.approvedByName ?? "Not approved"}</small>
                    </div>
                  </td>
                  <td>
                    <AccountingActionLink
                      href={`/accounting/capabilities?edit=${policy.id}`}
                    >
                      Review
                    </AccountingActionLink>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </AccountingTable>
      </AccountingSection>
    </div>
  );
}
