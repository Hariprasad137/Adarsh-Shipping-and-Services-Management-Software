import Link from "next/link";
import {
  AccountingConfigurationView,
  AccountingPolicyGate,
} from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingConfigurationOverview } from "@/modules/accounting/operational-queries";

export default async function AccountingConfigurationPage() {
  const { orgId } = await requireAccountingRouteAccess(
    "/accounting/configuration",
  );
  const configuration = await getAccountingConfigurationOverview(orgId);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">
        <Link
          href="/accounting/configuration/admin"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Open config admin
        </Link>
        <Link
          href="/accounting/capabilities"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Manage capability policies
        </Link>
        <Link
          href="/accounting/settings"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Legacy settings compatibility
        </Link>
      </div>
      <AccountingConfigurationView configuration={configuration} />
      <AccountingPolicyGate
        configured={configuration.policyGates.productionOutbox}
        readiness={configuration.capabilityReadiness.productionOutbox}
        title="Production integration publication"
        description="Only synthetic destinations are accepted by the canonical outbox publisher in the current phase."
        requirements={[
          "Approved destination and consumer contract",
          "Provider credentials in approved secret storage",
          "Monitoring, retry, and reconciliation acceptance",
          "Explicit production activation authorization",
        ]}
      />
    </div>
  );
}
