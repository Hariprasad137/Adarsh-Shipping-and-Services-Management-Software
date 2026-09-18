/* eslint-disable @typescript-eslint/no-explicit-any */

import Link from "next/link";
import { notFound } from "next/navigation";

import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingPurchaseOrder } from "@/modules/accounting/purchase-orders";
import { PurchaseOrderDetailClient } from "./detail-client";

interface PurchaseOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function PurchaseOrderDetailPage({
  params,
}: PurchaseOrderDetailPageProps) {
  const { id } = await params;
  const { orgId } = await requireAccountingRouteAccess(`/accounting/purchase-orders/${id}`, [
    "crm.invoice.manage",
    "accounting.purchase-invoice.prepare",
  ]);

  let purchaseOrder: any;
  try {
    purchaseOrder = await getAccountingPurchaseOrder(orgId, id);
  } catch {
    notFound();
  }

  const serialized = {
    ...purchaseOrder,
    date: purchaseOrder.date.toISOString(),
    dueDate: purchaseOrder.dueDate?.toISOString() ?? null,
    submittedAt: purchaseOrder.submittedAt?.toISOString() ?? null,
    approvedAt: purchaseOrder.approvedAt?.toISOString() ?? null,
    createdAt: purchaseOrder.createdAt.toISOString(),
    updatedAt: purchaseOrder.updatedAt.toISOString(),
    items: purchaseOrder.items.map((item: any) => ({
      ...item,
      createdAt: item.createdAt?.toISOString?.() ?? null,
      updatedAt: item.updatedAt?.toISOString?.() ?? null,
    })),
    linkedPurchaseInvoices: purchaseOrder.linkedPurchaseInvoices.map((invoice: any) => ({
      ...invoice,
      grandTotal: invoice.grandTotal.toString(),
      createdAt: invoice.createdAt.toISOString(),
    })),
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Purchase order {purchaseOrder.invoiceNumber}
        </h1>
        <Link
          href="/accounting/purchase-orders"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Back to purchase orders
        </Link>
      </div>
      <PurchaseOrderDetailClient purchaseOrder={serialized} />
    </div>
  );
}
