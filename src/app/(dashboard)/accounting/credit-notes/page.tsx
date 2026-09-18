import Link from "next/link";

import { CanonicalDocumentRegister } from "@/modules/accounting/components/accounting-operational-views";
import { db } from "@/lib/db";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { listCanonicalAccountingDocuments } from "@/modules/accounting/operational-queries";
import { listVendorNotes } from "@/modules/accounting/service";
import { VendorCreditDraftsClient } from "./vendor-credit-drafts-client";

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

export default async function CustomerCreditNotesPage() {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/credit-notes",
  );
  const [notes, vendorNotes] = await Promise.all([
    listCanonicalAccountingDocuments(orgId, {
      documentTypes: ["CUSTOMER_CREDIT_NOTE", "VENDOR_CREDIT_NOTE"],
      pageSize: 50,
    }),
    listVendorNotes(orgId),
  ]);
  const vendorCreditNotes = vendorNotes.filter((note) => note.noteType === "CREDIT");
  const canonicalByLegacyId = vendorCreditNotes.length
    ? new Map(
        (
          await db.accountingDocument.findMany({
            where: {
              orgId,
              legacyRecordType: "VendorNote",
              legacyRecordId: { in: vendorCreditNotes.map((note) => note.id) },
            },
            select: { id: true, legacyRecordId: true },
            orderBy: { sourceVersion: "desc" },
          })
        ).flatMap((document) =>
          document.legacyRecordId
            ? [[document.legacyRecordId, document.id] as const]
            : [],
        ),
      )
    : new Map<string, string>();
  return (
    <div className="space-y-4">
      {caps["accounting.invoice.create"] ? (
        <div className="flex justify-end gap-2">
          <Link
            href="/accounting/credit-notes/new"
            className="inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <span className="whitespace-nowrap">+ Sales Credit Note</span>
          </Link>
          <Link
            href="/accounting/credit-notes/new?type=purchase"
            className="inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <span className="whitespace-nowrap">+ Purchase Credit Note</span>
          </Link>
        </div>
      ) : caps["accounting.credit-note.prepare"] ? (
        <div className="flex justify-end">
          <Link
            href="/accounting/quotations"
            className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Prepare linked note
          </Link>
        </div>
      ) : null}
      <div className="rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong) px-4 py-3 text-sm">
        Credit notes preserve the original posted invoice and create a linked
        correction. Standalone statutory treatment remains policy-gated.
      </div>
      <Section
        eyebrow="Draft corrections"
        title="Vendor credit-note drafts"
        description="Draft vendor credit notes can now be submitted into the canonical correction flow directly from Accounting."
      >
        <VendorCreditDraftsClient
          notes={vendorCreditNotes.map((note) => ({
            id: note.id,
            noteNumber: note.noteNumber,
            noteType: note.noteType,
            postingDate: note.postingDate.toISOString(),
            grandTotal: note.grandTotal.toString(),
            status: note.status,
            reason: note.reason,
            vendor: { name: note.vendor.name },
            originalInvoice: note.originalInvoice
              ? { invoiceNumber: note.originalInvoice.invoiceNumber }
              : null,
            canonicalDocumentId: canonicalByLegacyId.get(note.id) ?? null,
          }))}
        />
      </Section>
      <Section
        eyebrow="Correction documents"
        title="Credit-note register"
        description="Original invoice, correction capacity, allocation impact, journal effect, and audit lineage across customer and vendor credits."
      >
        <CanonicalDocumentRegister
          basePath="/accounting/credit-notes"
          data={notes}
        />
      </Section>
    </div>
  );
}
