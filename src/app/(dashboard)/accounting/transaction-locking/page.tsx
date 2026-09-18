import Link from "next/link";
import { TransactionLockingClient } from "./transaction-locking-client";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingConfigurationOverview } from "@/modules/accounting/operational-queries";
import { getTransactionLock } from "@/modules/accounting/service";

export default async function TransactionLockingPage() {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/transaction-locking",
  );
  const [configuration, initialPeriodLock] = await Promise.all([
    getAccountingConfigurationOverview(orgId),
    getTransactionLock(orgId),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Link
          href="/accounting/configuration"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Accounting configuration
        </Link>
        {caps["accounting.settings.manage"] ? (
          <Link
            href="/accounting/configuration/admin"
            className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Config admin
          </Link>
        ) : null}
      </div>
      <TransactionLockingClient
        canManage={
          Boolean(caps["accounting.period_lock.request"]) ||
          Boolean(caps["accounting.settings.manage"])
        }
        initialPeriodLock={initialPeriodLock}
        periods={configuration.periods}
      />
    </div>
  );
}
