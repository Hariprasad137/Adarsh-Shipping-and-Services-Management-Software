import Link from "next/link";
import { notFound } from "next/navigation";

import { CanonicalDocumentDetailView } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getCanonicalAccountingDocument } from "@/modules/accounting/operational-queries";

export default async function CanonicalDocumentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const path = "/accounting/sales-invoices";
  const { caps, orgId, userId } = await requireAccountingRouteAccess(path, [
    "accounting.document.read",
    "accounting.document.approve",
    "accounting.invoice.read",
  ]);
  const { id } = await params;
  const document = await getCanonicalAccountingDocument(orgId, id);
  if (!document) notFound();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Canonical Accounting document
          </p>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {document.documentType.replaceAll("_", " ")}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Immutable source version {document.sourceSnapshot.sourceVersion} ·{" "}
            {document.status.replaceAll("_", " ")}
          </p>
        </div>
        <Link
          href="/accounting/approvals"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Back to approval inbox
        </Link>
      </div>
      <CanonicalDocumentDetailView caps={caps} document={document} userId={userId} />
    </div>
  );
}
