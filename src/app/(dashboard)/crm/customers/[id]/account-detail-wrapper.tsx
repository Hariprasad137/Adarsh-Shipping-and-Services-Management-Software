"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { deleteAccountAction } from "@/modules/crm/actions";
import { NotesPanel } from "@/modules/crm/components/records/notes-panel";
import { TimelinePanel } from "@/modules/crm/components/records/timeline-panel";
import {
  Edit2,
  Users,
  FileText,
  Plus,
  Search,
  ChevronDown,
  X,
  Building,
  MapPin,
  FileText as StatementIcon,
  DollarSign,
  TrendingUp,
  User as UserIcon,
  MoreHorizontal,
  ArrowRight,
} from "lucide-react";

type CustomerContact = {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  phone?: string | null;
};

type CustomerInvoice = {
  id: string;
  invoiceNumber?: string | null;
  type?: string | null;
  status?: string | null;
  total?: number | null;
  date?: string | Date | null;
};

type CustomerAccountListItem = {
  id: string;
  name?: string | null;
  email?: string | null;
  invoices?: CustomerInvoice[] | null;
};

type CustomerAccountDetail = CustomerAccountListItem & {
  billingAddress?: string | null;
  companyName?: string | null;
  contacts?: CustomerContact[] | null;
  creditLimit?: number | null;
  currency?: string | null;
  customerSubType?: string | null;
  firstName?: string | null;
  gstTreatment?: string | null;
  industry?: string | null;
  language?: string | null;
  lastName?: string | null;
  pan?: string | null;
  paymentTerms?: string | null;
  phone?: string | null;
  placeOfSupply?: string | null;
  salutation?: string | null;
  shippingAddress?: string | null;
  status?: string | null;
};

interface AccountDetailWrapperProps {
  account: CustomerAccountDetail;
  notes: unknown[];
  attachments: unknown[];
  activities: unknown[];
  timeline: unknown[];
  invoices: CustomerInvoice[];
  accounts: CustomerAccountListItem[];
  search: string;
}

const cardClass =
  "bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xs p-5 space-y-4";
const sectionHeadingClass =
  "text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2";
const fieldLabelInline = "text-slate-500 dark:text-slate-400 block mb-0.5";
const STATUS_STYLE: Record<string, string> = {
  PAID: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
};

function invoiceStatusClass(status?: string | null) {
  return STATUS_STYLE[status ?? ""] ?? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400";
}

