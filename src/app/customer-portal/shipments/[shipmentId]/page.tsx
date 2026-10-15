import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Check,
  FolderKanban,
  PackageCheck,
} from "lucide-react";
import type { BadgeVariant } from "@/components/ui/badge";
import {
  CustomerPortalMetrics,
  CustomerPortalPage,
  CustomerPortalPageHeader,
  CustomerPortalSectionHeading,
} from "@/components/monolith";
import { WorkspaceMetric } from "@/components/layout/workspace";
import {
  OperationalDataTable,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import {
  getChaJobStatusBadgeVariant,
  getChaPriorityBadgeVariant,
} from "@/lib/cha-badges";
import { requirePortalSession } from "@/modules/customer-portal/auth";
import { getCustomerPortalShipmentDetailData } from "@/modules/customer-portal/shipments";
import { ChecklistDecisionsClient } from "./checklist-decisions-client";
import { CustomerShipmentUploadCard } from "./customer-shipment-upload-card";
import { DocumentsTableClient } from "./documents-table-client";

const BADGE_TONE_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900",
  warning: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
  success: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
  secondary: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent",
  destructive: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900",
};

function Pill({ variant, children }: { variant: BadgeVariant; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${BADGE_TONE_CLASSES[variant]}`}
    >
      {children}
    </span>
  );
}

export default async function CustomerPortalShipmentDetailPage({
  params,
}: {
  params: Promise<{ shipmentId: string }>;
}) {
  const session = await requirePortalSession();
  const { shipmentId } = await params;
  const data = await getCustomerPortalShipmentDetailData(session, shipmentId);

  if (!data) {
    notFound();
  }

  return (
    <CustomerPortalPage>
      <CustomerPortalPageHeader
        eyebrow="Shipment workspace"
        title={data.shipment.jobNumber}
        description={`${data.shipment.title}. Customer Ref: ${data.shipment.customerRef || "—"} · Last updated ${formatDateTime(data.shipment.updatedAt)}`}
        icon={<PackageCheck size={22} />}
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Link
              href="/customer-portal/shipments"
              className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
            >
              <ArrowLeft className="size-3.5" />
              Back To Shipments
            </Link>
            <Pill variant="secondary">{data.shipment.stageLabel}</Pill>
            <Pill
              variant={getChaJobStatusBadgeVariant(
                data.shipment.status.replaceAll(" ", "_"),
              )}
            >
              {data.shipment.status}
            </Pill>
            <Pill
              variant={getChaPriorityBadgeVariant(
                data.shipment.priority.replaceAll(" ", "_"),
              )}
            >
              {data.shipment.priority}
            </Pill>
          </div>
        }
      />

      <CustomerPortalMetrics>
        <WorkspaceMetric
          label="Open Queries"
          value={data.overview.openQueryCount}
        />
        <WorkspaceMetric
          label="Shared Docs"
          value={data.overview.sharedDocumentCount}
        />
        <WorkspaceMetric
          label="Open Checklist Actions"
          value={data.overview.pendingChecklistCount}
          className={
            data.overview.pendingChecklistCount > 0
              ? "border-amber-200/80 dark:border-amber-900 border-l-[3.5px] border-l-amber-500 bg-amber-50/40 dark:bg-amber-500/10"
              : undefined
          }
        />
        <WorkspaceMetric
          label="Recent Updates"
          value={data.recentUpdates.length}
        />
      </CustomerPortalMetrics>

      <CustomerPortalSectionHeading
        index="01"
        title="Shipment operations"
        description="Customer-visible checklists, documents, queries, milestones, and updates for this shipment."
      />
      <section className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <ChecklistDecisionsClient
            checklists={data.checklists}
            error={data.sectionErrors.checklists}
          />
          <CustomerShipmentUploadCard shipmentId={data.shipment.id} />
          <DocumentsTableClient
            documents={data.documents}
            error={data.sectionErrors.documents}
          />
          <QueriesTable data={data} />
        </div>

        <div className="space-y-6 xl:col-span-5">
          <ShipmentOverviewCard data={data} />
          <RecentUpdatesCard data={data} />
        </div>
      </section>
    </CustomerPortalPage>
  );
}

function ShipmentOverviewCard({
  data,
}: {
  data: NonNullable<
    Awaited<ReturnType<typeof getCustomerPortalShipmentDetailData>>
  >;
}) {
  const shipment = data.shipment;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
          <FolderKanban size={16} />
        </span>
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Shipment Overview
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Customer-safe dates, workflow references, and readiness
            indicators.
          </p>
        </div>
      </div>
      <div className="space-y-4 pt-4">
        <OverviewRow label="Current Stage" value={shipment.stageLabel} />
        <OverviewRow
          label="Created"
          value={formatDateTime(shipment.createdAt)}
        />
        <OverviewRow
          label="Target / ETA"
          value={
            shipment.estimatedClosureDate
              ? formatDate(shipment.estimatedClosureDate)
              : "—"
          }
        />
        <OverviewRow
          label="Filing Status"
          value={shipment.filingStatus || "—"}
        />
        <OverviewRow
          label="Estimated Filing Date"
          value={
            shipment.estimatedFilingDate
              ? formatDate(shipment.estimatedFilingDate)
              : "—"
          }
        />
        <OverviewRow
          label="Actual Filing Date"
          value={
            shipment.actualFilingDate
              ? formatDate(shipment.actualFilingDate)
              : "—"
          }
        />
        <OverviewRow
          label="Filing Reference"
          value={shipment.filingReference || "—"}
        />
        <OverviewRow
          label="Bill Reference"
          value={shipment.billReference || "—"}
        />
        <OverviewRow
          label="Additional Data"
          value={shipment.additionalDataStatus || "—"}
        />
        <OverviewRow
          label="Vessel Inward Date"
          value={
            shipment.vesselInwardDate
              ? formatDate(shipment.vesselInwardDate)
              : "—"
          }
        />
        <OverviewRow
          label="IGM"
          value={shipment.importGeneralManifest || "—"}
        />
        <OverviewRow
          label="EGM"
          value={shipment.exportGeneralManifest || "—"}
        />
        <OverviewRow
          label="DO Validity"
          value={
            shipment.deliveryOrderValidity
              ? formatDate(shipment.deliveryOrderValidity)
              : "—"
          }
        />
      </div>
    </div>
  );
}

function QueriesTable({
  data,
}: {
  data: NonNullable<
    Awaited<ReturnType<typeof getCustomerPortalShipmentDetailData>>
  >;
}) {
  const error = data.sectionErrors.queries;

  return (
    <OperationalDataTable>
      <OperationalDataTableHeader eyebrow="Query threads" title="Outstanding Queries">
        <p>Open customer-visible threads and the latest visible message activity.</p>
      </OperationalDataTableHeader>
      {error ? (
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Section Status</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              <OperationalTableEmpty colSpan={5}>{error}</OperationalTableEmpty>
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      ) : (
        <OperationalDataTableWrap>
          <OperationalTable>
            <thead>
              <tr>
                <OperationalTableHead>Query</OperationalTableHead>
                <OperationalTableHead>Priority</OperationalTableHead>
                <OperationalTableHead>Status</OperationalTableHead>
                <OperationalTableHead>Due Date</OperationalTableHead>
                <OperationalTableHead>Latest Visible Messages</OperationalTableHead>
              </tr>
            </thead>
            <tbody>
              {data.queries.length === 0 ? (
                <OperationalTableEmpty colSpan={5}>
                  No customer-visible open queries are pending for this shipment.
                </OperationalTableEmpty>
              ) : (
                data.queries.map((query) => (
                  <tr key={query.id}>
                    <OperationalTableCell>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {query.title}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {query.detail}
                      </div>
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <Pill
                        variant={
                          query.priority === "URGENT" || query.priority === "HIGH"
                            ? "destructive"
                            : "warning"
                        }
                      >
                        {query.priority}
                      </Pill>
                    </OperationalTableCell>
                    <OperationalTableCell>
                      <div className="space-y-2">
                        <Pill
                          variant={
                            query.requiresCustomerAction ? "warning" : "secondary"
                          }
                        >
                          {query.status}
                        </Pill>
                        {query.requiresCustomerAction ? (
                          <div className="text-xs text-amber-600 dark:text-amber-400">
                            Customer response required
                          </div>
                        ) : null}
                      </div>
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {query.requiredResponseBy
                        ? formatDate(query.requiredResponseBy)
                        : "—"}
                    </OperationalTableCell>
                    <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                      {query.recentMessages.length === 0 ? (
                        "No customer-visible messages yet"
                      ) : (
                        <div className="space-y-2">
                          {query.recentMessages.map((message, index) => (
                            <div
                              key={`${query.id}-${index}`}
                              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-3 py-2"
                            >
                              <div className="text-xs">
                                {truncate(message.body, 120)}
                              </div>
                              <div className="mt-1 text-[11px] uppercase tracking-[0.16em]">
                                {formatDateTime(message.createdAt)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </OperationalTableCell>
                  </tr>
                ))
              )}
            </tbody>
          </OperationalTable>
        </OperationalDataTableWrap>
      )}
    </OperationalDataTable>
  );
}

function RecentUpdatesCard({
  data,
}: {
  data: NonNullable<
    Awaited<ReturnType<typeof getCustomerPortalShipmentDetailData>>
  >;
}) {
  const error = data.sectionErrors.recentUpdates;

  return (
    <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
      <div className="flex items-center gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
        <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
          <PackageCheck size={16} />
        </span>
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Recent Shipment Updates
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Customer-safe timeline events only.
          </p>
        </div>
      </div>
      <div className="space-y-3 pt-4">
        {error ? (
          <SectionFallback message={error} />
        ) : data.recentUpdates.length === 0 ? (
          <SectionFallback message="No recent customer-facing updates are available for this shipment yet." />
        ) : (
          <div className="space-y-0">
            {data.recentUpdates.map((update, index) => {
              const isLast = index === data.recentUpdates.length - 1;
              return (
                <div
                  key={update.id}
                  className="relative flex gap-4 pb-6 last:pb-0"
                >
                  <div className="relative flex w-12 shrink-0 justify-center">
                    {!isLast ? (
                      <span className="absolute bottom-[-1.5rem] left-1/2 top-11 w-px -translate-x-1/2 bg-indigo-100 dark:bg-indigo-900" />
                    ) : null}
                    <div className="relative mt-1 flex h-11 w-11 items-center justify-center rounded-full border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-500/10">
                      <div className="flex h-6.5 w-6.5 items-center justify-center rounded-full border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900">
                        <Check className="size-3.5 text-indigo-600 dark:text-indigo-400" />
                      </div>
                    </div>
                  </div>
                  <div className="min-w-0 flex-1 pt-1">
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_132px] sm:items-start sm:gap-4">
                      <div className="min-w-0 space-y-1">
                        <p className="text-base font-medium text-slate-900 dark:text-slate-100">
                          {update.title}
                        </p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {update.detail}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400 sm:pt-1 sm:text-right">
                        {formatDateTime(update.occurredAt)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function OverviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-3 last:border-b-0 last:pb-0">
      <p className="text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase mt-1">
        {label}
      </p>
      <p className="text-right text-sm text-slate-900 dark:text-slate-100">{value}</p>
    </div>
  );
}

function SectionFallback({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-6 text-sm text-slate-500 dark:text-slate-400">
      {message}
    </div>
  );
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function truncate(value: string, limit: number) {
  return value.length > limit ? `${value.slice(0, limit - 1)}…` : value;
}
