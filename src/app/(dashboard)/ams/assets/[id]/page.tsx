import NextLink from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Settings,
  ShieldAlert,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { getAsset } from "@/modules/accounting/service";
import {
  PerformanceActionLink,
  PerformanceGrid,
  PerformanceSection,
  PerformanceSectionHeader,
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components/performance-workspace";
import { Badge } from "@/components/ui/badge";

interface AssetDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AssetDetailPage({
  params,
}: AssetDetailPageProps) {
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

  const { id } = await params;
  const asset = await getAsset(orgId, id);

  if (!asset) notFound();

  const purchaseValue = Number(asset.purchaseValue);
  const accumulatedDepreciation = Number(asset.accumulatedDepreciation);
  const bookValue = Number(asset.bookValue);

  return (
    <div className="space-y-6">
      <PerformanceSection>
        <PerformanceSectionHeader
          eyebrow="Asset record"
          title={asset.assetName}
          description={`Asset code ${asset.assetCode} with assignment, value, and depreciation history.`}
          actions={
            <div className="flex flex-wrap items-center gap-3">
              <Badge
                className={
                  asset.status === "ACTIVE"
                    ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                }
              >
                {asset.status.replace("_", " ")}
              </Badge>
              <PerformanceActionLink href="/ams/assets">
                <ArrowLeft size={14} aria-hidden="true" />
                Back to register
              </PerformanceActionLink>
            </div>
          }
        />

        <div className="px-5 pb-5">
          <PerformanceGrid className="grid-cols-1 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <article className="">
              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <span className="">
                  <Settings aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Asset profile</h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm">
                    Key ownership, acquisition, and value details.
                  </p>
                </div>
              </div>

              <dl className="mt-5 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <dt className="text-slate-500 dark:text-slate-400">Acquisition date</dt>
                  <dd className="font-medium">
                    {asset.purchaseDate.toLocaleDateString("en-IN")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <dt className="text-slate-500 dark:text-slate-400">Original cost</dt>
                  <dd className="font-mono tabular-nums tracking-tight font-semibold">
                    Rs.{" "}
                    {purchaseValue.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <dt className="text-slate-500 dark:text-slate-400">Depreciation rate</dt>
                  <dd className="font-medium">{asset.depreciationRate}% p.a.</dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3">
                  <dt className="text-slate-500 dark:text-slate-400">Accumulated depreciation</dt>
                  <dd className="font-mono tabular-nums tracking-tight font-semibold">
                    Rs.{" "}
                    {accumulatedDepreciation.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="font-semibold text-(--frappe-primary-strong)">
                    Net book value
                  </dt>
                  <dd className="font-mono tabular-nums tracking-tight font-semibold text-(--frappe-primary-strong)">
                    Rs.{" "}
                    {bookValue.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                    })}
                  </dd>
                </div>
              </dl>
            </article>

            <article className="">
              <div className="flex items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
                <span className="">
                  <Calendar aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Depreciation journal history</h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm">
                    Monthly straight-line depreciation postings linked to this asset.
                  </p>
                </div>
              </div>

              {asset.depreciationEntries.length === 0 ? (
                <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  No depreciation postings are registered yet. Apply monthly runs
                  from the asset register.
                </div>
              ) : (
                <div className="mt-5">
                  <PerformanceTable>
                    <PerformanceTableHeader>
                      <PerformanceTableRow>
                        <PerformanceTableHead>
                          Depreciation date
                        </PerformanceTableHead>
                        <PerformanceTableHead>
                          Applied amount
                        </PerformanceTableHead>
                        <PerformanceTableHead>
                          Linked journal entry
                        </PerformanceTableHead>
                      </PerformanceTableRow>
                    </PerformanceTableHeader>
                    <PerformanceTableBody>
                      {asset.depreciationEntries.map((entry) => {
                        const depDate = new Date(entry.depreciationDate);
                        const monthStr = depDate.toLocaleString("en-IN", {
                          month: "long",
                          year: "numeric",
                        });

                        return (
                          <PerformanceTableRow key={entry.id}>
                            <PerformanceTableCell className="font-medium">
                              {monthStr}
                            </PerformanceTableCell>
                            <PerformanceTableCell className="font-mono tabular-nums tracking-tight font-semibold">
                              Rs.{" "}
                              {Number(entry.depreciationAmount).toLocaleString(
                                "en-IN",
                                { minimumFractionDigits: 2 },
                              )}
                            </PerformanceTableCell>
                            <PerformanceTableCell>
                              {entry.journalEntry ? (
                                <NextLink
                                  href={`/accounting/journal-entries/${entry.journalEntry.id}`}
                                  className=""
                                >
                                  {entry.journalEntry.voucherNo}
                                </NextLink>
                              ) : (
                                <span className="text-slate-500 dark:text-slate-400">Not linked</span>
                              )}
                            </PerformanceTableCell>
                          </PerformanceTableRow>
                        );
                      })}
                    </PerformanceTableBody>
                  </PerformanceTable>
                </div>
              )}
            </article>
          </PerformanceGrid>
        </div>
      </PerformanceSection>
    </div>
  );
}