export function AccountDetailWrapper({
  account,
  notes,
  timeline,
  invoices,
  accounts,
  search: initialSearch,
}: AccountDetailWrapperProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeTabQuery = searchParams.get("tab");
  const isContactsTabOnly = activeTabQuery === "contacts";

  const [activeTab, setActiveTab] = useState<
    "OVERVIEW" | "NOTES" | "TRANSACTIONS" | "STATEMENT" | "TIMELINE"
  >("OVERVIEW");
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [openDropdown, setOpenDropdown] = useState<"newTxn" | "moreActions" | null>(null);
  const newTxnRef = useRef<HTMLDivElement | null>(null);
  const moreActionsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        !newTxnRef.current?.contains(target) &&
        !moreActionsRef.current?.contains(target)
      ) {
        setOpenDropdown(null);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const handleDelete = async () => {
    if (
      !confirm(
        "Are you sure you want to delete this customer? This will delete all linked contacts too!",
      )
    )
      return;

    const res = await deleteAccountAction(account.id);
    if (res.ok) {
      toast.success("Customer deleted successfully");
      router.push("/crm/customers");
    } else {
      toast.error(res.error);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(
      `/crm/customers/${account.id}?search=${encodeURIComponent(searchQuery)}`,
    );
  };

  const handleSearchClear = () => {
    setSearchQuery("");
    router.push(`/crm/customers/${account.id}`);
  };

  // Integration Calculations
  const totalInvoiced = invoices.reduce(
    (sum, inv) => sum + (inv.total ?? 0),
    0,
  );
  const unpaidInvoices = invoices.filter(
    (inv) => inv.status !== "PAID" && inv.status !== "CANCELLED",
  );
  const overdueTotal = unpaidInvoices.reduce(
    (sum, inv) => sum + (inv.total ?? 0),
    0,
  );

  // Helper to format currency
  const fmtCurrency = (val: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(val);
  };

  // Helper to compute balance for a list item
  const getListItemBalance = (acc: CustomerAccountListItem) => {
    const listUnpaid =
      acc.invoices?.filter(
        (inv) => inv.status !== "PAID" && inv.status !== "CANCELLED",
      ) || [];
    return listUnpaid.reduce((sum, inv) => sum + (inv.total ?? 0), 0);
  };

  const tabs: { key: typeof activeTab; label: string }[] = [
    { key: "OVERVIEW", label: "Overview" },
    { key: "NOTES", label: `Comments (${notes.length})` },
    { key: "TRANSACTIONS", label: `Transactions (${invoices.length})` },
    { key: "STATEMENT", label: "Statement" },
    { key: "TIMELINE", label: "History Log" },
  ];

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-56px)] h-[calc(100vh-56px)] bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 overflow-hidden w-full">
      {/* ─── LEFT SIDEBAR: CUSTOMER LIST ────────────────────────────────── */}
      <div className="w-full lg:w-85 border-r border-slate-200/90 dark:border-slate-800 flex flex-col shrink-0 h-full overflow-hidden">
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-200/90 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100 tracking-wide">
              All Customers
            </span>
            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 text-[10px] text-slate-500 dark:text-slate-400 font-bold">
              {accounts.length}
            </span>
          </div>
          <Link
            href="/crm/customers/new"
            className="flex items-center justify-center bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white p-2 rounded-xl shadow-sm transition-colors"
            title="Create New Customer"
          >
            <Plus className="size-4" />
          </Link>
        </div>

        {/* Sidebar Search Bar */}
        <form
          onSubmit={handleSearchSubmit}
          className="p-3 border-b border-slate-200/90 dark:border-slate-800 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search customers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-6 py-1.5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-xs placeholder-slate-400 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={handleSearchClear}
                className="absolute right-2 top-2 text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-xs font-semibold transition-colors"
          >
            Go
          </button>
        </form>

        {/* Scrollable Customer List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {accounts.length === 0 ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs italic">
              No customers found.
            </div>
          ) : (
            accounts.map((acc) => {
              const isActive = acc.id === account.id;
              const balance = getListItemBalance(acc);
              return (
                <Link
                  key={acc.id}
                  href={`/crm/customers/${acc.id}${searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : ""}${isContactsTabOnly ? "?tab=contacts" : ""}`}
                  className={`block p-4 transition-colors ${
                    isActive
                      ? "bg-(--frappe-primary-soft) border-l-4 border-l-(--frappe-primary)"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/40 border-l-4 border-l-transparent"
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="space-y-1">
                      <span
                        className={`text-xs font-bold block ${isActive ? "text-(--frappe-primary-strong)" : "text-slate-800 dark:text-slate-100"}`}
                      >
                        {acc.name}
                      </span>
                      {acc.email && (
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate max-w-45">
                          {acc.email}
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <span
                        className={`text-xs font-bold block ${balance > 0 ? "text-(--frappe-primary-strong)" : "text-slate-500 dark:text-slate-400"}`}
                      >
                        {balance > 0 ? fmtCurrency(balance) : "₹0.00"}
                      </span>
                      <span className="text-[8px] uppercase tracking-wider text-slate-400 block mt-0.5">
                        Balance
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>

      {/* ─── RIGHT PANEL: SELECTED CUSTOMER DETAIL ──────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden h-full">
        {/* Detail Panel Header */}
        <div className="p-6 border-b border-slate-200/90 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) text-[9px] font-bold text-(--frappe-primary-strong) uppercase tracking-wider">
                {account.customerSubType || "Business"}
              </span>
            </div>
            <h1 className="text-lg font-semibold text-slate-800 dark:text-slate-100 truncate max-w-xl">
              {account.name}
            </h1>
          </div>

          {/* Action Button Toolbar */}
          <div className="flex items-center gap-3 relative">
            <Link
              href={`/crm/customers/${account.id}/edit`}
              className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-4 py-2 rounded-xl text-xs font-bold transition-colors"
            >
              <Edit2 className="size-3.5" />
              <span>Edit</span>
            </Link>

            {/* New Transaction Dropdown Trigger */}
            <div className="relative" ref={newTxnRef}>
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((current) => (current === "newTxn" ? null : "newTxn"))
                }
                className="inline-flex items-center gap-1.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-colors"
              >
                <span>New Transaction</span>
                <ChevronDown className="size-3.5" />
              </button>
              {openDropdown === "newTxn" && (
                <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl py-1.5 z-20 shadow-lg">
                  <Link
                    href={`/crm/quotes/new?customerId=${account.id}`}
                    className="block px-4 py-2 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200"
                    onClick={() => setOpenDropdown(null)}
                  >
                    Create Quotation
                  </Link>
                  <Link
                    href={`/accounting/sales-invoices/new?customerId=${account.id}`}
                    className="block px-4 py-2 text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200"
                    onClick={() => setOpenDropdown(null)}
                  >
                    Create Sales Invoice
                  </Link>
                </div>
              )}
            </div>

            {/* More Action Dropdown */}
            <div className="relative" ref={moreActionsRef}>
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((current) => (current === "moreActions" ? null : "moreActions"))
                }
                className="inline-flex items-center justify-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 p-2 rounded-xl transition-colors"
                title="More Actions"
              >
                <MoreHorizontal className="size-4" />
              </button>
              {openDropdown === "moreActions" && (
                <div className="absolute right-0 mt-2 w-40 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-xl py-1.5 z-20 shadow-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenDropdown(null);
                      handleDelete();
                    }}
                    className="w-full text-left px-4 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    Delete Customer
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={() => router.push("/crm/customers")}
              className="flex items-center justify-center text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 p-1"
              title="Close View"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Conditional Layout for Contacts Only or Normal Views */}
        {isContactsTabOnly ? (
          /* ─── CONTACTS ONLY VIEW ────────────────────────────────────────── */
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {/* Split View simplified mode banner */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/90 dark:border-slate-800 rounded-xl p-4">
              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider block">
                  Simplified View
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Displaying only contact details linked to this customer
                  profile.
                </span>
              </div>
              <button
                onClick={() => {
                  router.push(`/crm/customers/${account.id}`);
                }}
                className="bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider shadow-sm transition-colors"
              >
                View Full Profile
              </button>
            </div>

            {/* Primary Contact Details */}
            <div className={cardClass}>
              <h3 className={sectionHeadingClass}>
                <UserIcon className="size-4.5 text-(--frappe-primary)" />
                <span>Primary Contact Info</span>
              </h3>
              {account.firstName || account.lastName ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className={fieldLabelInline}>Contact Name</span>
                    <span className="text-slate-800 dark:text-slate-100 font-semibold text-sm">
                      {account.salutation ? `${account.salutation} ` : ""}
                      {account.firstName || ""} {account.lastName || ""}
                    </span>
                  </div>
                  {account.companyName && (
                    <div>
                      <span className={fieldLabelInline}>Company Legal Name</span>
                      <span className="text-slate-800 dark:text-slate-100 font-semibold text-sm">
                        {account.companyName}
                      </span>
                    </div>
                  )}
                  {account.email && (
                    <div>
                      <span className={fieldLabelInline}>Email Address</span>
                      <a
                        href={`mailto:${account.email}`}
                        className="text-(--frappe-primary) hover:underline font-semibold text-sm"
                      >
                        {account.email}
                      </a>
                    </div>
                  )}
                  {account.phone && (
                    <div>
                      <span className={fieldLabelInline}>Phone Details</span>
                      <span className="text-slate-800 dark:text-slate-100 font-semibold text-sm">
                        {account.phone}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-slate-500 dark:text-slate-400 text-xs italic py-2 flex items-center justify-between">
                  <span>There is no primary contact information.</span>
                  <Link
                    href={`/crm/customers/${account.id}/edit`}
                    className="text-(--frappe-primary) font-bold hover:underline"
                  >
                    Add Contact Info
                  </Link>
                </div>
              )}
            </div>

            {/* Linked Contact Persons List */}
            <div className={cardClass}>
              <h3 className={sectionHeadingClass}>
                <Users className="size-4.5 text-(--frappe-primary)" />
                <span>
                  Linked Contact Persons ({account.contacts?.length || 0})
                </span>
              </h3>

              {!account.contacts || account.contacts.length === 0 ? (
                <div className="text-slate-500 dark:text-slate-400 text-xs italic py-4 text-center">
                  No linked contact persons found for this customer.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                        <th className="px-4 py-2">Name</th>
                        <th className="px-4 py-2">Email</th>
                        <th className="px-4 py-2">Phone</th>
                        <th className="px-4 py-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {account.contacts.map((c) => (
                        <tr
                          key={c.id}
                          className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          onClick={() => router.push(`/crm/contacts/${c.id}`)}
                        >
                          <td className="px-4 py-2 font-bold text-slate-800 dark:text-slate-100">
                            {c.firstName ? `${c.firstName} ` : ""}
                            {c.lastName}
                          </td>
                          <td className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
                            {c.email || <span className="italic">None</span>}
                          </td>
                          <td className="px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
                            {c.phone || <span className="italic">None</span>}
                          </td>
                          <td
                            className="px-4 py-2 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Link
                              href={`/crm/contacts/${c.id}`}
                              className="inline-flex items-center gap-1 text-xs text-(--frappe-primary) font-bold hover:underline"
                            >
                              <span>View</span>
                              <ArrowRight className="size-3" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* ─── NORMAL FULL PROFILE VIEW ──────────────────────────────────── */
          <>
            {/* Sub-Header Tabs */}
            <div className="flex border-b border-slate-200/90 dark:border-slate-800 px-6 shrink-0">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`pb-3 pt-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors ${
                    activeTab === tab.key
                      ? "border-(--frappe-primary) text-slate-800 dark:text-slate-100"
                      : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Scrollable Tab Panel Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* OVERVIEW TAB */}
              {activeTab === "OVERVIEW" && (
                <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
                  {/* LEFT & MIDDLE COLUMNS: CARGO AND ADDRESS DETAILS */}
                  <div className="xl:col-span-2 space-y-4">
                    {/* Primary Contact Details */}
                    <div className={cardClass}>
                      <h3 className={sectionHeadingClass}>
                        <UserIcon className="size-4.5 text-(--frappe-primary)" />
                        <span>Primary Contact Info</span>
                      </h3>
                      {account.firstName || account.lastName ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                          <div>
                            <span className={fieldLabelInline}>Contact Name</span>
                            <span className="text-slate-800 dark:text-slate-100 font-semibold text-sm">
                              {account.salutation
                                ? `${account.salutation} `
                                : ""}
                              {account.firstName || ""} {account.lastName || ""}
                            </span>
                          </div>
                          {account.companyName && (
                            <div>
                              <span className={fieldLabelInline}>Company Legal Name</span>
                              <span className="text-slate-800 dark:text-slate-100 font-semibold text-sm">
                                {account.companyName}
                              </span>
                            </div>
                          )}
                          {account.email && (
                            <div>
                              <span className={fieldLabelInline}>Email Address</span>
                              <a
                                href={`mailto:${account.email}`}
                                className="text-(--frappe-primary) hover:underline font-semibold text-sm"
                              >
                                {account.email}
                              </a>
                            </div>
                          )}
                          {account.phone && (
                            <div>
                              <span className={fieldLabelInline}>Phone Details</span>
                              <span className="text-slate-800 dark:text-slate-100 font-semibold text-sm">
                                {account.phone}
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="text-slate-500 dark:text-slate-400 text-xs italic py-2 flex items-center justify-between">
                          <span>There is no primary contact information.</span>
                          <Link
                            href={`/crm/customers/${account.id}/edit`}
                            className="text-(--frappe-primary) font-bold hover:underline"
                          >
                            Add Contact Info
                          </Link>
                        </div>
                      )}
                    </div>

                    {/* Billing and Shipping Address Card */}
                    <div className={cardClass}>
                      <h3 className={sectionHeadingClass}>
                        <MapPin className="size-4.5 text-(--frappe-primary)" />
                        <span>Address Details</span>
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs leading-relaxed">
                        <div className="space-y-1.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
                          <span className="text-[10px] font-bold text-(--frappe-primary-strong) uppercase tracking-wider block border-b border-slate-200/90 dark:border-slate-800 pb-1.5 mb-2">
                            Billing Address
                          </span>
                          {account.billingAddress ? (
                            <p className="whitespace-pre-line text-slate-500 dark:text-slate-400 font-medium">
                              {account.billingAddress}
                            </p>
                          ) : (
                            <span className="text-slate-500 dark:text-slate-400 italic block">
                              No billing address saved.
                            </span>
                          )}
                        </div>
                        <div className="space-y-1.5 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800">
                          <span className="text-[10px] font-bold text-(--frappe-primary-strong) uppercase tracking-wider block border-b border-slate-200/90 dark:border-slate-800 pb-1.5 mb-2">
                            Shipping Address
                          </span>
                          {account.shippingAddress ? (
                            <p className="whitespace-pre-line text-slate-500 dark:text-slate-400 font-medium">
                              {account.shippingAddress}
                            </p>
                          ) : (
                            <span className="text-slate-500 dark:text-slate-400 italic block">
                              No shipping address saved.
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Other Profile Specifics */}
                    <div className={cardClass}>
                      <h3 className={sectionHeadingClass}>
                        <Building className="size-4.5 text-(--frappe-primary)" />
                        <span>Profile Specifications</span>
                      </h3>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                        <div>
                          <span className={fieldLabelInline}>GST Treatment</span>
                          <span className="text-slate-800 dark:text-slate-100 font-semibold">
                            {account.gstTreatment || "Not Specified"}
                          </span>
                        </div>
                        <div>
                          <span className={fieldLabelInline}>Place of Supply</span>
                          <span className="text-slate-800 dark:text-slate-100 font-semibold">
                            {account.placeOfSupply || "Not Specified"}
                          </span>
                        </div>
                        <div>
                          <span className={fieldLabelInline}>PAN Number</span>
                          <span className="text-slate-800 dark:text-slate-100 font-semibold">
                            {account.pan || "Not Specified"}
                          </span>
                        </div>
                        <div>
                          <span className={fieldLabelInline}>Currency Preference</span>
                          <span className="text-slate-800 dark:text-slate-100 font-semibold">
                            {account.currency || "INR - Indian Rupee"}
                          </span>
                        </div>
                        <div>
                          <span className={fieldLabelInline}>Industry Segment</span>
                          <span className="text-slate-800 dark:text-slate-100 font-semibold">
                            {account.industry || "Not Specified"}
                          </span>
                        </div>
                        <div>
                          <span className={fieldLabelInline}>Language</span>
                          <span className="text-slate-800 dark:text-slate-100 font-semibold">
                            {account.language || "English"}
                          </span>
                        </div>
                        <div>
                          <span className={fieldLabelInline}>Status</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold uppercase">
                            {account.status || "ACTIVE"}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT COLUMN: FINANCIAL AND BALANCES SCREEN */}
                  <div className="space-y-4">
                    {/* Financial Position Details */}
                    <div className={cardClass}>
                      <h3 className={sectionHeadingClass}>
                        <DollarSign className="size-4.5 text-(--frappe-primary)" />
                        <span>Financial Status</span>
                      </h3>

                      <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        <div className="pb-3 flex justify-between items-center text-xs">
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            Outstanding Balance
                          </span>
                          <span className="text-slate-800 dark:text-slate-100 font-bold text-sm">
                            {fmtCurrency(overdueTotal)}
                          </span>
                        </div>
                        <div className="py-3 flex justify-between items-center text-xs">
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            Credit Limit
                          </span>
                          <span className="text-slate-800 dark:text-slate-100 font-bold text-sm">
                            {(account.creditLimit ?? 0) > 0
                              ? fmtCurrency(account.creditLimit ?? 0)
                              : "Unlimited"}
                          </span>
                        </div>
                        <div className="py-3 flex justify-between items-center text-xs">
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            Payment Terms
                          </span>
                          <span className="text-slate-800 dark:text-slate-100 font-bold text-sm">
                            {account.paymentTerms || "Due on Receipt"}
                          </span>
                        </div>
                        <div className="pt-3 flex justify-between items-center text-xs">
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            Total Billed
                          </span>
                          <span className="text-(--frappe-primary-strong) font-bold text-sm">
                            {fmtCurrency(totalInvoiced)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* SVG mock billing chart */}
                    <div className={cardClass}>
                      <h3 className={sectionHeadingClass}>
                        <TrendingUp className="size-4.5 text-(--frappe-primary)" />
                        <span>Income Chart (Sales history)</span>
                      </h3>
                      <div className="h-44 w-full bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-lg flex flex-col justify-end p-2 relative overflow-hidden">
                        <svg
                          className="w-full h-32 text-(--frappe-primary)"
                          viewBox="0 0 300 100"
                          fill="none"
                          preserveAspectRatio="none"
                        >
                          <path
                            d="M0,80 Q50,40 100,60 T200,20 T300,50 L300,100 L0,100 Z"
                            fill="url(#account-chart-gradient)"
                            opacity="0.15"
                          />
                          <path
                            d="M0,80 Q50,40 100,60 T200,20 T300,50"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                          />
                          <defs>
                            <linearGradient
                              id="account-chart-gradient"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop offset="0%" stopColor="currentColor" />
                              <stop
                                offset="100%"
                                stopColor="currentColor"
                                stopOpacity="0"
                              />
                            </linearGradient>
                          </defs>
                        </svg>
                        <div className="flex justify-between text-[8px] text-slate-400 font-bold uppercase tracking-wider pt-2 border-t border-slate-200/90 dark:border-slate-800">
                          <span>Dec</span>
                          <span>Feb</span>
                          <span>Apr</span>
                          <span>Jun</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* NOTES / COMMENTS TAB */}
              {activeTab === "NOTES" && (
                <NotesPanel
                  relatedToType="ACCOUNT"
                  relatedToId={account.id}
                  initialNotes={notes as any}
                />
              )}

              {/* TRANSACTIONS TAB */}
              {activeTab === "TRANSACTIONS" && (
                <div className={cardClass}>
                  <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                      <FileText className="size-4.5 text-(--frappe-primary)" />
                      <h3 className={sectionHeadingClass}>
                        Invoices &amp; Quotations ({invoices.length})
                      </h3>
                    </div>
                    <Link
                      href={`/crm/quotes/new?customerId=${account.id}`}
                      className="flex items-center gap-1.5 text-xs text-(--frappe-primary) font-bold hover:underline"
                    >
                      <Plus className="size-3.5" />
                      <span>Create Quotation</span>
                    </Link>
                  </div>
                  {invoices.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 dark:text-slate-400 text-xs italic">
                      No invoices or quotations issued for this customer.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {invoices.map((inv) => {
                        const href =
                          inv.type === "QUOTE"
                            ? `/crm/quotes/${inv.id}`
                            : inv.type === "SALES_ORDER"
                              ? `/crm/sales-orders/${inv.id}`
                              : inv.type === "PURCHASE_ORDER"
                                ? `/crm/purchase-orders/${inv.id}`
                                : `/crm/invoices/${inv.id}`;
                        return (
                          <Link
                            key={inv.id}
                            href={href}
                            className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-lg flex items-center justify-between gap-4 hover:border-(--frappe-primary-soft-border) transition-colors"
                          >
                            <div>
                              <span className="font-bold text-slate-800 dark:text-slate-100 text-sm">
                                {inv.invoiceNumber}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                                {inv.type} • Date:{" "}
                                {inv.date
                                  ? new Date(inv.date).toLocaleDateString(
                                      "en-IN",
                                    )
                                  : "-"}{" "}
                                • Amount: {fmtCurrency(inv.total ?? 0)}
                              </span>
                            </div>
                            <span className={`px-1.5 py-0.5 text-[9px] font-bold rounded uppercase tracking-wider ${invoiceStatusClass(inv.status)}`}>
                              {inv.status}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* STATEMENT TAB */}
              {activeTab === "STATEMENT" && (
                <div className={cardClass}>
                  <div className="flex items-center gap-2 border-b border-slate-200/90 dark:border-slate-800 pb-3">
                    <StatementIcon className="size-4.5 text-(--frappe-primary)" />
                    <h3 className={sectionHeadingClass}>Account Statement</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
                          <th className="px-4 py-2">Date</th>
                          <th className="px-4 py-2">Transaction Type</th>
                          <th className="px-4 py-2">Doc Number</th>
                          <th className="px-4 py-2">Total Amount</th>
                          <th className="px-4 py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {invoices.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="text-center p-8 text-slate-500 dark:text-slate-400 italic text-xs"
                            >
                              No records available to show.
                            </td>
                          </tr>
                        ) : (
                          invoices.map((inv) => (
                            <tr
                              key={inv.id}
                              className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
                              onClick={() => {
                                const href =
                                  inv.type === "QUOTE"
                                    ? `/crm/quotes/${inv.id}`
                                    : `/crm/invoices/${inv.id}`;
                                router.push(href);
                              }}
                            >
                              <td className="px-4 py-2">
                                {inv.date
                                  ? new Date(inv.date).toLocaleDateString(
                                      "en-IN",
                                    )
                                  : "-"}
                              </td>
                              <td className="px-4 py-2 text-xs font-semibold">
                                {inv.type}
                              </td>
                              <td className="px-4 py-2 font-semibold text-slate-800 dark:text-slate-100">
                                {inv.invoiceNumber}
                              </td>
                              <td className="px-4 py-2 font-bold">
                                {fmtCurrency(inv.total ?? 0)}
                              </td>
                              <td className="px-4 py-2">
                                <span className={`px-1.5 py-0.5 text-[8px] font-bold rounded uppercase tracking-wider ${invoiceStatusClass(inv.status)}`}>
                                  {inv.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TIMELINE / HISTORY LOG TAB */}
              {activeTab === "TIMELINE" && (
                <TimelinePanel events={timeline as any} />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
