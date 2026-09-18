"use client";

import { CrmButton, CrmTable } from "@/modules/crm/components";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Package, Tag, Hash } from "lucide-react";
import type { ItemListItem } from "@/lib/items/types";
import { formatINRCompact } from "@/lib/items/formatters";

interface ItemDetailPageProps {
  item: ItemListItem;
  backPath?: string;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start py-2.5 border-b border-slate-200 dark:border-slate-800 last:border-0">
      <dt className="w-48 flex-shrink-0 text-xs text-slate-500 dark:text-slate-400 font-medium uppercase tracking-wide">{label}</dt>
      <dd className="text-sm text-slate-900 dark:text-slate-100">{value ?? "—"}</dd>
    </div>
  );
}

export function ItemDetailPage({ item, backPath = "/crm/items" }: ItemDetailPageProps) {
  const router = useRouter();

  return (
    <div className="h-full bg-slate-50 dark:bg-slate-950 overflow-y-auto">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-3 flex items-center gap-3">
        <CrmButton
          onClick={() => router.push(backPath)}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
          aria-label="Back to items"
        >
          <ArrowLeft size={14} />
        </CrmButton>
        <div className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
            <Package size={16} />
          </span>
          <div>
            <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.name}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{item.id}</p>
          </div>
        </div>
        <span
          className={`ml-auto text-xs px-2 py-0.5 rounded-full font-medium ${
            item.status === "Active"
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
              : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
          }`}
        >
          {item.status}
        </span>
      </div>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-6 py-6 space-y-6">
        {/* Overview */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Tag size={13} className="text-(--frappe-primary)" />
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Item Details</span>
          </div>
          <dl className="px-4">
            <Row label="Name" value={item.name} />
            <Row label="Type" value={item.type} />
            <Row label="SKU" value={item.sku || "—"} />
            <Row label="HSN/SAC" value={item.hsnSac || "—"} />
            <Row label="Usage Unit" value={item.usageUnit || "—"} />
            <Row label="Tax Preference" value={item.taxPreference} />
          </dl>
        </div>

        {/* Sales */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Hash size={13} className="text-(--frappe-primary)" />
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Sales Information</span>
          </div>
          <dl className="px-4">
            <Row label="Rate" value={<span className="font-mono font-semibold">{formatINRCompact(item.rate)}</span>} />
            <Row label="Description" value={item.description || "—"} />
          </dl>
        </div>

        {/* Purchase */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
            <Hash size={13} className="text-(--frappe-primary)" />
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Purchase Information</span>
          </div>
          <dl className="px-4">
            <Row label="Purchase Rate" value={<span className="font-mono font-semibold">{formatINRCompact(item.purchaseRate)}</span>} />
            <Row label="Purchase Description" value={item.purchaseDescription || "—"} />
          </dl>
        </div>

        {/* Price List */}
        {item.priceList && item.priceList.length > 0 && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
            <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <Hash size={13} className="text-(--frappe-primary)" />
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 uppercase tracking-wide">Multi-Currency Price List</span>
            </div>
            <div className="px-4 py-3">
              <div className="overflow-x-auto">
                <CrmTable className="w-full text-left text-xs text-slate-900 dark:text-slate-100">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                      <th className="pb-2">Currency</th>
                      <th className="pb-2">Exchange Rate (1 Foreign Unit = X INR)</th>
                      <th className="pb-2 text-right">Selling Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {item.priceList.map((pl) => (
                      <tr key={pl.currency} className="hover:bg-slate-50 dark:hover:bg-slate-800">
                        <td className="py-2 font-medium text-slate-500 dark:text-slate-400">{pl.currency}</td>
                        <td className="py-2 text-slate-500 dark:text-slate-400 font-mono">{pl.exchangeRate.toFixed(4)}</td>
                        <td className="py-2 text-right font-mono font-semibold text-slate-500 dark:text-slate-400">
                          {pl.currency} {pl.customPrice?.toFixed(2) ?? (item.rate / pl.exchangeRate).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </CrmTable>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
