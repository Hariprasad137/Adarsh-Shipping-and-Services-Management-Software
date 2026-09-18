import React from "react";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { listAssets, listAccounts } from "@/modules/accounting/service";
import { AssetsClient } from "./assets-client";
import { ShieldAlert } from "lucide-react";
import {
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";
import { Badge } from "@/components/ui/badge";

export default async function AssetsPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center gap-1">
        <ShieldAlert size={22} className="text-rose-500 mb-1" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          Configuration error
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Missing organisation context.
        </p>
      </div>
    );
  }

  // Fetch data
  const [assets, accounts, branches, settings] = await Promise.all([
    listAssets(orgId),
    listAccounts(orgId),
    db.branch.findMany({ where: { orgId } }),
    db.accountingSettings.findUnique({ where: { orgId } }),
  ]);

  // Serialize values for Client component
  const serializedAssets = assets.map((asset) => ({
    ...asset,
    purchaseValue: Number(asset.purchaseValue),
    accumulatedDepreciation: Number(asset.accumulatedDepreciation),
    bookValue: Number(asset.bookValue),
    purchaseDate: asset.purchaseDate.toISOString(),
  }));

  const serializedAccounts = accounts.map((acc) => ({
    id: acc.id,
    accountName: acc.accountName,
    accountCode: acc.accountCode,
    accountType: acc.accountType,
  }));

  const settingsConfigured = !!(
    settings?.defaultDepreciationExpenseAccountId &&
    settings?.defaultAccumulatedDepreciationAccountId
  );

  return (
    <div className="space-y-6">
      <PerformanceSection>
        <PerformanceSectionHeader
          eyebrow="Asset operations"
          title="Fixed asset register"
          description="Manage corporate fixed assets, onboard capital items, and calculate monthly straight-line depreciation schedules."
          actions={
            <Badge className="bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)">
              {serializedAssets.length} assets
            </Badge>
          }
        />

        {!settingsConfigured ? (
          <div className="mx-5 mb-5 flex items-start gap-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
            <ShieldAlert className="size-5 shrink-0" />
            <span>
              Configure default Depreciation Expense and Accumulated Depreciation
              accounts in Accounting Settings or map them directly on each
              asset before running monthly depreciation.
            </span>
          </div>
        ) : null}

        <div className="px-5 pb-5">
          <AssetsClient
            initialAssets={serializedAssets}
            accounts={serializedAccounts}
            branches={branches}
            settingsConfigured={settingsConfigured}
          />
        </div>
      </PerformanceSection>
    </div>
  );
}
