import Link from "next/link";
import { FileText } from "lucide-react";
import {
  CustomerPortalPanel,
  CustomerPortalPage,
  CustomerPortalPageHeader,
  CustomerPortalSectionHeading,
} from "@/components/monolith";
import { WorkspaceEmptyState } from "@/components/feedback/workspace-states";
import { requirePortalSession } from "@/modules/customer-portal/auth";
import { listPortalAccountingQuotations } from "@/modules/customer-portal/accounting-quotations";
import { formatAccountingMoney } from "@/modules/accounting/operational-helpers";

export default async function CustomerPortalQuotationsPage() {
  const session = await requirePortalSession();
  const quotations = await listPortalAccountingQuotations({
    orgId: session.orgId,
    customerId: session.customerId,
  });

  return (
    <CustomerPortalPage>
      <CustomerPortalPageHeader
        eyebrow="Commercial documents"
        title="Quotations"
        description="Review quotations that were published to your customer portal."
        icon={<FileText size={22} />}
      />

      <CustomerPortalSectionHeading
        index="01"
        title="Published quotations"
        description="Customer-visible quotations released through the Monolith commercial workflow."
      />

      {quotations.length === 0 ? (
        <CustomerPortalPanel>
          <WorkspaceEmptyState
            title="No quotations published"
            description="Quotations shared through the Monolith commercial workflow will appear here."
          />
        </CustomerPortalPanel>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {quotations.map((quotation) => (
            <CustomerPortalPanel
              key={quotation.id}
              className="flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                    {quotation.quotationNumber}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent">
                    {quotation.status.replaceAll("_", " ")}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {quotation.subject || quotation.customerVisibleRemarks || "Customer quotation"}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Posted {formatDate(quotation.postingDate)} · Valid until{" "}
                  {formatDate(quotation.validUntil)}
                </p>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {formatAccountingMoney(
                    quotation.grandTotal.toString(),
                    quotation.currencyCode,
                  )}
                </p>
              </div>
              <div className="mt-4 flex justify-end border-t border-slate-100 dark:border-slate-800 pt-4">
                <Link
                  href={`/customer-portal/quotations/${quotation.id}`}
                  className="inline-flex items-center justify-center py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
                >
                  Open quotation
                </Link>
              </div>
            </CustomerPortalPanel>
          ))}
        </div>
      )}
    </CustomerPortalPage>
  );
}

function formatDate(value: Date) {
  return value.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}
