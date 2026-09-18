import Link from "next/link";
import {
  DashboardInsightCard,
  DashboardInsightGrid,
  DashboardMiniBarChart,
  DashboardSegmentList,
} from "@/components/data-display/dashboard-insights";
import {
  AccountingWorkflowCards,
  type AccountingWorkflowCardItem,
} from "@/modules/accounting/components/accounting-workflow-cards";
import { getVisibleSectionById } from "@/lib/navigation";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingOperationalDashboard } from "@/modules/accounting/operational-queries";
import {
  getAccountingCurrencyControlWorkspace,
  getAccountingCustomizationWorkspace,
  getAccountingIntegrationWorkspace,
  getAccountingReportBuilderWorkspace,
  getAccountingTaxSettlementWorkspace,
} from "@/modules/accounting/phase9-workspaces";
import { ReceiptText } from "lucide-react";
import { getAccountingWorkspaceCatalogItem } from "@/modules/accounting/workspace-catalog";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

function sectionTitle(sectionLabel?: string) {
  if (!sectionLabel) return "Core workspaces";
  return `${sectionLabel} workspaces`;
}

function Section({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title?: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`${cardClass} p-5 space-y-4`}>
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
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function MetricTile({
  label,
  value,
  detail,
  href,
  actionLabel,
}: {
  label: string;
  value: string;
  detail: string;
  href: string;
  actionLabel: string;
}) {
  return (
    <div
      className={`${cardClass} p-4 space-y-2 flex flex-col justify-between`}
    >
      <div className="space-y-1">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
        </p>
        <p className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          {value}
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
      </div>
      <Link
        href={href}
        className="text-xs font-medium text-(--frappe-primary) hover:underline"
      >
        {actionLabel} →
      </Link>
    </div>
  );
}

function StatusBadge({ status }: { status: string | null | undefined }) {
  const normalized = (status ?? "UNKNOWN").toUpperCase();
  const tone =
    normalized.includes("PAID") ||
    normalized.includes("POSTED") ||
    normalized.includes("SUBMITTED") ||
    normalized.includes("ACTIVE") ||
    normalized.includes("OPEN") ||
    normalized.includes("APPROVED")
      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
      : normalized.includes("CANCEL") ||
          normalized.includes("REJECT") ||
          normalized.includes("INACTIVE") ||
          normalized.includes("OVERDUE")
        ? "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400"
        : normalized.includes("DRAFT") ||
            normalized.includes("PENDING") ||
            normalized.includes("PART")
          ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400"
          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300";

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}
    >
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800";

export default async function AccountingDashboardPage() {
  const { caps, orgId } = await requireAccountingRouteAccess("/accounting");
  const [
    dashboard,
    currencyWorkspace,
    taxSettlementWorkspace,
    reportBuilderWorkspace,
    integrationWorkspace,
    customizationWorkspace,
  ] = await Promise.all([
    getAccountingOperationalDashboard(orgId),
    getAccountingCurrencyControlWorkspace(orgId),
    getAccountingTaxSettlementWorkspace(orgId),
    getAccountingReportBuilderWorkspace(orgId),
    getAccountingIntegrationWorkspace(orgId),
    getAccountingCustomizationWorkspace(orgId),
  ]);
  const section = getVisibleSectionById(caps, "accounting");
  const groupedWorkflows = (section?.items ?? []).reduce<
    Array<{ label?: string; items: AccountingWorkflowCardItem[] }>
  >((groups, item) => {
    const currentGroup = groups.at(-1);
    if (!currentGroup || currentGroup.label !== item.sectionLabel) {
      groups.push({ label: item.sectionLabel, items: [] });
    }

    groups[groups.length - 1]!.items.push({
      href: item.href,
      title: item.label,
      description:
        getAccountingWorkspaceCatalogItem(item.href)?.description ??
        "Open this accounting workspace.",
      icon:
        getAccountingWorkspaceCatalogItem(item.href)?.workflowIcon ??
        ReceiptText,
    });

    return groups;
  }, []);
  const foreignCurrencyProfiles =
    currencyWorkspace.customerForeign.length +
    currencyWorkspace.vendorForeign.length;
  const activeExportProfiles = reportBuilderWorkspace.exportProfiles.filter(
    (profile) => profile.isActive,
  ).length;
  const activeSourceMappings = integrationWorkspace.sourceMappings.filter(
    (profile) => profile.isActive,
  ).length;
  const activeCustomFields = customizationWorkspace.customFields.filter(
    (field) => field.isActive,
  ).length;
  const activeAutomationRules = customizationWorkspace.automationRules.filter(
    (rule) => rule.isActive,
  ).length;

  return (
    <div className="space-y-4">
      {caps["accounting.settings.manage"] ? (
        <div className="flex justify-end">
          <Link
            href="/accounting/configuration"
            className="inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <span className="whitespace-nowrap">Configuration</span>
          </Link>
        </div>
      ) : null}

      <Section
        eyebrow="Command centre"
        title="Operational position"
        description={`Live accounting queues and controls for your role. Counts as of ${new Date(dashboard.asOf).toLocaleString("en-IN")}.`}
      >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
        <MetricTile
          label="Drafts requiring action"
          value={dashboard.metrics.drafts.toLocaleString("en-IN")}
          detail="Legacy compatibility drafts awaiting canonical preparation"
          href="/accounting/sales-invoices"
          actionLabel="Open document drafts"
        />
        {(caps["accounting.document.approve"] ||
          caps["accounting.payment.approve"]) && (
          <MetricTile
            label="Pending approvals"
            value={dashboard.metrics.pendingApprovals.toLocaleString("en-IN")}
            detail="Canonical documents and payments"
            href="/accounting/approvals"
            actionLabel="Open approval inbox"
          />
        )}
        {caps["accounting.payment.read"] && (
          <MetricTile
            label="Unapplied payments"
            value={dashboard.metrics.unappliedPayments.toLocaleString("en-IN")}
            detail="Posted receipts and payments with an unapplied balance"
            href="/accounting/allocations"
            actionLabel="Open allocation workbench"
          />
        )}
        {caps["accounting.audit.read"] && (
          <MetricTile
            label="Posting attention"
            value={dashboard.metrics.postingAttention.toLocaleString("en-IN")}
            detail="Retryable, failed, rejected, or manual-review requests"
            href="/accounting/manual-review"
            actionLabel="Open posting attention"
          />
        )}
        {(caps["accounting.outbox.retry"] ||
          caps["accounting.outbox.manual-review"]) && (
          <MetricTile
            label="Outbox review"
            value={dashboard.metrics.outboxReview.toLocaleString("en-IN")}
            detail="Failed, dead-letter, or manual-review events"
            href="/accounting/outbox"
            actionLabel="Open Accounting outbox"
          />
        )}
        {caps["accounting.recurring-occurrence.process"] && (
          <MetricTile
            label="Scheduled attention"
            value={dashboard.metrics.scheduledAttention.toLocaleString("en-IN")}
            detail="Due or failed guarded occurrences"
            href="/accounting/recurring"
            actionLabel="Open recurring operations"
          />
        )}
      </div>

        <div>
        <DashboardInsightGrid>
          <DashboardInsightCard
            eyebrow="Queue health"
            title="Primary workload split"
            detail="A compact split of the most important accounting queues."
            chart={(
              <DashboardMiniBarChart
                items={[
                  { label: "Drafts", value: dashboard.metrics.drafts, tone: "warning" },
                  { label: "Approvals", value: dashboard.metrics.pendingApprovals, tone: "accent" },
                  { label: "Unapplied", value: dashboard.metrics.unappliedPayments, tone: "info" },
                  { label: "Outbox review", value: dashboard.metrics.outboxReview, tone: "danger" },
                ]}
              />
            )}
          />
          <DashboardInsightCard
            eyebrow="Phase 9 control"
            title="Late-phase readiness"
            detail="Newer statutory and integration layers stay visible without making the page feel like a wall of cards."
            chart={(
              <DashboardSegmentList
                items={[
                  { label: "FX profiles", value: foreignCurrencyProfiles, tone: "info" },
                  { label: "Open filing periods", value: taxSettlementWorkspace.metrics.openFilingPeriods, tone: "warning" },
                  { label: "Export profiles", value: activeExportProfiles, tone: "accent" },
                  { label: "Source mappings", value: activeSourceMappings, tone: "success" },
                ]}
              />
            )}
          />
        </DashboardInsightGrid>
        </div>
      </Section>

      <Section
        eyebrow="Recent activity"
        title="Audit timeline"
        description="Latest bounded, tenant-scoped canonical Accounting events."
      >
        <ul className="divide-y divide-slate-200/90 dark:divide-slate-800">
          {dashboard.recentActivity.length ? (
            dashboard.recentActivity.map((event) => (
              <li
                className="flex items-center justify-between gap-4 py-2.5 text-sm"
                key={`top-${event.id}`}
              >
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {event.action.replaceAll("_", " ")}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {event.entityType} · {event.actor}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {new Date(event.occurredAt).toLocaleString("en-IN")}
                  </span>
                  <StatusBadge status="AUDITED" />
                </div>
              </li>
            ))
          ) : (
            <li className="py-2.5 text-sm text-slate-500 dark:text-slate-400">
              No canonical Accounting activity has been recorded.
            </li>
          )}
        </ul>
      </Section>

      <Section
        eyebrow="Late-phase controls"
        title="Connected statutory &amp; integration workspaces"
        description="Higher-order Finance controls — statutory readiness, reporting setup, integrations, and workspace customization — with their current live signal."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <th className={tableHeadClass}>Workspace</th>
                <th className={tableHeadClass}>Live signal</th>
                <th className={tableHeadClass}>Coverage</th>
                <th className={tableHeadClass}>Route</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className={tableCellClass}>Currency adjustments</td>
                <td className={tableCellClass}>
                  {foreignCurrencyProfiles} foreign-currency profiles
                </td>
                <td className={tableCellClass}>
                  FX visibility and recent close checkpoints
                </td>
                <td className={tableCellClass}>
                  <Link
                    href="/accounting/currency-adjustments"
                    className="font-medium text-(--frappe-primary) hover:underline"
                  >
                    Open
                  </Link>
                </td>
              </tr>
              <tr>
                <td className={tableCellClass}>Tax settlement</td>
                <td className={tableCellClass}>
                  {taxSettlementWorkspace.metrics.openFilingPeriods} open
                  periods
                </td>
                <td className={tableCellClass}>
                  Registrations, GST summaries, close runs, lock date
                </td>
                <td className={tableCellClass}>
                  <Link
                    href="/accounting/tax-settlement"
                    className="font-medium text-(--frappe-primary) hover:underline"
                  >
                    Open
                  </Link>
                </td>
              </tr>
              <tr>
                <td className={tableCellClass}>Report builder</td>
                <td className={tableCellClass}>
                  {activeExportProfiles} active export profiles
                </td>
                <td className={tableCellClass}>
                  Saved reporting outputs and close evidence
                </td>
                <td className={tableCellClass}>
                  <Link
                    href="/accounting/report-builder"
                    className="font-medium text-(--frappe-primary) hover:underline"
                  >
                    Open
                  </Link>
                </td>
              </tr>
              <tr>
                <td className={tableCellClass}>Integrations</td>
                <td className={tableCellClass}>
                  {activeSourceMappings} active mappings
                </td>
                <td className={tableCellClass}>
                  Inbound and outbound accounting integration coverage
                </td>
                <td className={tableCellClass}>
                  <Link
                    href="/accounting/integrations"
                    className="font-medium text-(--frappe-primary) hover:underline"
                  >
                    Open
                  </Link>
                </td>
              </tr>
              <tr>
                <td className={tableCellClass}>Customization</td>
                <td className={tableCellClass}>
                  {activeCustomFields + activeAutomationRules} active controls
                </td>
                <td className={tableCellClass}>
                  Custom fields, automation rules, workspace modules
                </td>
                <td className={tableCellClass}>
                  <Link
                    href="/accounting/customization"
                    className="font-medium text-(--frappe-primary) hover:underline"
                  >
                    Open
                  </Link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        eyebrow="Statutory checkpoints"
        title="Recent filing and close activity"
        description="Use the newest filing periods and close runs as the operating heartbeat for statutory and period-end follow-through."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse">
            <thead>
              <tr>
                <th className={tableHeadClass}>Type</th>
                <th className={tableHeadClass}>Reference</th>
                <th className={tableHeadClass}>Window</th>
                <th className={tableHeadClass}>Status</th>
              </tr>
            </thead>
            <tbody>
              {taxSettlementWorkspace.filingPeriods.slice(0, 5).map((period) => (
                <tr key={`filing-${period.id}`}>
                  <td className={tableCellClass}>{period.returnType}</td>
                  <td className={tableCellClass}>{period.registration}</td>
                  <td className={tableCellClass}>
                    {period.periodStart} to {period.periodEnd}
                  </td>
                  <td className={tableCellClass}>
                    <StatusBadge status={period.status} />
                  </td>
                </tr>
              ))}
              {taxSettlementWorkspace.closeRuns.slice(0, 5).map((run) => (
                <tr key={`close-${run.id}`}>
                  <td className={tableCellClass}>Close run</td>
                  <td className={tableCellClass}>{run.legalEntity}</td>
                  <td className={tableCellClass}>{run.closeDate}</td>
                  <td className={tableCellClass}>
                    <StatusBadge status={run.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section
        eyebrow="Workspace navigation"
        title="Accounting workspaces"
        description="Every Accounting route currently available to your role, grouped for direct access."
      >
        <div className="space-y-6">
          {groupedWorkflows.map((group, index) => (
            <section className="space-y-4" key={`${group.label ?? "core"}-${index}`}>
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                {sectionTitle(group.label)}
              </h3>
              <AccountingWorkflowCards items={group.items} />
            </section>
          ))}
        </div>
      </Section>
    </div>
  );
}
