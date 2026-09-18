import Link from "next/link";
import { notFound } from "next/navigation";

import { CanonicalPaymentDetailView } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getCanonicalAccountingPayment } from "@/modules/accounting/operational-queries";

export default async function CanonicalPaymentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { caps, orgId, userId } = await requireAccountingRouteAccess(
    "/accounting/payments",
  );
  const { id } = await params;
  const payment = await getCanonicalAccountingPayment(orgId, id);
  if (!payment) notFound();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Canonical Accounting payment
          </p>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {payment.paymentType.replaceAll("_", " ")}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Immutable source version {payment.sourceSnapshot.sourceVersion} ·{" "}
            {payment.status.replaceAll("_", " ")}
          </p>
        </div>
        <Link
          href="/accounting/payments"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Back to payments
        </Link>
      </div>
      <CanonicalPaymentDetailView caps={caps} payment={payment} userId={userId} />
    </div>
  );
}
