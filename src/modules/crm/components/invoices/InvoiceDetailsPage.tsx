"use client";

import { Card } from "@/components/ui/card";

import Link from "next/link";
import { useMemo, useState } from "react";
import {ArrowLeft,MoreHorizontal,Search,ShieldAlert,Calendar,User,History,} from "lucide-react";
import { cn } from "@/lib/utils";
import { ApprovalActionBar, ApprovalLogList, type ApprovalCaps, type ApprovalLogEntry } from "@/modules/crm/components/ApprovalActionBar";
import type { ApprovalStatus } from "@/modules/crm/approval-workflow";

export type InvoiceDetailRecord = {
  id: string;
  invoiceNumber: string;
  type: "INVOICE" | "SALES_ORDER";
  date: string;
  dueDate: string | null;
  status: string;
  approvalStatus: string;
  discount: number;
  tax: number;
  total: number;
  customerName: string;
  billingAddress?: string;
  shippingAddress?: string;
  notes?: string;
  salesperson: string;
  items: Array<{
    id: string;
    name: string;
    qty: number;
    rate: number;
    taxPercent: number;
    amount: number;
  }>;
  approvalLogs: ApprovalLogEntry[];
  slaDeadline: string | null;
  reworkNote?: string | null;
};

export type SidebarInvoiceRecord = {
  id: string;
  invoiceNumber: string;
  type: "INVOICE" | "SALES_ORDER";
  customerName: string;
  status: string;
  approvalStatus: string;
  total: number;
  date: string;
};

interface InvoiceDetailsPageProps {
  invoice: InvoiceDetailRecord;
  caps: ApprovalCaps;
  allInvoices: SidebarInvoiceRecord[];
}

const statusTone: Record<string, string> = {
  DRAFT: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
  PENDING_APPROVAL: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  APPROVED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  REWORK: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  SENT: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  CUSTOMER_VIEWED: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  ACCEPTED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  INVOICED: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  DECLINED: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
  ACTIVE: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  COMPLETED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
};

function formatStatus(status: string) {
  return status.replace("_", " ");
}

function formatAmount(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(value);
}

