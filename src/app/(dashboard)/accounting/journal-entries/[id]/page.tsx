import Link from "next/link";
import { notFound } from "next/navigation";

import { BreadcrumbLabel } from "@/components/navigation/breadcrumb-label";
import {
  AccountingJournalApprovalAction,
  AccountingJournalDraftActions,
} from "@/modules/accounting/components/accounting-operational-actions";
import { CanonicalJournalDetailView } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getCanonicalJournalDetail } from "@/modules/accounting/operational-queries";

export default async function JournalEntryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { caps, orgId, userId } = await requireAccountingRouteAccess(
    `/accounting/journal-entries/${id}`,
  );
  const journal = await getCanonicalJournalDetail(orgId, id);
  if (!journal) notFound();
  const canEditDraft =
    journal.status === "DRAFT" &&
    journal.createdById === userId &&
    caps["accounting.journal.prepare"] === true;
  const canApprove =
    journal.status === "SUBMITTED" &&
    journal.createdById !== userId &&
    caps["accounting.journal.approve"] === true &&
    caps["accounting.post"] === true;
  return (
    <div className="space-y-4">
      <BreadcrumbLabel segment={id} label={journal.voucherNo} />
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Journal {journal.voucherNo}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {journal.journalType ?? "Journal entry"} · {journal.status}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canEditDraft ? (
            <AccountingJournalDraftActions
              editHref={`/accounting/journal-entries/new?edit=${journal.id}`}
              expectedVersion={journal.rowVersion}
              id={journal.id}
            />
          ) : null}
          {canApprove ? (
            <AccountingJournalApprovalAction
              expectedVersion={journal.rowVersion}
              id={journal.id}
            />
          ) : null}
          <Link
            href="/accounting/journal-entries"
            className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Back to journal register
          </Link>
        </div>
      </div>
      <CanonicalJournalDetailView journal={journal} />
    </div>
  );
}
