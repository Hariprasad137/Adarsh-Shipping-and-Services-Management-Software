import { Filter } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { getProfitAndLoss } from "@/modules/accounting/reports";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const fieldClass =
  "rounded-lg border border-slate-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100";
const labelClass = "text-xs font-medium text-slate-500 dark:text-slate-400 mb-1 block";

interface PLPageProps {
  searchParams: Promise<{
    branchId?: string;
    fromDate?: string;
    toDate?: string;
  }>;
}

function ReportLines({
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
          <span className="font-mono tabular-nums text-slate-900 dark:text-slate-100">
            ₹{account.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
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

export default async function ProfitLossReportPage({ searchParams }: PLPageProps) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const params = await searchParams;
  const branchId = params.branchId || undefined;
  const fromDate = params.fromDate ? new Date(params.fromDate) : undefined;
  const toDate = params.toDate ? new Date(params.toDate) : undefined;
  const [branches, pl] = await Promise.all([
    db.branch.findMany({ where: { orgId: session.user.orgId! } }),
    getProfitAndLoss(session.user.orgId!, { branchId, fromDate, toDate }),
  ]);

  return (
    <div className="space-y-4">
      <div className={`${cardClass} p-4`}>
        <form method="GET" className="flex flex-wrap items-end gap-3">
          <div>
            <label className={labelClass} htmlFor="pl-branch">
              Branch
            </label>
            <select
              className={fieldClass}
              id="pl-branch"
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
            <label className={labelClass} htmlFor="pl-from">
              From date
            </label>
            <input
              className={fieldClass}
              id="pl-from"
              type="date"
              name="fromDate"
              defaultValue={params.fromDate || ""}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="pl-to">
              To date
            </label>
            <input
              className={fieldClass}
              id="pl-to"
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

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total revenue</p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            ₹{pl.income.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Income posted for the selected period
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Operating expense
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            ₹{pl.expense.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Expenses posted for the selected period
          </p>
        </div>
        <div className={`${cardClass} p-4 space-y-1`}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {pl.netProfit >= 0 ? "Net profit" : "Net loss"}
          </p>
          <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            ₹{pl.netProfit.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Revenue less operating expense
          </p>
        </div>
      </div>

      <ReportSection
        eyebrow="01"
        title="Revenue and income"
        description="Posted income accounts for the selected reporting scope."
      >
        <ReportLines
          accounts={pl.income.accounts}
          empty="No revenue was recorded in this period."
        />
      </ReportSection>
      <ReportSection
        eyebrow="02"
        title="Operating expenses"
        description="Posted expense accounts for the selected reporting scope."
      >
        <ReportLines
          accounts={pl.expense.accounts}
          empty="No expenses were recorded in this period."
        />
      </ReportSection>
    </div>
  );
}
