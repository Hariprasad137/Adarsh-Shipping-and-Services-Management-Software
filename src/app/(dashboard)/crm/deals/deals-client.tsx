"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { toast } from "@/modules/notifications/client";
import { updateDealStageAction, deleteDealAction } from "@/modules/crm/actions";
import { List, Kanban, Search, Plus, Eye, Trash2 } from "lucide-react";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

interface Deal {
  id: string;
  name: string;
  stage: string;
  amount: number;
  probability: number;
  expectedCloseDate: Date | null;
  serviceType: string | null;
  logisticsCategory: string | null;
  account: { id: string; name: string } | null;
  owner: { id: string; name: string };
}

interface DealsClientProps {
  initialDeals: Deal[];
}

const STAGES = ["PROSPECTING", "QUALIFICATION", "PROPOSAL", "NEGOTIATION", "WON", "LOST"];
const STAGE_PROBABILITIES: Record<string, number> = {
  PROSPECTING: 10,
  QUALIFICATION: 20,
  PROPOSAL: 40,
  NEGOTIATION: 70,
  WON: 100,
  LOST: 0,
};

function MetricTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4">
      <div className="text-[10px] font-bold tracking-wider uppercase text-slate-400 dark:text-slate-500">
        {label}
      </div>
      <div className="mt-1.5 text-xl font-bold text-slate-900 dark:text-slate-100">{value}</div>
    </div>
  );
}

