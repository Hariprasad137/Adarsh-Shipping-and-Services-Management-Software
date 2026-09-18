import { AccountingOutboxTable } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { listAccountingOutbox } from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function AccountingManualReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/manual-review",
  );
  const { page } = await searchParams;
  const outbox = await listAccountingOutbox(orgId, {
    page: Number(page) || 1,
    manualReviewOnly: true,
  });
  return (
    <section className={`${cardClass} p-5 space-y-4`}>
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
          Exception queue
        </p>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Events requiring a reasoned decision
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Failed, dead-letter, and manual-review events. Retry is idempotent
          and never edits the payload.
        </p>
      </div>
      <AccountingOutboxTable caps={caps} data={outbox} />
    </section>
  );
}