function formatDate(dateStr: string) {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function InvoiceDetailsPage({
  invoice,
  caps,
  allInvoices,
}: InvoiceDetailsPageProps) {
  const [search, setSearch] = useState("");
  const [activeView, setActiveView] = useState<"all" | "INVOICE" | "SALES_ORDER">("all");
  const [activeTab, setActiveTab] = useState<"details" | "items" | "history">("details");

  const filteredInvoices = useMemo(() => {
    return allInvoices.filter((record) => {
      const matchesType = activeView === "all" ? true : record.type === activeView;
      const matchesSearch =
        record.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        record.customerName.toLowerCase().includes(search.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [activeView, search, allInvoices]);

  const isDeclined = invoice.type === "INVOICE" && invoice.approvalStatus === "DECLINED";
  const isSlaBreached = invoice.slaDeadline && new Date() > new Date(invoice.slaDeadline);

  return (
    <div className="flex flex-col xl:flex-row min-h-[calc(100vh-56px)] bg-white dark:bg-slate-900">
      {/* Sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-200/90 dark:border-slate-800 xl:w-90 xl:border-b-0 xl:border-r">
        <div className="border-b border-slate-200/90 dark:border-slate-800 px-4 py-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-bold tracking-wide text-slate-800 dark:text-slate-100">
              Documents
            </span>
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-xl border border-slate-200/90 dark:border-slate-800 text-slate-500 dark:text-slate-400"
              aria-label="More actions"
            >
              <MoreHorizontal className="size-4" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveView("all")}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                activeView === "all" ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
              )}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setActiveView("SALES_ORDER")}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                activeView === "SALES_ORDER" ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
              )}
            >
              Sales Orders
            </button>
            <button
              type="button"
              onClick={() => setActiveView("INVOICE")}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                activeView === "INVOICE" ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
              )}
            >
              Invoices
            </button>
          </div>
        </div>

        <div className="border-b border-slate-200/90 dark:border-slate-800 px-4 py-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search documents"
              className="h-11 w-full rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 pl-10 pr-3 text-sm text-slate-800 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft-border)"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredInvoices.map((record) => {
            const active = record.id === invoice.id;
            return (
              <Link
                key={record.id}
                href={`/crm/invoices/${record.id}`}
                className={cn(
                  "block border-b border-slate-100 dark:border-slate-800 px-4 py-4 transition-colors",
                  active ? "bg-(--frappe-primary-soft)" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[13px] text-slate-800 dark:text-slate-100">
                        {record.invoiceNumber}
                      </span>
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {formatAmount(record.total)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{record.customerName}</span>
                      <span>{formatDate(record.date)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1">
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                        {record.type.replace("_", " ")}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-wide",
                          statusTone[record.approvalStatus] ?? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                        )}
                      >
                        {formatStatus(record.approvalStatus)}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
          {filteredInvoices.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No matching documents found.
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 xl:p-8 space-y-4 overflow-y-auto">
        {/* Back to list */}
        <div className="flex items-center justify-between">
          <Link
            href="/crm/quotes"
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-(--frappe-primary) transition-colors"
          >
            <ArrowLeft className="size-4" />
            <span>Back to CRM</span>
          </Link>

          {/* Entity Badge and Type Title */}
          <div className="flex items-center gap-3">
            <span className="text-xs uppercase font-bold tracking-widest px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-slate-500 dark:text-slate-400">
              {invoice.type.replace("_", " ")}
            </span>
            <span
              className={cn(
                "inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider",
                statusTone[invoice.approvalStatus] ?? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
              )}
            >
              {formatStatus(invoice.approvalStatus)}
            </span>
          </div>
        </div>

        {/* Workflow Action Bar Card (Keep interactive outside gray-out) */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 block mb-1">Workflow Status</span>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold uppercase tracking-tight text-slate-800 dark:text-slate-100">
                  {invoice.invoiceNumber}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <ApprovalActionBar
                invoiceId={invoice.id}
                entityType={invoice.type}
                approvalStatus={invoice.approvalStatus as ApprovalStatus}
                caps={caps}
                reworkNote={invoice.reworkNote}
                onSuccess={() => window.location.reload()}
              />
            </div>
          </div>
        </div>

        {/* SLA Banner */}
        {isSlaBreached && (
          <div className="flex items-start gap-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 shadow-xs">
            <span className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <ShieldAlert size={18} />
            </span>
            <div>
              <h4 className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                {invoice.type === "SALES_ORDER" ? "30-Day Conversion SLA Breached" : "Response SLA Breached"}
              </h4>
              <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
                {invoice.type === "SALES_ORDER"
                  ? "This Sales Order has not been converted to an Invoice within 30 business days. An alert has been dispatched to the Accounts Manager."
                  : "No update has been received from the customer on this quote within the 2 business days SLA."}
              </p>
            </div>
          </div>
        )}

        {/* Details Card (Greyed out if Declined) */}
        <div
          className={cn(
            "space-y-4 transition-all duration-300",
            isDeclined && "opacity-60 saturate-50 pointer-events-none select-none"
          )}
        >
          {/* Tabs */}
          <div className="border-b border-slate-200/90 dark:border-slate-800 flex gap-6">
            <button
              onClick={() => setActiveTab("details")}
              className={cn(
                "pb-3 text-sm font-semibold tracking-wide uppercase transition-colors border-b-2",
                activeTab === "details"
                  ? "text-(--frappe-primary) border-(--frappe-primary)"
                  : "text-slate-500 dark:text-slate-400 border-transparent hover:text-(--frappe-primary)"
              )}
            >
              Document Details
            </button>
            <button
              onClick={() => setActiveTab("items")}
              className={cn(
                "pb-3 text-sm font-semibold tracking-wide uppercase transition-colors border-b-2",
                activeTab === "items"
                  ? "text-(--frappe-primary) border-(--frappe-primary)"
                  : "text-slate-500 dark:text-slate-400 border-transparent hover:text-(--frappe-primary)"
              )}
            >
              Line Items ({invoice.items.length})
            </button>
            <button
              onClick={() => setActiveTab("history")}
              className={cn(
                "pb-3 text-sm font-semibold tracking-wide uppercase transition-colors border-b-2",
                activeTab === "history"
                  ? "text-(--frappe-primary) border-(--frappe-primary)"
                  : "text-slate-500 dark:text-slate-400 border-transparent hover:text-(--frappe-primary)"
              )}
            >
              Approval Logs
            </button>
          </div>

          {/* Tab content - Details */}
          {activeTab === "details" && (
            <div className="grid gap-4 md:grid-cols-3">
              {/* Left Columns - Client & General */}
              <div className="md:col-span-2 space-y-4">
                {/* General Details */}
                <Card className="p-6">
                  <h3 className="text-sm font-semibold mb-4 text-slate-800 dark:text-slate-100">
                    General Information
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Document Date</span>
                      <div className="text-sm font-medium flex items-center gap-2 mt-1">
                        <Calendar className="size-4 text-(--frappe-primary)" />
                        <span>{formatDate(invoice.date)}</span>
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Due Date</span>
                      <div className="text-sm font-medium flex items-center gap-2 mt-1">
                        <Calendar className="size-4 text-(--frappe-primary)" />
                        <span>{formatDate(invoice.dueDate || "")}</span>
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Salesperson / Owner</span>
                      <div className="text-sm font-medium flex items-center gap-2 mt-1">
                        <User className="size-4 text-(--frappe-primary)" />
                        <span>{invoice.salesperson}</span>
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">SLA Deadline</span>
                      <div className="text-sm font-medium flex items-center gap-2 mt-1">
                        <ShieldAlert className="size-4 text-(--frappe-primary)" />
                        <span className={cn(isSlaBreached && "text-rose-600 dark:text-rose-400 font-bold")}>
                          {formatDate(invoice.slaDeadline || "")}
                        </span>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Customer Block */}
                <Card className="p-6">
                  <h3 className="text-sm font-semibold mb-4 text-slate-800 dark:text-slate-100">
                    Customer Details
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Customer Name</span>
                      <div className="text-sm font-bold text-slate-800 dark:text-slate-100 mt-1">
                        {invoice.customerName}
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Billing Address</span>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed whitespace-pre-line">
                          {invoice.billingAddress || "No billing address listed."}
                        </div>
                      </div>
                      <div>
                        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Shipping / Delivery Address</span>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed whitespace-pre-line">
                          {invoice.shippingAddress || "No shipping address listed."}
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Notes Block */}
                {invoice.notes && (
                  <Card className="p-6">
                    <h3 className="text-sm font-semibold mb-2 text-slate-800 dark:text-slate-100">
                      Terms &amp; Notes
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                      {invoice.notes}
                    </p>
                  </Card>
                )}
              </div>

              {/* Right Column - Financial Summary */}
              <div className="space-y-4">
                <Card className="p-6">
                  <h3 className="text-sm font-semibold mb-4 text-slate-800 dark:text-slate-100">
                    Financial Summary
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                      <span className="text-slate-500 dark:text-slate-400">Subtotal</span>
                      <span className="font-medium text-slate-800 dark:text-slate-100">
                        {formatAmount(invoice.total - invoice.tax)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                      <span className="text-slate-500 dark:text-slate-400">GST / Tax</span>
                      <span className="font-medium text-slate-800 dark:text-slate-100">
                        {formatAmount(invoice.tax)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                      <span className="text-slate-500 dark:text-slate-400">Discount</span>
                      <span className="font-medium text-slate-800 dark:text-slate-100">
                        {formatAmount(invoice.discount)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <span className="font-bold text-slate-800 dark:text-slate-100">Total</span>
                      <span className="text-lg font-bold text-(--frappe-primary)">
                        {formatAmount(invoice.total)}
                      </span>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* Tab content - Items */}
          {activeTab === "items" && (
            <Card className="overflow-hidden p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                      <th className="w-16 text-center px-4 py-2.5">S.No</th>
                      <th className="px-4 py-2.5">Item Description</th>
                      <th className="text-right px-4 py-2.5">Qty</th>
                      <th className="text-right px-4 py-2.5">Rate</th>
                      <th className="text-right px-4 py-2.5">Tax %</th>
                      <th className="text-right px-4 py-2.5">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {invoice.items.map((item, idx) => (
                      <tr key={item.id}>
                        <td className="w-16 text-center text-xs text-slate-500 dark:text-slate-400 px-4 py-2.5">{idx + 1}</td>
                        <td className="font-medium text-slate-800 dark:text-slate-100 px-4 py-2.5">{item.name}</td>
                        <td className="text-right px-4 py-2.5">{item.qty}</td>
                        <td className="text-right px-4 py-2.5">{formatAmount(item.rate)}</td>
                        <td className="text-right px-4 py-2.5">{item.taxPercent}%</td>
                        <td className="text-right font-semibold text-slate-800 dark:text-slate-100 px-4 py-2.5">
                          {formatAmount(item.amount)}
                        </td>
                      </tr>
                    ))}
                    {invoice.items.length === 0 && (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-sm text-slate-500 dark:text-slate-400">
                          No items listed on this document.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Tab content - History */}
          {activeTab === "history" && (
            <Card className="p-6">
              <h3 className="text-sm font-semibold mb-4 text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <History className="size-4 text-(--frappe-primary)" />
                <span>Workflow Audit History</span>
              </h3>
              <ApprovalLogList logs={invoice.approvalLogs} />
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
