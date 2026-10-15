import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import {
  CustomerPortalPage,
  CustomerPortalPageHeader,
} from "@/components/monolith";
import { requirePortalSession } from "@/modules/customer-portal/auth";
import { getPortalAccountingQuotation } from "@/modules/customer-portal/accounting-quotations";
import { formatAccountingMoney } from "@/modules/accounting/operational-helpers";
import { PortalQuotationDecisionPanel } from "./quotation-decision-panel";

interface CustomerPortalQuotationDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function CustomerPortalQuotationDetailPage({
  params,
}: CustomerPortalQuotationDetailPageProps) {
  const session = await requirePortalSession();
  const { id } = await params;

  let quotation;
  try {
    quotation = await getPortalAccountingQuotation({
      orgId: session.orgId,
      customerId: session.customerId,
      quotationId: id,
    });
  } catch {
    notFound();
  }

  return (
    <CustomerPortalPage>
      <CustomerPortalPageHeader
        eyebrow="Commercial documents"
        title={`Quotation ${quotation.quotationNumber}`}
        description="Review the published quotation details shared through the customer portal."
        icon={<FileText size={22} />}
        actions={
          <Link
            href="/customer-portal/quotations"
            className="inline-flex items-center justify-center py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
          >
            Back to quotations
          </Link>
        }
      />

      <div className="space-y-6">
        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="grid gap-4 md:grid-cols-2">
            <PortalDetail label="Customer" value={quotation.customer.name} />
            <PortalDetail label="Status" value={quotation.status.replaceAll("_", " ")} />
            <PortalDetail label="Posting date" value={formatDate(quotation.postingDate)} />
            <PortalDetail label="Valid until" value={formatDate(quotation.validUntil)} />
            <PortalDetail label="Reference" value={quotation.referenceNumber || "—"} />
            <PortalDetail label="Terms" value={quotation.terms || "—"} />
            <PortalDetail label="Subject" value={quotation.subject || "—"} />
            <PortalDetail
              label="Grand total"
              value={formatAccountingMoney(quotation.grandTotal.toString(), quotation.currencyCode)}
            />
          </div>
          {quotation.customerVisibleRemarks ? (
            <div className="mt-4 border-t border-slate-100 dark:border-slate-800 pt-4">
              <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                Remarks
              </p>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {quotation.customerVisibleRemarks}
              </p>
            </div>
          ) : null}
        </section>

        <PortalQuotationDecisionPanel
          quotationId={quotation.id}
          status={quotation.status}
          rowVersion={quotation.rowVersion}
          validUntilIso={quotation.validUntil.toISOString()}
          currentTimeIso={new Date().toISOString()}
          acceptedAtIso={quotation.acceptedAt?.toISOString() ?? null}
          declinedAtIso={quotation.declinedAt?.toISOString() ?? null}
          acceptanceComment={quotation.acceptanceComment}
          declineReason={quotation.declineReason}
        />

        <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                Line items
              </p>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Quoted services and charges
              </h2>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                  <th className="pb-3 pr-4 font-medium">Item</th>
                  <th className="pb-3 pr-4 font-medium">Qty</th>
                  <th className="pb-3 pr-4 font-medium">Rate</th>
                  <th className="pb-3 pr-4 font-medium">Tax</th>
                  <th className="pb-3 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {quotation.items.map((line) => (
                  <tr
                    key={line.id}
                    className="border-b border-slate-50 dark:border-slate-800/60 align-top"
                  >
                    <td className="py-3 pr-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {line.itemName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {line.descriptionSnapshot || line.hsnSac || "—"}
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-slate-900 dark:text-slate-100">
                      {line.qty.toString()}
                    </td>
                    <td className="py-3 pr-4 text-slate-900 dark:text-slate-100">
                      {formatAccountingMoney(line.rate.toString(), quotation.currencyCode)}
                    </td>
                    <td className="py-3 pr-4 text-slate-900 dark:text-slate-100">
                      {formatAccountingMoney(line.taxAmount.toString(), quotation.currencyCode)}
                    </td>
                    <td className="py-3 text-slate-900 dark:text-slate-100">
                      {formatAccountingMoney(line.lineTotal.toString(), quotation.currencyCode)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </CustomerPortalPage>
  );
}

function PortalDetail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
        {label}
      </p>
      <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  );
}

function formatDate(value: Date) {
  return value.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
