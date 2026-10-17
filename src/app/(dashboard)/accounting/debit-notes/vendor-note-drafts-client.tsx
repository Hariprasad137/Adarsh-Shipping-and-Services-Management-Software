"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/modules/notifications/client";

import { submitVendorNoteAction } from "@/modules/accounting/actions";
import { formatAccountingMoney } from "@/modules/accounting/operational-helpers";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";

const badgeTones: Record<string, string> = {
  success:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  danger: "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  warning:
    "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
};

function StatusBadge({ status }: { status: string | null | undefined }) {
  const normalized = (status ?? "UNKNOWN").toUpperCase();
  const tone =
    normalized.includes("APPROVED") || normalized.includes("POSTED")
      ? "success"
      : normalized.includes("REJECT") || normalized.includes("CANCEL")
        ? "danger"
        : normalized.includes("DRAFT")
          ? "warning"
          : "neutral";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeTones[tone]}`}
    >
      {normalized.replaceAll("_", " ")}
    </span>
  );
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN");
}

export function VendorNoteDraftsClient({
  notes,
}: {
  notes: Array<{
    id: string;
    noteNumber: string;
    noteType: string;
    postingDate: string;
    grandTotal: string;
    status: string;
    reason: string | null;
    vendor: { name: string };
    originalInvoice: { invoiceNumber: string } | null;
    canonicalDocumentId: string | null;
  }>;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const { totalPages, currentPage, paginated } = paginate(notes, page, rowsPerPage);

  async function submitDraft(id: string) {
    setBusyId(id);
    try {
      const result = await submitVendorNoteAction(id);
      if (!result.ok) {
        throw new Error(result.error);
      }
      toast.success("Vendor debit note submitted for canonical approval");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Vendor debit note could not be submitted",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table className="w-full min-w-[780px] border-collapse text-sm">
        <thead>
          <tr>
            <th className={tableHeadClass}>Note</th>
            <th className={tableHeadClass}>Supplier</th>
            <th className={tableHeadClass}>Posting date</th>
            <th className={tableHeadClass}>Original invoice</th>
            <th className={tableHeadClass}>Total</th>
            <th className={tableHeadClass}>Status</th>
            <th className={tableHeadClass}>Action</th>
          </tr>
        </thead>
        <tbody>
          {notes.length === 0 ? (
            <tr>
              <td colSpan={7} className="!border-t-0">
                <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  No vendor debit-note drafts are waiting for submission.
                </div>
              </td>
            </tr>
          ) : (
            paginated.map((note) => (
              <tr key={note.id}>
                <td className={tableCellClass}>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {note.noteNumber}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {note.reason || "No reason recorded"}
                  </p>
                </td>
                <td className={tableCellClass}>{note.vendor.name}</td>
                <td className={tableCellClass}>{formatDate(note.postingDate)}</td>
                <td className={tableCellClass}>
                  {note.originalInvoice?.invoiceNumber || "Standalone"}
                </td>
                <td className={`${tableCellClass} font-mono tabular-nums text-right`}>
                  {formatAccountingMoney(note.grandTotal, "INR", 4)}
                </td>
                <td className={tableCellClass}>
                  <StatusBadge status={note.status} />
                </td>
                <td className={tableCellClass}>
                  <div className="flex items-center gap-2">
                    {note.status === "DRAFT" ? (
                      <button
                        type="button"
                        disabled={busyId === note.id}
                        onClick={() => void submitDraft(note.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60"
                      >
                        {busyId === note.id ? (
                          <Loader2 aria-hidden="true" className="animate-spin" size={16} />
                        ) : null}
                        Submit
                      </button>
                    ) : null}
                    {note.canonicalDocumentId ? (
                      <Link
                        href={`/accounting/documents/${note.canonicalDocumentId}`}
                        className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                      >
                        Review canonical
                      </Link>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      {notes.length > 0 ? (
        <div className="px-3 py-3 border-t border-slate-200/90 dark:border-slate-800">
          <ListPagination
            page={currentPage}
            totalPages={totalPages}
            totalItems={notes.length}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(1);
            }}
            itemLabel="notes"
          />
        </div>
      ) : null}
    </div>
  );
}
