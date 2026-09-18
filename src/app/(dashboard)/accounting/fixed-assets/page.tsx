import Link from "next/link";
import { BookOpenText, Calculator, RefreshCcw, Settings2 } from "lucide-react";
import { AccountingPolicyGate } from "@/modules/accounting/components/accounting-operational-views";
import {
  type AccountingWorkflowCardItem,
  AccountingWorkflowCards,
} from "@/modules/accounting/components/accounting-workflow-cards";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingConfigurationOverview } from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function FixedAssetsPage() {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/fixed-assets",
  );
  const configuration = await getAccountingConfigurationOverview(orgId);

  const workflows = [
    {
      href: "/accounting/depreciation",
      title: "Depreciation Runs",
      description:
        "Review current depreciation readiness and the active policy gate.",
      icon: Calculator,
    },
    caps["accounting.settings.manage"]
      ? {
          href: "/accounting/configuration/admin",
          title: "Asset Book Admin",
          description:
            "Maintain financial assets, asset books, and depreciation evidence.",
          icon: Settings2,
        }
      : null,
    caps["accounting.account.read"]
      ? {
          href: "/accounting/accounts",
          title: "Chart of Accounts",
          description:
            "Confirm depreciation expense and accumulated-depreciation mappings.",
          icon: BookOpenText,
        }
      : null,
    {
      href: "/accounting/bulk-update",
      title: "Bulk Update",
      description:
        "Return to the accountant maintenance hub for adjacent controlled updates.",
      icon: RefreshCcw,
    },
  ].filter((value): value is AccountingWorkflowCardItem => value !== null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <Link
          href="/accounting/depreciation"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Open depreciation
        </Link>
        {caps["accounting.settings.manage"] ? (
          <Link
            href="/accounting/configuration/admin"
            className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Open asset admin
          </Link>
        ) : null}
      </div>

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
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Policy gate</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {configuration.policyGates.depreciation ? "Configured" : "Required"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Depreciation execution remains gated without approved policy
          </p>
        </div>
      </div>

      <div
        role="alert"
        className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-4 py-3 text-sm text-(--frappe-primary-strong)"
      >
        Fixed-asset readiness is available here without inventing unsupported
        direct depreciation posting or automatic asset-book calculations.
      </div>

      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Accountant
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Connected fixed-asset workflows
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            These connectors keep asset accounting grouped under Accountant while
            reusing the live depreciation and configuration foundations.
          </p>
        </div>
        <AccountingWorkflowCards items={workflows} />
      </section>

      <AccountingPolicyGate
        configured={configuration.policyGates.depreciation}
        readiness={configuration.capabilityReadiness.depreciation}
        title="Fixed-asset depreciation execution"
        description="The canonical rule and identity foundation exist, but Finance/CA-approved asset-book policy is still required before depreciation effects are permitted."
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