export function DealsClient({ initialDeals }: DealsClientProps) {
  const [deals, setDeals] = useState<Deal[]>(initialDeals);
  const [viewMode, setViewMode] = useState<"KANBAN" | "LIST">("KANBAN");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  const filteredDeals = useMemo(() => {
    return deals.filter((d) => {
      const matchesSearch =
        d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (d.account?.name || "").toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });
  }, [deals, searchQuery]);

  const stats = useMemo(() => {
    const openDeals = deals.filter((d) => d.stage !== "WON" && d.stage !== "LOST");
    const totalPipeline = openDeals.reduce((sum, d) => sum + d.amount, 0);
    const totalForecast = openDeals.reduce((sum, d) => sum + d.amount * (d.probability / 100), 0);
    const wonCount = deals.filter((d) => d.stage === "WON").length;
    return { totalPipeline, totalForecast, openCount: openDeals.length, wonCount };
  }, [deals]);

  const { totalPages, currentPage, paginated: paginatedDeals } = paginate(
    filteredDeals,
    page,
    rowsPerPage,
  );

  const handleStageChange = async (dealId: string, newStage: string) => {
    setUpdatingId(dealId);
    const prob = STAGE_PROBABILITIES[newStage] || 0;
    const res = await updateDealStageAction(dealId, newStage, prob);
    setUpdatingId(null);

    if (res.ok) {
      toast.success(`Deal stage updated to ${newStage.replace("_", " ")}`);
      setDeals((prev) =>
        prev.map((d) => (d.id === dealId ? { ...d, stage: newStage, probability: prob } : d)),
      );
    } else {
      toast.error(res.error);
    }
  };

  const handleDelete = async (dealId: string) => {
    if (!confirm("Are you sure you want to delete this deal?")) return;

    const res = await deleteDealAction(dealId);
    if (res.ok) {
      toast.success("Deal deleted successfully");
      setDeals((prev) => prev.filter((d) => d.id !== dealId));
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricTile label="Open Pipeline" value={`₹${stats.totalPipeline.toLocaleString("en-IN")}`} />
        <MetricTile label="Weighted Forecast" value={`₹${stats.totalForecast.toLocaleString("en-IN")}`} />
        <MetricTile label="Active Enquiries" value={`${stats.openCount} Deals`} />
        <MetricTile label="Negotiations Won" value={`${stats.wonCount} Closed`} />
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full max-w-md">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Filter deals by name or account..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
          />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 rounded-xl">
            {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
            <button
              type="button"
              onClick={() => setViewMode("KANBAN")}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === "KANBAN"
                  ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                  : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              }`}
              title="Pipeline Kanban Grid"
            >
              <Kanban size={16} />
            </button>
            {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
            <button
              type="button"
              onClick={() => setViewMode("LIST")}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === "LIST"
                  ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                  : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              }`}
              title="Table List View"
            >
              <List size={16} />
            </button>
          </div>
          <Link
            href="/crm/deals/new"
            className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white font-semibold text-sm rounded-xl shadow-sm transition-colors"
          >
            <Plus size={14} />
            <span>Create Deal</span>
          </Link>
        </div>
      </div>

      {viewMode === "KANBAN" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 items-start select-none overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const stageDeals = filteredDeals.filter((d) => d.stage === stage);
            const stageSum = stageDeals.reduce((sum, d) => sum + d.amount, 0);

            return (
              <div
                key={stage}
                className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-3 space-y-3 shrink-0 min-w-60"
              >
                <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-700 pb-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                    {stage.replace("_", " ")}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 px-2 py-0.5 rounded-full">
                    {stageDeals.length}
                  </span>
                </div>
                <div className="text-[10px] font-bold text-(--frappe-primary)">
                  ₹{stageSum.toLocaleString("en-IN")}
                </div>

                <div className="space-y-2.5 min-h-75 overflow-y-auto max-h-125">
                  {stageDeals.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 text-xs italic">No deals</div>
                  ) : (
                    stageDeals.map((deal) => (
                      <div
                        key={deal.id}
                        className={`p-3 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl hover:border-(--frappe-primary) transition-all space-y-2 ${
                          updatingId === deal.id ? "opacity-50" : ""
                        }`}
                      >
                        <div className="space-y-1">
                          <Link
                            href={`/crm/deals/${deal.id}`}
                            className="font-semibold text-slate-900 dark:text-slate-100 text-xs block hover:underline hover:text-(--frappe-primary) truncate pr-4"
                          >
                            {deal.name}
                          </Link>
                          {deal.account ? (
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                              {deal.account.name}
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center justify-between text-[11px] font-bold text-(--frappe-primary)">
                          <span>₹{deal.amount.toLocaleString("en-IN")}</span>
                          <span className="text-[9px] text-slate-500 dark:text-slate-400 uppercase tracking-wide bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                            {deal.probability}%
                          </span>
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1.5">
                          <span className="min-w-0 flex-1 truncate text-[9px] text-slate-500 dark:text-slate-400">
                            Owner: {deal.owner.name.split(" ")[0]}
                          </span>
                          <select
                            value={deal.stage}
                            onChange={(e) => handleStageChange(deal.id, e.target.value)}
                            disabled={updatingId === deal.id}
                            className="shrink-0 appearance-none bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[9.5px] font-semibold text-slate-600 dark:text-slate-300 rounded px-1 py-0.5 focus:outline-none focus:border-(--frappe-primary) cursor-pointer"
                          >
                            {STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st.replace("_", " ")}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
          {filteredDeals.length === 0 ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-sm">
              No deals matched search criteria
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800">
                    <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Deal Name
                    </th>
                    <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Account Name
                    </th>
                    <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Deal Stage
                    </th>
                    <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Value
                    </th>
                    <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Close Date
                    </th>
                    <th className="text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Owner
                    </th>
                    <th className="text-right px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedDeals.map((deal) => (
                    <tr
                      key={deal.id}
                      className="border-b border-slate-100 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={`/crm/deals/${deal.id}`}
                          className="font-semibold text-slate-900 dark:text-slate-100 hover:text-(--frappe-primary) transition-colors"
                        >
                          {deal.name}
                        </Link>
                        {deal.serviceType ? (
                          <span className="text-xs text-slate-500 dark:text-slate-400 block mt-0.5">
                            {deal.serviceType} • {deal.logisticsCategory || "CHA"}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        {deal.account ? (
                          <Link
                            href={`/crm/customers/${deal.account.id}`}
                            className="hover:underline text-(--frappe-primary)"
                          >
                            {deal.account.name}
                          </Link>
                        ) : (
                          <span className="text-slate-400 italic text-xs">No account</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            deal.stage === "WON"
                              ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                              : deal.stage === "LOST"
                                ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400"
                                : "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                          }`}
                        >
                          {deal.stage.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-(--frappe-primary)">
                        ₹{deal.amount.toLocaleString("en-IN")}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">
                        {deal.expectedCloseDate
                          ? new Date(deal.expectedCloseDate).toLocaleDateString("en-IN")
                          : "No Close Date"}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-400">{deal.owner.name}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/crm/deals/${deal.id}`}
                            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          >
                            <Eye size={16} />
                          </Link>
                          {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
                          <button
                            type="button"
                            onClick={() => handleDelete(deal.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800">
                <ListPagination
                  page={currentPage}
                  totalPages={totalPages}
                  totalItems={filteredDeals.length}
                  rowsPerPage={rowsPerPage}
                  onPageChange={setPage}
                  onRowsPerPageChange={(value) => {
                    setRowsPerPage(value);
                    setPage(1);
                  }}
                  itemLabel="deals"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
