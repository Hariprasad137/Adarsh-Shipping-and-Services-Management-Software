import { AccountingPolicyGate } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingConfigurationOverview } from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

function MetricTile({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className={`${cardClass} p-4 space-y-1`}>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
      <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
    </div>
  );
}

export default async function PartnerTransactionsPage() {
  const { orgId } = await requireAccountingRouteAccess("/accounting/partners");
  const configuration = await getAccountingConfigurationOverview(orgId);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <MetricTile
          label="Legacy partner sources"
          value={configuration.sourceCounts.partners.toLocaleString("en-IN")}
          detail="Readiness inventory only"
        />
        <MetricTile
          label="Posting state"
          value="Policy gated"
          detail="No deed terms or tax treatment are inferred"
        />
      </div>
      <AccountingPolicyGate
        configured={configuration.policyGates.partnerTransactions}
        readiness={configuration.capabilityReadiness.partnerTransactions}
        title="Partner transaction posting"
        description="Draft preparation and posting remain blocked because effective partner terms and CA-approved control mappings are not configured."
        requirements={[
          "Canonical partner identity and effective terms",
          "Capital, current, drawings, and loan account mappings",
          "Approved remuneration, interest, appropriation, and tax treatment",
          "Independent approval and correction policy",
        ]}
      />
    </div>
  );
}
