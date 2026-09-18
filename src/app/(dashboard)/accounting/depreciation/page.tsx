import { AccountingPolicyGate } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingConfigurationOverview } from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function DepreciationRunsPage() {
  const { orgId } = await requireAccountingRouteAccess(
    "/accounting/depreciation",
  );
  const configuration = await getAccountingConfigurationOverview(orgId);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Operational asset sources
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {configuration.sourceCounts.assets.toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            AMS-owned candidates visible to Accounting
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Approved run policy
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">Required</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No rate, life, method, or residual value is inferred
          </p>
        </div>
      </div>

      <div
        role="alert"
        className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-4 py-3 text-sm text-(--frappe-primary-strong)"
      >
        Source readiness is visible without calculating depreciation or creating
        financial effects.
      </div>

      <AccountingPolicyGate
        configured={configuration.policyGates.depreciation}
        readiness={configuration.capabilityReadiness.depreciation}
        title="Depreciation run execution"
        description="The canonical rule and identity foundation exist, but Finance/CA-approved asset-book policy is absent."
        requirements={[
          "AMS asset and version evidence",
          "Companies Act and Income Tax book policy",
          "Approved method, useful life, rate, and residual value",
          "Expense and accumulated-depreciation mappings",
          "Statutory rounding and correction policy",
        ]}
      />
    </div>
  );
}
