import Link from "next/link";

import { AccountingAllocationRegister } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { listAccountingAllocations } from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function AccountingAllocationsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/allocations",
  );
  const { page } = await searchParams;
  const allocations = await listAccountingAllocations(orgId, {
    page: Number(page) || 1,
  });
  return (
    <div className="space-y-4">
      {caps["accounting.payment.create"] ? (
        <div className="flex justify-end">
          <Link
            href="/accounting/payment-entries/new"
            className="inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <span className="whitespace-nowrap">Allocate in new payment</span>
          </Link>
        </div>
      ) : null}
      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Allocation workbench
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Canonical allocation history
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Eligibility, capacity, currency, legal entity, and target version
            are revalidated on the server during payment preparation.
          </p>
        </div>
        <AccountingAllocationRegister data={allocations} />
      </section>
    </div>
  );
}
