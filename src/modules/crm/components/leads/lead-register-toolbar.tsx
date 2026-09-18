"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Settings2 } from "lucide-react";

type LeadTabKey = "unopened" | "not_interested" | "unreachable";

function formatStatusLabel(value: string) {
  return value.replaceAll("_", " ");
}

function buildLeadsHref({
  search,
  status,
  tab,
}: {
  search?: string;
  status?: string;
  tab: LeadTabKey;
}) {
  const params = new URLSearchParams();
  params.set("tab", tab);
  if (search?.trim()) params.set("search", search.trim());
  if (status) params.set("status", status);
  return `/crm/leads?${params.toString()}`;
}

const TABS: { key: LeadTabKey; label: string }[] = [
  { key: "unopened", label: "Unopened / Due" },
  { key: "not_interested", label: "Not Interested" },
  { key: "unreachable", label: "Unreachable" },
];

export function LeadRegisterToolbar({
  displayedCount,
  leadStatuses,
  search,
  status,
  tab,
  tabCounts,
  totalCount,
}: {
  displayedCount: number;
  leadStatuses: string[];
  search: string;
  status: string;
  tab: LeadTabKey;
  tabCounts: Record<LeadTabKey, number>;
  totalCount: number;
}) {
  const router = useRouter();
  const [searchDraft, setSearchDraft] = useState(search);

  const pushFilters = ({
    nextSearch = searchDraft,
    nextStatus = status,
    nextTab = tab,
  }: {
    nextSearch?: string;
    nextStatus?: string;
    nextTab?: LeadTabKey;
  }) => {
    router.push(buildLeadsHref({ search: nextSearch, status: nextStatus, tab: nextTab }));
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs">
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4">
        <form
          className="relative flex-1 max-w-md"
          onSubmit={(event) => {
            event.preventDefault();
            pushFilters({ nextSearch: searchDraft });
          }}
        >
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            aria-label="Search leads"
            type="search"
            name="search"
            value={searchDraft}
            onChange={(event) => setSearchDraft(event.target.value)}
            placeholder="Search leads by name, email, company..."
            className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
          />
        </form>

        <select
          aria-label="Filter by lead status"
          value={status}
          onChange={(event) => pushFilters({ nextStatus: event.target.value })}
          className="w-full lg:w-56 appearance-none px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 font-medium focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
        >
          <option value="">All Statuses</option>
          {leadStatuses.map((item) => (
            <option key={item} value={item}>
              {formatStatusLabel(item)}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/crm/lead-sources"
            className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-sm rounded-xl transition-all"
          >
            <Settings2 size={14} />
            <span>Lead Sources</span>
          </Link>
          <Link
            href="/crm/leads/new"
            className="inline-flex items-center gap-1.5 py-2 px-3.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white font-semibold text-sm rounded-xl shadow-sm transition-colors active:scale-[0.99]"
          >
            <Plus size={14} />
            <span>Create Lead</span>
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-1.5">
          {TABS.map(({ key, label }) => {
            const isActive = tab === key;
            return (
              <Link
                key={key}
                href={buildLeadsHref({ search, status, tab: key })}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  isActive
                    ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 border-slate-200 dark:border-slate-700"
                }`}
              >
                {label}
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                    isActive
                      ? "bg-white/70 dark:bg-slate-900/40"
                      : "bg-slate-200/70 dark:bg-slate-700/70"
                  }`}
                >
                  {tabCounts[key]}
                </span>
              </Link>
            );
          })}
        </div>
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Showing {displayedCount} of {totalCount}
        </span>
      </div>
    </div>
  );
}
