import { Filter } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getTrialBalance } from "@/modules/accounting/reports";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100";
const labelClass = "text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block";

interface TBPageProps {
  searchParams: Promise<{
    branchId?: string;
    fromDate?: string;
    toDate?: string;
  }>;
}

function money(value: number) {
  return value > 0
    ? `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`
    : "—";
}

export default async function TrialBalanceReportPage({ searchParams }: TBPageProps) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const params = await searchParams;
  const branchId = params.branchId || undefined;
  const fromDate = params.fromDate ? new Date(params.fromDate) : undefined;
  const toDate = params.toDate ? new Date(params.toDate) : undefined;
  const [branches, rows] = await Promise.all([
    db.branch.findMany({ where: { orgId: session.user.orgId! } }),
    getTrialBalance(session.user.orgId!, {
      branchId,
      fromDate,
      toDate,
      includeZero: false,
    }),
  ]);

  const totals = rows.reduce(
    (result, row) => ({
      openingDebit: result.openingDebit + row.openingDebit,
      openingCredit: result.openingCredit + row.openingCredit,
      debit: result.debit + row.debit,
      credit: result.credit + row.credit,
      closingDebit: result.closingDebit + row.closingDebit,
      closingCredit: result.closingCredit + row.closingCredit,
    }),
    {
      openingDebit: 0,
      openingCredit: 0,
      debit: 0,
      credit: 0,
      closingDebit: 0,
      closingCredit: 0,
    },
  );
  const closingBalanced = Math.abs(totals.closingDebit - totals.closingCredit) <= 0.05;

  return (
    <div className="space-y-4">
      <div className={`${cardClass} p-4`}>
        <form method="GET" className="flex flex-wrap items-end gap-3">
          <div>
            <label className={labelClass} htmlFor="tb-branch">
              Branch
            </label>
            <select
              className={fieldClass}
              id="tb-branch"
              name="branchId"
              defaultValue={branchId || ""}
            >
              <option value="">All branches</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="tb-from">
              From date
            </label>
            <input
              className={fieldClass}
              id="tb-from"
              type="date"
              name="fromDate"
              defaultValue={params.fromDate || ""}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="tb-to">
              To date
            </label>
            <input
              className={fieldClass}
              id="tb-to"
              type="date"
              name="toDate"
              defaultValue={params.toDate || ""}
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-(--frappe-primary-hover)"
          >
            <Filter aria-hidden="true" size={16} />
            Apply filters
          </button>
        </form>
      </div>

      <div
        role="alert"
        className={
          closingBalanced
            ? "rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-500/10 dark:text-emerald-400"
            : "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-900/60 dark:bg-amber-500/10 dark:text-amber-400"
        }
      >
        {closingBalanced
          ? "Closing debits and credits are balanced."
          : `Closing balance difference: ₹${Math.abs(totals.closingDebit - totals.closingCredit).toFixed(2)}.`}
      </div>

      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Ledger check
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Period balances worksheet
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Opening balances, period movement, and closing position for active ledger
            accounts.
          </p>
        </div>
        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
          <table
            className={
              "w-full min-w-[1080px] border-collapse text-sm " +
              "[&_thead_th]:bg-slate-50 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-slate-500 " +
              "dark:[&_thead_th]:bg-slate-800/40 dark:[&_thead_th]:text-slate-400 " +
              "[&_tbody_td]:border-t [&_tbody_td]:border-slate-200/90 [&_tbody_td]:px-3 [&_tbody_td]:py-2.5 [&_tbody_td]:align-top [&_tbody_td]:text-slate-700 " +
              "dark:[&_tbody_td]:border-slate-800 dark:[&_tbody_td]:text-slate-300 " +
              "[&_tfoot_td]:border-t-2 [&_tfoot_td]:border-slate-300 [&_tfoot_td]:px-3 [&_tfoot_td]:py-2.5 [&_tfoot_th]:border-t-2 [&_tfoot_th]:border-slate-300 [&_tfoot_th]:px-3 [&_tfoot_th]:py-2.5 [&_tfoot_th]:text-left [&_tfoot]:font-semibold " +
              "dark:[&_tfoot_td]:border-slate-700 dark:[&_tfoot_th]:border-slate-700"
            }
          >
            <thead>
              <tr>
                <th>Account</th>
                <th>Root type</th>
                <th>Opening debit</th>
                <th>Opening credit</th>
                <th>Period debit</th>
                <th>Period credit</th>
                <th>Closing debit</th>
                <th>Closing credit</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="!border-t-0">
                    <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                      No accounts have active balances during this period.
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.accountId}>
                    <td>
                      <strong className="text-slate-900 dark:text-slate-100">
                        {row.accountName}
                      </strong>
                      <small className="block text-xs text-slate-500 dark:text-slate-400">
                        {row.accountCode}
                      </small>
                    </td>
                    <td>{row.rootType}</td>
                    <td className="font-mono tabular-nums">{money(row.openingDebit)}</td>
                    <td className="font-mono tabular-nums">{money(row.openingCredit)}</td>
                    <td className="font-mono tabular-nums">{money(row.debit)}</td>
                    <td className="font-mono tabular-nums">{money(row.credit)}</td>
                    <td className="font-mono tabular-nums">{money(row.closingDebit)}</td>
                    <td className="font-mono tabular-nums">{money(row.closingCredit)}</td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr>
                <th>Summary totals</th>
                <td />
                <td className="font-mono tabular-nums">{money(totals.openingDebit)}</td>
                <td className="font-mono tabular-nums">{money(totals.openingCredit)}</td>
                <td className="font-mono tabular-nums">{money(totals.debit)}</td>
                <td className="font-mono tabular-nums">{money(totals.credit)}</td>
                <td className="font-mono tabular-nums">{money(totals.closingDebit)}</td>
                <td className="font-mono tabular-nums">{money(totals.closingCredit)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}
