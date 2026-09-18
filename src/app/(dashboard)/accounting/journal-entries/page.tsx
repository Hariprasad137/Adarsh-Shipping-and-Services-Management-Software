import Link from "next/link";
import { Plus } from "lucide-react";

import { CanonicalJournalRegister } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { listCanonicalJournals } from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100";
const labelClass =
  "text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block";

export default async function JournalEntriesPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string;
    search?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }>;
}) {
  const { caps, orgId } = await requireAccountingRouteAccess(
    "/accounting/journal-entries",
  );
  const query = await searchParams;
  const search = query.search?.trim() ?? "";
  const status = query.status?.trim() ?? "";
  const dateFrom = query.dateFrom?.trim() ?? "";
  const dateTo = query.dateTo?.trim() ?? "";
  const journals = await listCanonicalJournals(orgId, {
    page: Number(query.page) || 1,
    search: search || undefined,
    status: status || undefined,
    dateFrom: dateFrom || undefined,
    dateTo: dateTo || undefined,
  });
  const totalAmount = journals.rows.reduce((sum, journal) => {
    return sum + Number(journal.totalDebit);
  }, 0);
  const paginationBasePath = (() => {
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    const queryString = params.toString();
    return queryString
      ? `/accounting/journal-entries?${queryString}`
      : "/accounting/journal-entries";
  })();

  return (
    <div className="space-y-4">
      {caps["accounting.journal.prepare"] ? (
        <div className="flex justify-end">
          <Link
            href="/accounting/journal-entries/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <Plus aria-hidden="true" size={16} />
            <span className="whitespace-nowrap">New journal draft</span>
          </Link>
        </div>
      ) : null}
      <section className={`${cardClass} p-5 space-y-4`}>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {journals.total} journal entr{journals.total === 1 ? "y" : "ies"}{" "}
          match the current filters. Visible amount reflects the balanced
          debit total for each journal.
        </p>
        <form method="GET" className="flex flex-wrap items-end gap-3">
          <div>
            <label className={labelClass}>Search journals</label>
            <input
              type="search"
              name="search"
              defaultValue={search}
              placeholder="Voucher, notes, source, or location"
              className={fieldClass}
            />
          </div>
          <div>
            <label className={labelClass}>Status</label>
            <select name="status" defaultValue={status} className={fieldClass}>
              <option value="">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="SUBMITTED">Submitted</option>
              <option value="POSTED">Posted</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>From date</label>
            <input
              type="date"
              name="dateFrom"
              defaultValue={dateFrom}
              className={fieldClass}
            />
          </div>
          <div>
            <label className={labelClass}>To date</label>
            <input
              type="date"
              name="dateTo"
              defaultValue={dateTo}
              className={fieldClass}
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            Apply filters
          </button>
          {search || status || dateFrom || dateTo ? (
            <Link
              href="/accounting/journal-entries"
              className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              Reset
            </Link>
          ) : null}
        </form>
        <div className="flex flex-wrap gap-6 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 px-4 py-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Visible journals
            </p>
            <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {journals.total}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Balanced value
            </p>
            <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency: "INR",
                minimumFractionDigits: 2,
              }).format(totalAmount)}
            </p>
          </div>
        </div>
        <CanonicalJournalRegister
          basePath={paginationBasePath}
          data={journals}
          variant="manual-journal"
        />
      </section>
    </div>
  );
}
