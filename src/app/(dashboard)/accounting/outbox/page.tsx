import {
  AccountingOutboxTable,
  AccountingPolicyGate,
} from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import {
  getAccountingConfigurationOverview,
  listAccountingOutbox,
} from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function AccountingOutboxPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/outbox",
  );
  const { page, status } = await searchParams;
  const [outbox, configuration] = await Promise.all([
    listAccountingOutbox(orgId, {
      page: Number(page) || 1,
      status: status || undefined,
    }),
    getAccountingConfigurationOverview(orgId),
  ]);
  return (
    <div className="space-y-4">
      <AccountingPolicyGate
        configured={configuration.policyGates.productionOutbox}
        readiness={configuration.capabilityReadiness.productionOutbox}
        title="Production publication readiness"
        description="Transactional outbox events are durable, but production publication remains blocked until an approved capability policy is active."
        requirements={[
          "Approved destination contract",
          "Hash-valid capability configuration",
          "Independent approval evidence",
          "Effective activation window",
        ]}
      />
      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Durable events
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Transactional outbox
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Safe metadata, status, attempts, next eligibility, result codes,
            and source correlation. Payload contents are not exposed.
          </p>
        </div>
        <AccountingOutboxTable caps={caps} data={outbox} />
      </section>
    </div>
  );
}
