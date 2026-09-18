import Link from "next/link";
import { db } from "@/lib/db";
import { listAccounts } from "@/modules/accounting/service";
import { listCustomerAdvanceRequests } from "@/modules/accounting/customer-advances";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { CustomerAdvancesClient } from "./customer-advances-client";

export default async function CustomerAdvancesPage() {
  const { orgId, caps } = await requireAccountingRouteAccess(
    "/accounting/customer-advances",
    ["accounting.payment.read", "accounting.payment.create"],
  );

  const [advanceData, customers, branches, accounts] = await Promise.all([
    listCustomerAdvanceRequests(orgId),
    db.crmAccount.findMany({
      where: { orgId, status: "ACTIVE" },
      select: { id: true, name: true, email: true },
      orderBy: { name: "asc" },
    }),
    db.branch.findMany({
      where: { orgId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    listAccounts(orgId),
  ]);

  const bankAccounts = accounts
    .filter(
      (account) =>
        !account.isGroup &&
        account.isActive &&
        (account.accountType === "BANK" || account.accountType === "CASH"),
    )
    .map((account) => ({
      id: account.id,
      accountCode: account.accountCode,
      accountName: account.accountName,
    }));

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <Link
          href="/accounting/customer-receipts"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Customer receipts
        </Link>
        <Link
          href="/accounting/sales-receipts"
          className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Sales receipts
        </Link>
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Track advance requests, retainer billing asks, draft receipt
        preparation, and canonical receipt coverage before independent
        approval.
      </p>
      <CustomerAdvancesClient
        customers={customers.map((customer) => ({
          id: customer.id,
          name: customer.name,
          email: customer.email,
        }))}
        branches={branches}
        bankAccounts={bankAccounts}
        requests={advanceData.requests}
        summary={advanceData.summary}
        canManage={Boolean(caps["accounting.payment.create"])}
      />
    </div>
  );
}
