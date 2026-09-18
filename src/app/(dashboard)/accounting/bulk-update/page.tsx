import Link from "next/link";
import {
  BookOpenText,
  Calculator,
  Lock,
  RefreshCcw,
  Repeat2,
} from "lucide-react";
import {
  type AccountingWorkflowCardItem,
  AccountingWorkflowCards,
} from "@/modules/accounting/components/accounting-workflow-cards";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingConfigurationOverview } from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function AccountingBulkUpdatePage() {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/bulk-update",
  );
  const configuration = await getAccountingConfigurationOverview(orgId);

  const workflows = [
    caps["accounting.account.read"]
      ? {
          href: "/accounting/accounts",
          title: "Chart of Accounts",
          description:
            "Maintain account hierarchy, classifications, and opening structures.",
          icon: BookOpenText,
        }
      : null,
    caps["accounting.recurring-template.admin"] ||
    caps["accounting.recurring-occurrence.process"]
      ? {
          href: "/accounting/recurring",
          title: "Recurring Journals",
          description:
            "Review and control scheduled journal generation evidence.",
          icon: Repeat2,
        }
      : null,
    caps["accounting.exchange_rate.maintain"] || caps["accounting.settings.manage"]
      ? {
          href: "/accounting/currency-adjustments",
          title: "Currency Adjustments",
          description:
            "Review currencies and approved FX evidence before adjustments are relied on.",
          icon: Calculator,
        }
      : null,
    caps["accounting.period_lock.request"] || caps["accounting.settings.manage"]
      ? {
          href: "/accounting/transaction-locking",
          title: "Transaction Locking",
          description:
            "Protect finalised periods with controlled period-lock updates.",
          icon: Lock,
        }
      : null,
    caps["accounting.depreciation.integrate"]
      ? {
          href: "/accounting/fixed-assets",
          title: "Fixed Assets",
          description:
            "Review asset-book readiness and depreciation accounting controls.",
          icon: RefreshCcw,
        }
      : null,
  ].filter((value): value is AccountingWorkflowCardItem => value !== null);

  return (
    <div className="space-y-4">
      {caps["accounting.settings.manage"] ? (
        <div className="flex justify-end">
          <Link
            href="/accounting/configuration/admin"
            className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Open config admin
          </Link>
        </div>
      ) : null}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Legal entities
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {configuration.legalEntities.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Available accounting scopes
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Configured currencies
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {configuration.currencies.length}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Currency definitions available to Accounting
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Account controls
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {configuration.accountControlCount}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Current ledger and posting control mappings
          </p>
        </div>
      </div>

      <div
        role="alert"
        className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-4 py-3 text-sm text-(--frappe-primary-strong)"
      >
        Direct mass posting, bulk approval, and blind batch edits are not
        enabled. Use the controlled accountant workspaces below so validation,
        policy gates, and audit history continue to apply.
      </div>

      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Accountant
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Controlled bulk maintenance
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            These connectors centralize the accountant-facing maintenance tasks that
            are currently supported by live Accounting workflows.
          </p>
        </div>
        <AccountingWorkflowCards items={workflows} />
      </section>
    </div>
  );
}
