import Link from "next/link";
import { Plus } from "lucide-react";

import {
  CanonicalDocumentRegister,
  LegacyAccountingDraftRegister,
} from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import {
  listCanonicalAccountingDocuments,
  listLegacyAccountingDrafts,
} from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

function Section({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`${cardClass} p-5 space-y-4`}>
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
          {eyebrow}
        </p>
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          {title}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

export default async function PurchaseInvoicesPage() {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/purchase-invoices",
  );
  const [drafts, documents] = await Promise.all([
    listLegacyAccountingDrafts(orgId, "PURCHASE_INVOICE", { pageSize: 50 }),
    listCanonicalAccountingDocuments(orgId, {
      documentTypes: ["PURCHASE_INVOICE"],
      pageSize: 50,
    }),
  ]);
  return (
    <div className="space-y-4">
      {caps["accounting.invoice.create"] ? (
        <div className="flex justify-end">
          <Link
            href="/accounting/purchase-invoices/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <Plus aria-hidden="true" size={16} />
            <span className="whitespace-nowrap">New draft</span>
          </Link>
        </div>
      ) : null}
      <Section
        eyebrow="Preparation"
        title="Editable purchase-invoice drafts"
        description="Compatibility drafts remain editable only until canonical preparation freezes a version."
      >
        <LegacyAccountingDraftRegister
          data={drafts}
          detailPath="/accounting/purchase-invoices"
        />
      </Section>
      <Section
        eyebrow="Canonical lifecycle"
        title="Prepared and posted purchase invoices"
        description="Statutory purchase tax and discounts remain policy-gated unless approved line-level evidence exists."
      >
        <CanonicalDocumentRegister
          basePath="/accounting/purchase-invoices"
          data={documents}
        />
      </Section>
    </div>
  );
}
