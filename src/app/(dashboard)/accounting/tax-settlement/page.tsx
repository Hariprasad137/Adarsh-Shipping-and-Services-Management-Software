import Link from "next/link";
import { Calculator, FileSpreadsheet, Lock, Settings2 } from "lucide-react";
import { revalidatePath } from "next/cache";
import type { ReactNode } from "react";
import {
  type AccountingWorkflowCardItem,
  AccountingWorkflowCards,
} from "@/modules/accounting/components/accounting-workflow-cards";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingTaxSettlementWorkspace } from "@/modules/accounting/phase9-workspaces";
import { Button } from "@/components/ui/button";
import {
  transitionAccountingPeriodCloseRun,
  transitionAccountingStatutoryFilingPeriod,
} from "@/modules/accounting/tax-settlement";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const linkClass =
  "inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";
const fieldClass =
  "rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100";

function AccountingSection({
  children,
  description,
  eyebrow,
  title,
}: {
  children: ReactNode;
  description: string;
  eyebrow: string;
  title: string;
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

function AccountingTable({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={
          "w-full min-w-[900px] border-collapse text-sm " +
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

function AccountingEmptyTableRow({ children, colSpan }: { children: ReactNode; colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="!border-t-0">
        <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">{children}</div>
      </td>
    </tr>
  );
}

export default async function AccountingTaxSettlementPage() {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/tax-settlement",
    ["accounting.reports.view", "accounting.settings.manage"],
  );
  const workspace = await getAccountingTaxSettlementWorkspace(orgId);

  async function markFilingReadyAction(formData: FormData) {
    "use server";
    const access = await requireAccountingRouteAccess(
      "/accounting/tax-settlement",
      ["accounting.settings.manage", "accounting.reports.view"],
    );
    await transitionAccountingStatutoryFilingPeriod({
      orgId: access.orgId,
      actorId: access.userId,
      filingPeriodId: String(formData.get("filingPeriodId") ?? ""),
      expectedVersion:
        Number(String(formData.get("expectedVersion") ?? "").trim() || 0) ||
        undefined,
      nextStatus: "READY",
      reason: "Operational settlement review completed from the tax-settlement workspace.",
    });
    revalidatePath("/accounting/tax-settlement");
    revalidatePath("/accounting");
  }

  async function markFilingOpenAction(formData: FormData) {
    "use server";
    const access = await requireAccountingRouteAccess("/accounting/tax-settlement", [
      "accounting.settings.manage",
      "accounting.reports.view",
    ]);
    await transitionAccountingStatutoryFilingPeriod({
      orgId: access.orgId,
      actorId: access.userId,
      filingPeriodId: String(formData.get("filingPeriodId") ?? ""),
      expectedVersion:
        Number(String(formData.get("expectedVersion") ?? "").trim() || 0) ||
        undefined,
      nextStatus: "OPEN",
      reason: "Returned to open review from the tax-settlement workspace.",
    });
    revalidatePath("/accounting/tax-settlement");
    revalidatePath("/accounting");
  }

  async function markFilingFiledAction(formData: FormData) {
    "use server";
    const access = await requireAccountingRouteAccess("/accounting/tax-settlement", [
      "accounting.settings.manage",
      "accounting.reports.view",
    ]);
    await transitionAccountingStatutoryFilingPeriod({
      orgId: access.orgId,
      actorId: access.userId,
      filingPeriodId: String(formData.get("filingPeriodId") ?? ""),
      expectedVersion:
        Number(String(formData.get("expectedVersion") ?? "").trim() || 0) ||
        undefined,
      acknowledgementRef: String(formData.get("acknowledgementRef") ?? ""),
      nextStatus: "FILED",
      reason: "Marked filed from the tax-settlement workspace.",
    });
    revalidatePath("/accounting/tax-settlement");
    revalidatePath("/accounting");
  }

  async function markCloseRunReadyAction(formData: FormData) {
    "use server";
    const access = await requireAccountingRouteAccess("/accounting/tax-settlement", [
      "accounting.settings.manage",
      "accounting.reports.view",
    ]);
    await transitionAccountingPeriodCloseRun({
      orgId: access.orgId,
      actorId: access.userId,
      periodCloseRunId: String(formData.get("periodCloseRunId") ?? ""),
      expectedVersion:
        Number(String(formData.get("expectedVersion") ?? "").trim() || 0) ||
        undefined,
      nextStatus: "READY",
      reason: "Close checklist reviewed from the tax-settlement workspace.",
    });
    revalidatePath("/accounting/tax-settlement");
    revalidatePath("/accounting");
  }

  async function markCloseRunOpenAction(formData: FormData) {
    "use server";
    const access = await requireAccountingRouteAccess("/accounting/tax-settlement", [
      "accounting.settings.manage",
      "accounting.reports.view",
    ]);
    await transitionAccountingPeriodCloseRun({
      orgId: access.orgId,
      actorId: access.userId,
      periodCloseRunId: String(formData.get("periodCloseRunId") ?? ""),
      expectedVersion:
        Number(String(formData.get("expectedVersion") ?? "").trim() || 0) ||
        undefined,
      nextStatus: "OPEN",
      reason: "Returned close run to open review from the tax-settlement workspace.",
    });
    revalidatePath("/accounting/tax-settlement");
    revalidatePath("/accounting");
  }

  async function markCloseRunClosedAction(formData: FormData) {
    "use server";
    const access = await requireAccountingRouteAccess("/accounting/tax-settlement", [
      "accounting.settings.manage",
      "accounting.reports.view",
    ]);
    await transitionAccountingPeriodCloseRun({
      orgId: access.orgId,
      actorId: access.userId,
      periodCloseRunId: String(formData.get("periodCloseRunId") ?? ""),
      expectedVersion:
        Number(String(formData.get("expectedVersion") ?? "").trim() || 0) ||
        undefined,
      nextStatus: "CLOSED",
      reason: "Closed from the tax-settlement workspace after settlement review.",
    });
    revalidatePath("/accounting/tax-settlement");
    revalidatePath("/accounting");
  }

  async function markCloseRunReopenedAction(formData: FormData) {
    "use server";
    const access = await requireAccountingRouteAccess("/accounting/tax-settlement", [
      "accounting.settings.manage",
      "accounting.reports.view",
    ]);
    await transitionAccountingPeriodCloseRun({
      orgId: access.orgId,
      actorId: access.userId,
      periodCloseRunId: String(formData.get("periodCloseRunId") ?? ""),
      expectedVersion:
        Number(String(formData.get("expectedVersion") ?? "").trim() || 0) ||
        undefined,
      nextStatus: "REOPENED",
      reason: "Reopened from the tax-settlement workspace.",
    });
    revalidatePath("/accounting/tax-settlement");
    revalidatePath("/accounting");
  }

  const workflows = [
    {
      href: "/accounting/reports",
      title: "Accounting Reports",
      description:
        "Run the detailed GSTR and GST ledger reports that feed settlement and filing review.",
      icon: FileSpreadsheet,
    },
    {
      href: "/accounting/transaction-locking",
      title: "Transaction Locking",
      description:
        "Review the active lock boundary before finalizing filing and close controls.",
      icon: Lock,
    },
    caps["accounting.settings.manage"]
      ? {
          href: "/accounting/configuration/admin",
          title: "Tax and Filing Admin",
          description:
            "Maintain registrations, tax profiles, tax rules, statutory return profiles, and period-close runs.",
          icon: Settings2,
        }
      : null,
    {
      href: "/accounting/currency-adjustments",
      title: "Currency Adjustments",
      description:
        "Review FX evidence and foreign-currency subledger readiness before close.",
      icon: Calculator,
    },
  ].filter((value): value is AccountingWorkflowCardItem => value !== null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <Link href="/accounting/reports" className={linkClass}>
          Open reports
        </Link>
        {caps["accounting.settings.manage"] ? (
          <Link href="/accounting/configuration/admin" className={linkClass}>
            Config admin
          </Link>
        ) : null}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Active registrations
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {workspace.metrics.activeRegistrations}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active GST registrations in scope
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Open filing periods
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {workspace.metrics.openFilingPeriods}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Return periods still requiring filing or settlement review
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Validated tax profiles
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {workspace.metrics.validatedTaxProfiles}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Validated tax-profile versions ready for controlled use
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Current lock date
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {workspace.metrics.currentLockDate ?? "Not locked"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Current transaction-lock boundary
          </p>
        </div>
      </div>

      <AccountingSection
        eyebrow="Settlement control"
        title="Connected tax and close workflows"
        description="Keep statutory filing, tax reporting, close runs, and lock controls aligned during settlement review."
      >
        <AccountingWorkflowCards items={workflows} />
      </AccountingSection>
      <AccountingSection
        eyebrow="Current return summaries"
        title="GST reporting snapshot"
        description={`As of ${new Date(workspace.asOfDate).toLocaleDateString("en-IN")}, these summaries show the latest filing-period report outputs that are already available through the canonical report services.`}
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Report</th>
              <th>Period</th>
              <th>Count</th>
              <th>Taxable value</th>
              <th>Tax amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>GSTR-1</td>
              <td>
                {workspace.gstr1Period
                  ? `${workspace.gstr1Period.start} to ${workspace.gstr1Period.end}`
                  : "Unavailable"}
              </td>
              <td>{workspace.gstr1?.total?.count ?? "—"}</td>
              <td>{workspace.gstr1?.total?.taxableValue ?? "—"}</td>
              <td>{workspace.gstr1?.total?.taxAmount ?? "—"}</td>
            </tr>
            <tr>
              <td>GSTR-2B</td>
              <td>
                {workspace.gstr2bPeriod
                  ? `${workspace.gstr2bPeriod.start} to ${workspace.gstr2bPeriod.end}`
                  : "Unavailable"}
              </td>
              <td>{workspace.gstr2b?.count ?? "—"}</td>
              <td>{workspace.gstr2b?.taxableValue ?? "—"}</td>
              <td>{workspace.gstr2b?.taxAmount ?? "—"}</td>
            </tr>
            <tr>
              <td>GST ledger</td>
              <td>
                {workspace.gstLedgerPeriod
                  ? `${workspace.gstLedgerPeriod.start} to ${workspace.gstLedgerPeriod.end}`
                  : "Unavailable"}
              </td>
              <td>{workspace.gstLedgerCount}</td>
              <td>—</td>
              <td>—</td>
            </tr>
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingSection
        eyebrow="Filing periods"
        title="Recent statutory filing periods"
        description="Review filing status, due dates, and acknowledgement references before period close is treated as complete."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Return</th>
              <th>Legal entity</th>
              <th>Registration</th>
              <th>Period</th>
              <th>Due</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {workspace.filingPeriods.length === 0 ? (
              <AccountingEmptyTableRow colSpan={7}>
                No statutory filing periods are configured yet.
              </AccountingEmptyTableRow>
            ) : (
              workspace.filingPeriods.map((period) => (
                <tr key={period.id}>
                  <td>{period.periodLabel}</td>
                  <td>{period.legalEntity}</td>
                  <td>{period.registration}</td>
                  <td>{period.periodStart} to {period.periodEnd}</td>
                  <td>{period.dueDate ?? "—"}</td>
                  <td>{period.status.replaceAll("_", " ")}</td>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      {period.status === "OPEN" ? (
                        <form action={markFilingReadyAction} className="inline-flex items-center gap-2">
                          <input type="hidden" name="filingPeriodId" value={period.id} />
                          <input
                            type="hidden"
                            name="expectedVersion"
                            value={period.rowVersion}
                          />
                          <Button variant="inverse" type="submit">
                            Mark ready
                          </Button>
                        </form>
                      ) : null}
                      {period.status === "READY" ? (
                        <form action={markFilingFiledAction} className="inline-flex items-center gap-2">
                          <input type="hidden" name="filingPeriodId" value={period.id} />
                          <input
                            type="hidden"
                            name="expectedVersion"
                            value={period.rowVersion}
                          />
                          <input
                            className={fieldClass}
                            name="acknowledgementRef"
                            placeholder="Acknowledgement ref"
                            required
                          />
                          <Button type="submit">
                            Mark filed
                          </Button>
                        </form>
                      ) : null}
                      {period.status === "READY" ? (
                        <form action={markFilingOpenAction} className="inline-flex items-center gap-2">
                          <input type="hidden" name="filingPeriodId" value={period.id} />
                          <input
                            type="hidden"
                            name="expectedVersion"
                            value={period.rowVersion}
                          />
                          <Button variant="inverse" type="submit">
                            Reopen review
                          </Button>
                        </form>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingSection
        eyebrow="Close runs"
        title="Recent period close checkpoints"
        description={`There are ${workspace.metrics.customerProfiles} active customer finance profiles and ${workspace.metrics.vendorProfiles} active vendor finance profiles in the current subledger scope, so close readiness still depends on both AR and AP control coverage.`}
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Legal entity</th>
              <th>Period</th>
              <th>Close date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {workspace.closeRuns.length === 0 ? (
              <AccountingEmptyTableRow colSpan={5}>
                No period close runs are configured yet.
              </AccountingEmptyTableRow>
            ) : (
              workspace.closeRuns.map((run) => (
                <tr key={run.id}>
                  <td>{run.legalEntity}</td>
                  <td>{run.periodLabel}</td>
                  <td>{run.closeDate}</td>
                  <td>{run.status.replaceAll("_", " ")}</td>
                  <td>
                    <div className="flex flex-wrap items-center gap-2">
                      {run.status === "OPEN" || run.status === "REOPENED" ? (
                        <form action={markCloseRunReadyAction}>
                          <input type="hidden" name="periodCloseRunId" value={run.id} />
                          <input
                            type="hidden"
                            name="expectedVersion"
                            value={run.rowVersion}
                          />
                          <Button variant="inverse" type="submit">
                            Mark ready
                          </Button>
                        </form>
                      ) : null}
                      {run.status === "READY" ? (
                        <form action={markCloseRunClosedAction}>
                          <input type="hidden" name="periodCloseRunId" value={run.id} />
                          <input
                            type="hidden"
                            name="expectedVersion"
                            value={run.rowVersion}
                          />
                          <Button type="submit">
                            Close period
                          </Button>
                        </form>
                      ) : null}
                      {run.status === "READY" ? (
                        <form action={markCloseRunOpenAction}>
                          <input type="hidden" name="periodCloseRunId" value={run.id} />
                          <input
                            type="hidden"
                            name="expectedVersion"
                            value={run.rowVersion}
                          />
                          <Button variant="inverse" type="submit">
                            Return to open
                          </Button>
                        </form>
                      ) : null}
                      {run.status === "CLOSED" ? (
                        <form action={markCloseRunReopenedAction}>
                          <input type="hidden" name="periodCloseRunId" value={run.id} />
                          <input
                            type="hidden"
                            name="expectedVersion"
                            value={run.rowVersion}
                          />
                          <Button variant="inverse" type="submit">
                            Reopen period
                          </Button>
                        </form>
                      ) : null}
                    </div>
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
