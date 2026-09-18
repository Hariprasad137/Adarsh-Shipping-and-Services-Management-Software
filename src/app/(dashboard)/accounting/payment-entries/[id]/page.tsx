import React from "react";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getPaymentEntry } from "@/modules/accounting/service";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { PaymentEntryDetailClient } from "./detail-client";

interface PaymentEntryDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PaymentEntryDetailPage({ params }: PaymentEntryDetailPageProps) {
  const { id } = await params;
  const { orgId } = await requireAccountingRouteAccess(
    `/accounting/payment-entries/${id}`,
    [
      "accounting.payment.read",
      "accounting.payment.prepare",
    ],
  );
  const canonical = await db.accountingPayment.findFirst({
    where: { orgId, legacyPaymentEntryId: id },
    orderBy: { sourceVersion: "desc" },
    select: { id: true },
  });
  if (canonical) redirect(`/accounting/payments/${canonical.id}`);

  const payment = await getPaymentEntry(orgId, id);
  if (!payment) notFound();

  // Serialize values
  const serializedPayment = {
    ...payment,
    amount: payment.amount.toString(),
    postingDate: payment.postingDate.toISOString(),
    createdAt: payment.createdAt.toISOString(),
    updatedAt: payment.updatedAt.toISOString(),
    allocations: payment.allocations.map(al => {
      const sal = al.salesInvoice ? { ...al.salesInvoice, grandTotal: al.salesInvoice.grandTotal.toString(), paidAmount: al.salesInvoice.paidAmount.toString(), outstandingAmount: al.salesInvoice.outstandingAmount.toString() } : null;
      const pur = al.purchaseInvoice ? { ...al.purchaseInvoice, grandTotal: al.purchaseInvoice.grandTotal.toString(), paidAmount: al.purchaseInvoice.paidAmount.toString(), outstandingAmount: al.purchaseInvoice.outstandingAmount.toString() } : null;
      return {
        ...al,
        allocatedAmount: al.allocatedAmount.toString(),
        salesInvoice: sal,
        purchaseInvoice: pur,
      };
    }),
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Payment {payment.referenceNo || `PAY-${payment.id.slice(-6).toUpperCase()}`}
        </h1>
        <Link
          href="/accounting/payment-entries"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Back to payments
        </Link>
      </div>
      <PaymentEntryDetailClient payment={serializedPayment} />
    </div>
  );
}
