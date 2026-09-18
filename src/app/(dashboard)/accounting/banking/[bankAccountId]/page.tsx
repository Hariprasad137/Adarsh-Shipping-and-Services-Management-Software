import Link from "next/link";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import {
  defaultBankingWorkspaceFilters,
  getBankAccountWorkspaceData,
  listBankingReferenceData,
} from "@/modules/accounting/banking-service";

import { BankAccountClient } from "./bank-account-client";

type BankAccountPageProps = {
  params: Promise<{ bankAccountId: string }>;
  searchParams: Promise<{
    dateFrom?: string;
    dateTo?: string;
    page?: string;
    search?: string;
    view?: string;
    direction?: string;
  }>;
};

export default async function BankAccountPage({
  params,
  searchParams,
}: BankAccountPageProps) {
  const [{ caps, orgId }, session, routeParams, query] = await Promise.all([
    requireAccountingRouteAccess("/accounting/banking"),
    getSession(),
    params,
    searchParams,
  ]);
  const scopedUser = session?.user
    ? await db.user.findUnique({
        where: { id: session.user.id },
        select: { branchId: true },
      })
    : null;
  const branchId = scopedUser?.branchId ?? null;
  const filters = defaultBankingWorkspaceFilters(query);

  const [workspace, referenceData] = await Promise.all([
    getBankAccountWorkspaceData(orgId, branchId, routeParams.bankAccountId, filters),
    listBankingReferenceData(orgId, branchId),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {workspace.bankAccount.name} · Transactions
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Posted book transactions for this Banking ledger account, with stable running
            balances across pages.
          </p>
        </div>
        <Link
          href="/accounting/banking"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Back to Banking overview
        </Link>
      </div>
      <BankAccountClient
        canManageBankAccounts={Boolean(caps["accounting.settings.manage"])}
        functionalCurrencyCode={referenceData.functionalCurrencyCode}
        workspace={workspace}
      />
    </div>
  );
}
