import Link from "next/link";
import { Plus } from "lucide-react";

import { CanonicalPaymentRegister } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { listCanonicalAccountingPayments } from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function SalesReceiptsPage() {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/sales-receipts",
  );
  const receipts = await listCanonicalAccountingPayments(orgId, {
    paymentTypes: ["CUSTOMER_RECEIPT"],
    pageSize: 50,
  });
  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        {caps["accounting.payment.create"] ? (
          <Link
            href="/accounting/payment-entries/new?type=RECEIVE"
            className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <Plus aria-hidden="true" size={16} />
            <span className="whitespace-nowrap">New sales receipt</span>
          </Link>
        ) : null}
        <Link
          href="/accounting/customer-advances"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Customer advances
        </Link>
      </div>
      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Accounts receivable
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Sales receipt register
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Partial and multi-invoice settlements, on-account collections,
            unapplied balances, journal effects, and reversal lineage.
          </p>
        </div>
        <CanonicalPaymentRegister basePath="/accounting/sales-receipts" data={receipts} />
      </section>
    </div>
  );
}
