import { Filter } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getBalanceSheet } from "@/modules/accounting/reports";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100";
const labelClass = "text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block";

interface BSPageProps {
  searchParams: Promise<{ branchId?: string; toDate?: string }>;
}

/**
 * Accounting-style currency: negatives (a credit balance sitting in an asset
 * group, or vice versa) render as `(₹21.00)` rather than `₹-21.00`.
 */
function statementAmount(amount: number) {
  const formatted = Math.abs(amount).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
  });
  return amount < 0 ? `(₹${formatted})` : `₹${formatted}`;
}

function StatementLines({
  accounts,
  empty,
}: {
  accounts: Array<{ name: string; code: string; amount: number }>;
  empty: string;
}) {
  if (accounts.length === 0)
    return <p className="text-sm text-slate-500 dark:text-slate-400">{empty}</p>;
  return (
    <ul className="divide-y divide-slate-200/90 dark:divide-slate-800">
      {accounts.map((account) => (
        <li
          className="flex items-center justify-between gap-4 py-2.5 text-sm"
          key={`${account.code}-${account.name}`}
        >
          <div>
            <b className="text-slate-900 dark:text-slate-100">{account.name}</b>
            <small className="block text-xs text-slate-500 dark:text-slate-400">
              {account.code}
            </small>
          </div>
          <span
            className={
              account.amount < 0
                ? "font-mono tabular-nums text-red-600 dark:text-red-400"
                : "font-mono tabular-nums text-slate-900 dark:text-slate-100"
            }
          >
            {statementAmount(account.amount)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function ReportSection({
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
        <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
      </div>
      {children}
    </section>
  );
}

export default async function BalanceSheetReportPage({ searchParams }: BSPageProps) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const params = await searchParams;
  const branchId = params.branchId || undefined;
  const toDate = params.toDate ? new Date(params.toDate) : undefined;
  const [branches, bs] = await Promise.all([
    db.branch.findMany({ where: { orgId: session.user.orgId! } }),
    getBalanceSheet(session.user.orgId!, { branchId, toDate }),
  ]);

  return (
    <div className="space-y-4">
      <div className={`${cardClass} p-4`}>
        <form method="GET" className="flex flex-wrap items-end gap-3">
          <div>
            <label className={labelClass} htmlFor="bs-branch">
              Branch
            </label>
            <select
              className={fieldClass}
              id="bs-branch"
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
            <label className={labelClass} htmlFor="bs-date">
              As of date
            </label>
            <input
              className={fieldClass}
              id="bs-date"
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
          bs.isBalanced
            ? "rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-500/10 dark:text-emerald-400"
            : "rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-900/60 dark:bg-amber-500/10 dark:text-amber-400"
        }
      >
        {bs.isBalanced
          ? "The statement is balanced: total assets equal liabilities and equity."
          : "The statement is out of balance. Review the underlying ledger postings."}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total assets</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            ₹{bs.totalAssets.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total liabilities
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            ₹{bs.liabilities.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total equity</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            ₹{bs.equity.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Liabilities and equity
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            ₹{bs.totalLiabilitiesAndEquity.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      <ReportSection
        eyebrow="01"
        title="Assets"
        description="Resources controlled by the organisation at the reporting date."
      >
        <StatementLines accounts={bs.assets.accounts} empty="No asset balances." />
      </ReportSection>
      <ReportSection
        eyebrow="02"
        title="Liabilities"
        description="Current and non-current obligations at the reporting date."
      >
        <StatementLines accounts={bs.liabilities.accounts} empty="No liability balances." />
      </ReportSection>
      <ReportSection
        eyebrow="03"
        title="Owner's equity"
        description="Capital, reserves, and current-year retained performance."
      >
        <StatementLines accounts={bs.equity.accounts} empty="No equity balances." />
        {bs.currentYearProfit !== 0 ? (
          <div className="flex items-center justify-between gap-4 pt-2 text-sm">
            <span className="text-slate-700 dark:text-slate-300">
              Retained surplus (current-year profit/loss)
            </span>
            <strong
              className={
                bs.currentYearProfit < 0
                  ? "font-mono tabular-nums text-red-600 dark:text-red-400"
                  : "font-mono tabular-nums text-slate-900 dark:text-slate-100"
              }
            >
              {statementAmount(bs.currentYearProfit)}
            </strong>
          </div>
        ) : null}
      </ReportSection>
    </div>
  );
}
