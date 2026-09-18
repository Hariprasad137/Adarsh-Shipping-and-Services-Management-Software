import Link from "next/link";
import { Plus } from "lucide-react";

import { CanonicalPaymentRegister } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { listCanonicalAccountingPayments } from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

export default async function VendorPaymentsPage() {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/vendor-payments",
  );
  const payments = await listCanonicalAccountingPayments(orgId, {
    paymentTypes: ["VENDOR_PAYMENT"],
    pageSize: 50,
  });
  return (
    <div className="space-y-4">
      {caps["accounting.payment.create"] ? (
        <div className="flex justify-end gap-2">
          <Link
            href="/accounting/payment-entries/new?type=PAY"
            className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <Plus aria-hidden="true" size={16} />
            <span className="whitespace-nowrap">New payment draft</span>
          </Link>
          <Link
            href="/accounting/purchase-invoices"
            className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Select open bill
          </Link>
        </div>
      ) : null}
      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Accounts payable
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Canonical vendor-payment register
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Prepared Accounting disbursements preserve supplier, bill
            allocation, on-account balance, and posting lineage without
            inferring external bank execution.
          </p>
        </div>
        <CanonicalPaymentRegister basePath="/accounting/vendor-payments" data={payments} />
      </section>
    </div>
  );
}
