import Link from "next/link";
import type { ReactNode } from "react";
import {
  ExternalLink,
  Filter,
  FolderKanban,
  ListFilter,
  PackageCheck,
  Search,
  TriangleAlert,
} from "lucide-react";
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
  getChaStageBadgeVariant,
} from "@/lib/cha-badges";
import type { BadgeVariant } from "@/components/ui/badge";
import { requirePortalSession } from "@/modules/customer-portal/auth";
import {
  getCustomerPortalShipmentsData,
  parseCustomerPortalShipmentFilters,
} from "@/modules/customer-portal/shipments";

const BADGE_TONE_CLASSES: Record<BadgeVariant, string> = {
  default: "bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-200 dark:border-indigo-900",
  warning: "bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900",
  success: "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900",
  secondary: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-transparent",
  destructive: "bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900",
};

function Pill({ variant, children }: { variant: BadgeVariant; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${BADGE_TONE_CLASSES[variant]}`}
    >
      {children}
    </span>
  );
}

export default async function CustomerPortalShipmentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePortalSession();
  const filters = parseCustomerPortalShipmentFilters(await searchParams);
  const data = await getCustomerPortalShipmentsData(session, filters);

  return (
    <CustomerPortalPage>
      <CustomerPortalPageHeader
        eyebrow="CHA customer shipments"
        title="Shipment Catalogue"
        description={
          <>
            Browse CHA jobs linked to {session.portalUser.customer.name}, narrow
            them by status and stage, and open each shipment&apos;s read-only
            customer workspace.
          </>
        }
        icon={<FolderKanban size={22} />}
        actions={
          <Link
            href="/customer-portal/dashboard"
            className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
          >
            Dashboard
            <ExternalLink className="size-3.5" />
          </Link>
        }
      />

      <CustomerPortalMetrics>
        <StatCard
          title="Total Shipments"
          value={data.summary.totalShipments}
          helper="All CHA jobs linked to this customer account"
          icon={<FolderKanban size={16} />}
        />
        <StatCard
          title="Active Shipments"
          value={data.summary.activeShipments}
          helper="Shipments still moving through the CHA workflow"
          icon={<PackageCheck size={16} />}
        />
        <StatCard
          title="Awaiting Customer Action"
          value={data.summary.awaitingCustomerAction}
          helper="Jobs with checklist or query follow-up"
          icon={<TriangleAlert size={16} />}
          tone={data.summary.awaitingCustomerAction > 0 ? "warning" : "primary"}
        />
        <StatCard
          title="Recently Completed"
          value={data.summary.recentlyCompletedShipments}
          helper="Filed or completed shipments from the last 30 days"
          icon={<PackageCheck size={16} />}
        />
      </CustomerPortalMetrics>

      <CustomerPortalSectionHeading
        index="01"
        title="Shipment logbook"
        description="Search and review customer-scoped CHA shipments without introducing a second page wrapper or nested scroll surface."
      />
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <div className="p-5 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              <Filter size={16} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Search And Filters
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Server-side filters scoped only to this customer account.
              </p>
            </div>
          </div>
        </div>
        <div className="p-5">
          <form className="grid grid-cols-1 gap-4 lg:grid-cols-12" method="get">
            <div className="lg:col-span-4">
              <label className="block text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
                Search
              </label>
              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                <input
                  name="q"
                  defaultValue={data.filters.q}
                  placeholder="Job number, shipment title, or customer ref"
                  className="w-full pl-10 px-3 py-2.5 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-300 dark:focus:border-indigo-700"
                />
              </div>
            </div>

            <FilterSelect
              name="stage"
              label="Stage"
              value={data.filters.stage ?? ""}
              options={data.filterOptions.stages}
            />
            <FilterSelect
              name="status"
              label="Status"
              value={data.filters.status ?? ""}
              options={data.filterOptions.statuses.map((value) => ({
                value,
                label: value.replaceAll("_", " "),
              }))}
            />
            <FilterSelect
              name="priority"
              label="Priority"
              value={data.filters.priority ?? ""}
              options={data.filterOptions.priorities.map((value) => ({
                value,
                label: value.replaceAll("_", " "),
              }))}
            />
            <FilterSelect
              name="attention"
              label="Attention"
              value={data.filters.attention}
              options={[
                { value: "all", label: "All Shipments" },
                { value: "needs_action", label: "Needs Customer Action" },
              ]}
            />
            <FilterSelect
              name="completion"
              label="Completion"
              value={data.filters.completion}
              options={[
                { value: "all", label: "All States" },
                { value: "recent", label: "Recently Completed" },
              ]}
            />
            <FilterSelect
              name="sort"
              label="Sort"
              value={data.filters.sort}
              options={[
                { value: "updatedAt_desc", label: "Last Updated" },
                { value: "createdAt_desc", label: "Created Date" },
                { value: "eta_asc", label: "Target / ETA" },
              ]}
            />

            <div className="flex items-end gap-2 lg:col-span-12">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs rounded-lg shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99]"
              >
                <ListFilter className="size-3.5" />
                Apply Filters
              </button>
              <Link
                href="/customer-portal/shipments"
                className="inline-flex items-center justify-center py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs rounded-lg transition-all"
              >
                Reset
              </Link>
              <p className="ml-auto text-xs text-slate-500 dark:text-slate-400">
                Showing{" "}
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                  {data.totalResults}
                </span>{" "}
                shipment{data.totalResults === 1 ? "" : "s"}
              </p>
            </div>
          </form>
        </div>
      </div>

      <OperationalDataTable>
        <OperationalDataTableHeader eyebrow="Read-only view" title="Shipments">
          <p>Customer-scoped CHA jobs and follow-up indicators.</p>
        </OperationalDataTableHeader>
        {data.sectionErrors.shipments ? (
          <OperationalDataTableWrap>
            <OperationalTable>
              <thead>
                <tr>
                  <OperationalTableHead>Section Status</OperationalTableHead>
                </tr>
              </thead>
              <tbody>
                <OperationalTableEmpty colSpan={8}>
                  {data.sectionErrors.shipments}
                </OperationalTableEmpty>
              </tbody>
            </OperationalTable>
          </OperationalDataTableWrap>
        ) : (
          <OperationalDataTableWrap>
            <OperationalTable>
              <thead>
                <tr>
                  <OperationalTableHead>Shipment</OperationalTableHead>
                  <OperationalTableHead>Customer Ref</OperationalTableHead>
                  <OperationalTableHead>Current Stage</OperationalTableHead>
                  <OperationalTableHead>Status</OperationalTableHead>
                  <OperationalTableHead>Priority</OperationalTableHead>
                  <OperationalTableHead>Attention</OperationalTableHead>
                  <OperationalTableHead>Last Updated</OperationalTableHead>
                  <OperationalTableHead>Target / ETA</OperationalTableHead>
                </tr>
              </thead>
              <tbody>
                {data.shipments.length === 0 ? (
                  <OperationalTableEmpty colSpan={8}>
                    {data.summary.totalShipments === 0
                      ? "No CHA shipments are linked to this customer account yet."
                      : "No shipments match the current filters."}
                  </OperationalTableEmpty>
                ) : (
                  data.shipments.map((shipment) => (
                    <tr key={shipment.id}>
                      <OperationalTableCell className="font-medium">
                        <Link
                          href={shipment.href}
                          className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors"
                        >
                          {shipment.jobNumber}
                        </Link>
                        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          {shipment.title}
                        </div>
                      </OperationalTableCell>
                      <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                        {shipment.customerRef || "—"}
                      </OperationalTableCell>
                      <OperationalTableCell>
                        <Pill variant={getChaStageBadgeVariant(shipment.stageKey)}>
                          {shipment.stageLabel}
                        </Pill>
                      </OperationalTableCell>
                      <OperationalTableCell>
                        <Pill variant={getChaJobStatusBadgeVariant(shipment.status)}>
                          {shipment.status.replaceAll("_", " ")}
                        </Pill>
                      </OperationalTableCell>
                      <OperationalTableCell>
                        <Pill variant={getChaPriorityBadgeVariant(shipment.priority)}>
                          {shipment.priority.replaceAll("_", " ")}
                        </Pill>
                      </OperationalTableCell>
                      <OperationalTableCell>
                        {shipment.hasCustomerAction ? (
                          <div className="space-y-2">
                            <Pill variant="warning">Needs Follow-Up</Pill>
                            <div className="text-xs text-slate-500 dark:text-slate-400">
                              {buildAttentionSummary(shipment)}
                            </div>
                          </div>
                        ) : (
                          <Pill variant="success">Up To Date</Pill>
                        )}
                      </OperationalTableCell>
                      <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                        <div>{formatDateTime(shipment.updatedAt)}</div>
                        {shipment.recentUpdateAt ? (
                          <div className="mt-1 text-xs">
                            Visible update{" "}
                            {formatDateTime(shipment.recentUpdateAt)}
                          </div>
                        ) : null}
                      </OperationalTableCell>
                      <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                        {shipment.estimatedClosureDate
                          ? formatDate(shipment.estimatedClosureDate)
                          : "—"}
                      </OperationalTableCell>
                    </tr>
                  ))
                )}
              </tbody>
            </OperationalTable>
          </OperationalDataTableWrap>
        )}
      </OperationalDataTable>
    </CustomerPortalPage>
  );
}

function FilterSelect({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value: string;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <div className="lg:col-span-2">
      <label className="block text-[11px] font-bold tracking-widest text-slate-500 dark:text-slate-400 uppercase">
        {label}
      </label>
      <select
        name={name}
        defaultValue={value}
        className="mt-2 w-full px-3 py-2.5 pr-8 text-sm rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/40 focus:border-indigo-300 dark:focus:border-indigo-700"
      >
        <option value="">All</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function StatCard({
  title,
  value,
  helper,
  icon,
  tone = "primary",
}: {
  title: string;
  value: number;
  helper: string;
  icon: ReactNode;
  tone?: "primary" | "warning";
}) {
  return (
    <WorkspaceMetric
      icon={icon}
      label={title}
      value={value}
      detail={helper}
      className={
        tone === "warning" && value > 0
          ? "border-amber-200/80 dark:border-amber-900 border-l-[3.5px] border-l-amber-500 bg-amber-50/40 dark:bg-amber-500/10"
          : undefined
      }
    />
  );
}

function buildAttentionSummary(shipment: {
  pendingDocumentCount: number;
  pendingChecklistCount: number;
  openQueryCount: number;
}) {
  const parts: string[] = [];
  if (shipment.pendingDocumentCount > 0)
    parts.push(`${shipment.pendingDocumentCount} doc`);
  if (shipment.pendingChecklistCount > 0)
    parts.push(`${shipment.pendingChecklistCount} checklist`);
  if (shipment.openQueryCount > 0)
    parts.push(`${shipment.openQueryCount} query`);
  return parts.join(" • ");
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
