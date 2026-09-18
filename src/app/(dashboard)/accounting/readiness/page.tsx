import type { ReactNode } from "react";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import {
  PRODUCTION_RESPONSIBILITY_ROLES,
  createDefaultPhase8Snapshot,
} from "@/modules/accounting/authorization-planning";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

function AccountingSection({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className={`${cardClass} p-5 space-y-4`}>
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
          {eyebrow}
        </p>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      {children}
    </section>
  );
}

function AccountingDetailList({ children }: { children: ReactNode }) {
  return (
    <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 [&>div>dt]:text-xs [&>div>dt]:font-medium [&>div>dt]:text-slate-500 dark:[&>div>dt]:text-slate-400 [&>div>dd]:text-sm [&>div>dd]:text-slate-900 dark:[&>div>dd]:text-slate-100 [&>div>dd]:mt-0.5">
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
      : normalized.includes("MISSING") ||
          normalized.includes("NOT_READY") ||
          normalized.includes("DISABLED") ||
          normalized.includes("UNREACHABLE")
        ? "danger"
        : normalized.includes("AWAITING") || normalized.includes("PENDING")
          ? "warning"
          : "neutral";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeTones[tone]}`}
    >
      {normalized.replaceAll("_", " ")}
    </span>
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

function AccountingAlert({
  children,
  variant = "info",
}: {
  children: ReactNode;
  variant?: "danger" | "info" | "success" | "warning";
}) {
  const tone: Record<string, string> = {
    danger:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-500/10 dark:text-red-400",
    info: "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-500/10 dark:text-emerald-400",
    warning:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-500/10 dark:text-amber-400",
  };
  return (
    <div role="alert" className={`rounded-xl border px-4 py-3 text-sm ${tone[variant] ?? tone.info}`}>
      {children}
    </div>
  );
}

const evidenceChecklist = [
  ["EVIDENCE-POLICY", "Policy authority and decision support"],
  ["EVIDENCE-BACKUP", "Backup scope, integrity and encryption"],
  ["EVIDENCE-RESTORE", "Independent isolated restoration"],
  ["EVIDENCE-CONFIGURATION", "Production configuration declaration"],
  ["EVIDENCE-MANIFEST", "Final real-source extraction manifest"],
  ["EVIDENCE-SECURITY", "Security and scope-isolation verification"],
  ["EVIDENCE-ACCEPTANCE", "Business and technical acceptance"],
  ["EVIDENCE-RELEASE", "Release commit and artifact digest"],
] as const;

export default async function AccountingReadinessPage() {
  const { orgId } = await requireAccountingRouteAccess(
    "/accounting/readiness",
    ["accounting.readiness.read"],
  );
  const snapshot = createDefaultPhase8Snapshot({
    organizationId: orgId,
    legalEntityId: "UNASSIGNED",
    environment: "PRODUCTION",
  });
  const approvedPolicies = snapshot.policies.filter(
    (policy) => policy.status === "APPROVED",
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          disabled
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          Prepare authorization request
        </button>
      </div>

      <AccountingAlert variant="danger">
        <strong>NOT_READY.</strong> Phase 8 is an evidence-intake and planning
        boundary only. It does not grant production authorization, enable a
        provider, execute migration, or begin cutover.
      </AccountingAlert>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Overall state</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">NOT_READY</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Critical evidence and human decisions are missing
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Governed policies
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {approvedPolicies} / {snapshot.policies.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            All decisions remain awaiting authorized human review
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Required roles</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            0 / {PRODUCTION_RESPONSIBILITY_ROLES.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No production identities are assigned automatically
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Authorization request
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">NOT_READY</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Request readiness is not production authorization
          </p>
        </div>
      </div>

      <AccountingSection
        eyebrow="01"
        title="Readiness boundary"
        description="The current snapshot is organization-scoped. A verified legal-entity scope and every critical dependency are still required."
      >
        <AccountingDetailList>
          <AccountingDetail label="Organization scope" value={orgId} />
          <AccountingDetail label="Legal-entity scope" value="Not selected" />
          <AccountingDetail
            label="Environment classification"
            value="Production planning only"
          />
          <AccountingDetail
            label="Production authorization"
            value={<AccountingStatus status="UNREACHABLE_IN_PHASE_8" />}
          />
          <AccountingDetail
            label="Cutover execution"
            value={<AccountingStatus status="DISABLED" />}
          />
          <AccountingDetail
            label="Providers and outbound delivery"
            value={<AccountingStatus status="DISABLED" />}
          />
        </AccountingDetailList>
      </AccountingSection>

      <AccountingSection
        eyebrow="02"
        title="Evidence checklist"
        description="Only independently verified metadata pointing to a secure external evidence location may satisfy a gate. Payloads are never stored here."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Requirement</th>
              <th>Evidence</th>
              <th>Review state</th>
            </tr>
          </thead>
          <tbody>
            {evidenceChecklist.map(([id, label]) => (
              <tr key={id}>
                <td>{id}</td>
                <td>{label}</td>
                <td>
                  <AccountingStatus status="MISSING" />
                </td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>

      <AccountingSection
        eyebrow="03"
        title="Policy governance"
        description="Each decision requires versioned rationale, supporting accepted evidence, an authoritative maker, and an independent checker."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Policy</th>
              <th>Version</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.policies.map((policy) => (
              <tr key={policy.policyId}>
                <td>{policy.policyId}</td>
                <td>{policy.version}</td>
                <td>
                  <AccountingStatus status={policy.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>

      <AccountingSection
        eyebrow="04"
        title="Responsibility assignments"
        description="Production roles require active non-placeholder identities, scoped permissions, acknowledgement, validity, and separation of duties."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Required role</th>
              <th>Assignment</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {PRODUCTION_RESPONSIBILITY_ROLES.map((role) => (
              <tr key={role}>
                <td>{role.replaceAll("_", " ")}</td>
                <td>Unassigned</td>
                <td>
                  <AccountingStatus status="MISSING" />
                </td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>

      <AccountingSection
        eyebrow="05"
        title="Infrastructure and source certification"
        description="A backup claim alone is insufficient. Isolated restore, exact reconciliation, configuration attestations, and a fresh real-source manifest are mandatory."
      >
        <AccountingDetailList>
          <AccountingDetail
            label="Backup and isolated restore"
            value={<AccountingStatus status="NOT_READY" />}
          />
          <AccountingDetail
            label="RPO and RTO evidence"
            value={<AccountingStatus status="MISSING" />}
          />
          <AccountingDetail
            label="Canonical reversal strategy"
            value={<AccountingStatus status="AWAITING_DECISION" />}
          />
          <AccountingDetail
            label="Configuration declaration"
            value={<AccountingStatus status="MISSING" />}
          />
          <AccountingDetail
            label="Real-source manifest"
            value={<AccountingStatus status="MISSING" />}
          />
          <AccountingDetail
            label="Exceptions"
            value="No exception can waive a critical control"
          />
        </AccountingDetailList>
      </AccountingSection>

      <AccountingSection
        eyebrow="06"
        title="Immutable audit timeline"
        description="Audit events contain actor, action, scope, object, outcome and tamper-evident chaining—never evidence payloads, secrets, PII, financial records, or connection strings."
      >
        <AccountingAlert>
          No Phase 8 audit events exist. External alert delivery remains
          disconnected.
        </AccountingAlert>
      </AccountingSection>
    </div>
  );
}
