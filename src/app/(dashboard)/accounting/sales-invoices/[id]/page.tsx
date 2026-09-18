/* eslint-disable @typescript-eslint/no-explicit-any */

import React from "react";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSalesInvoice } from "@/modules/accounting/service";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { SalesInvoiceDetailClient } from "./detail-client";

interface SalesInvoiceDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SalesInvoiceDetailPage({ params }: SalesInvoiceDetailPageProps) {
  const { id } = await params;
  const { orgId } = await requireAccountingRouteAccess(
    `/accounting/sales-invoices/${id}`,
    [
      "accounting.document.read",
      "accounting.invoice.read",
      "accounting.sales-invoice.prepare",
    ],
  );
  const canonical = await db.accountingDocument.findFirst({
    where: {
      orgId,
      legacyRecordType: "SalesInvoice",
      legacyRecordId: id,
    },
    orderBy: { sourceVersion: "desc" },
    select: { id: true },
  });
  if (canonical) redirect(`/accounting/documents/${canonical.id}`);

  const invoice = (await getSalesInvoice(orgId, id)) as any;
  if (!invoice) notFound();

  // Serialize values
  const serializedInvoice = {
    ...invoice,
    grandTotal: invoice.grandTotal.toString(),
    paidAmount: invoice.paidAmount.toString(),
    outstandingAmount: invoice.outstandingAmount.toString(),
    discountAmount: invoice.discountAmount.toString(),
    taxAmount: invoice.taxAmount.toString(),
    postingDate: invoice.postingDate.toISOString(),
    dueDate: invoice.dueDate.toISOString(),
    createdAt: invoice.createdAt.toISOString(),
    updatedAt: invoice.updatedAt.toISOString(),
    items: invoice.items.map((it: any) => ({
      ...it,
      rate: it.rate.toString(),
      amount: it.amount.toString(),
    })),
    taxLines: invoice.taxLines.map((t: any) => ({
      ...t,
      taxAmount: t.taxAmount.toString(),
    })),
    payments: invoice.payments.map((p: any) => ({
      ...p,
      allocatedAmount: p.allocatedAmount.toString(),
      paymentEntry: {
        ...p.paymentEntry,
        postingDate: p.paymentEntry.postingDate.toISOString(),
      }
    })),
    glEntries: invoice.glEntries.map((gl: any) => ({
      ...gl,
      debit: gl.debit.toString(),
      credit: gl.credit.toString(),
      postingDate: gl.postingDate.toISOString(),
    })),
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Invoice {invoice.invoiceNumber}
        </h1>
        <Link
          href="/accounting/sales-invoices"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Back to sales invoices
        </Link>
      </div>
      <SalesInvoiceDetailClient invoice={serializedInvoice} />
    </div>
  );
}
