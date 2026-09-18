/* eslint-disable @typescript-eslint/no-explicit-any */

import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getQuotation } from "@/modules/accounting/service";
import { QuotationDetailClient } from "./quotation-detail-client";
import { serializeQuotationForPresentation } from "../quotation-presentation";

interface QuotationDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function QuotationDetailPage({
  params,
}: QuotationDetailPageProps) {
  const { id } = await params;
  const { orgId, caps } = await requireAccountingRouteAccess(
    `/accounting/quotations/${id}`,
    [
      "accounting.quotation.read",
      "accounting.quotation.edit",
      "accounting.quotation.submit",
      "accounting.quotation.approve",
      "accounting.quotation.send",
      "accounting.quotation.decide",
      "accounting.quotation.cancel",
      "accounting.quotation.convert_invoice",
      "accounting.quotation.create",
      "crm.invoice.manage",
    ],
  );

  const quotation = (await getQuotation(orgId, id)) as any;
  if (!quotation) notFound();
  const serializedQuotation = serializeQuotationForPresentation(quotation);

  const quotationCaps = {
    canEdit: Boolean(caps["accounting.quotation.edit"]),
    canSubmit: Boolean(caps["accounting.quotation.submit"]),
    canApprove: Boolean(caps["accounting.quotation.approve"]),
    canSend: Boolean(caps["accounting.quotation.send"]),
    canDecide: Boolean(caps["accounting.quotation.decide"]),
    canCancel: Boolean(caps["accounting.quotation.cancel"]),
    canConvert: Boolean(caps["accounting.quotation.convert_invoice"]),
    canConvertToSalesOrder: Boolean(caps["crm.invoice.manage"]),
    canCreate: Boolean(caps["accounting.quotation.create"]),
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Quotation {quotation.quotationNumber}
        </h1>
        <Link
          href="/accounting/quotations"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Back to quotations
        </Link>
      </div>
      <QuotationDetailClient caps={quotationCaps} quotation={serializedQuotation} />
    </div>
  );
}
