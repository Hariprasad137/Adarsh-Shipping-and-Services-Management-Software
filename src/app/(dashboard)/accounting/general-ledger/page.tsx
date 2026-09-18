import { OperationalLedgerTable } from "@/modules/accounting/components/accounting-operational-views";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getGeneralLedgerOperationalView } from "@/modules/accounting/operational-queries";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100";
const labelClass =
  "text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block";

export default async function GeneralLedgerPage({
  searchParams,
}: {
  searchParams: Promise<{
    accountId?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: string;
  }>;
}) {
  const { orgId } = await requireAccountingRouteAccess(
    "/accounting/general-ledger",
  );
  const query = await searchParams;
  const ledger = await getGeneralLedgerOperationalView(orgId, {
    accountId: query.accountId || undefined,
    dateFrom: query.dateFrom || undefined,
    dateTo: query.dateTo || undefined,
    page: Number(query.page) || 1,
  });
  return (
    <div className="space-y-4">
      <div className={`${cardClass} p-4`}>
        <form method="get" className="flex flex-wrap items-end gap-3">
          <div>
            <label className={labelClass}>Account</label>
            <select
              className={fieldClass}
              defaultValue={query.accountId ?? ""}
              name="accountId"
            >
              <option value="">All accounts</option>
              {ledger.accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.accountCode} — {account.accountName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>From</label>
            <input
              type="date"
              className={fieldClass}
              defaultValue={query.dateFrom ?? ""}
              name="dateFrom"
            />
          </div>
          <div>
            <label className={labelClass}>To</label>
            <input
              type="date"
              className={fieldClass}
              defaultValue={query.dateTo ?? ""}
              name="dateTo"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            Apply filters
          </button>
        </form>
      </div>
      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            General ledger
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Posted ledger facts
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Bounded server query, deterministic date/creation/id ordering, and
            exact Decimal running balances.
          </p>
        </div>
        <OperationalLedgerTable data={ledger} />
      </section>
    </div>
  );
}
