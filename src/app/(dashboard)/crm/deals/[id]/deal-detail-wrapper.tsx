"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { deleteDealAction } from "@/modules/crm/actions";
import { generateInvoiceFromDealAction } from "@/modules/accounting/actions";
import { NotesPanel } from "@/modules/crm/components/records/notes-panel";
import { AttachmentsPanel } from "@/modules/crm/components/records/attachments-panel";
import { ActivitiesPanel } from "@/modules/crm/components/records/activities-panel";
import { TimelinePanel } from "@/modules/crm/components/records/timeline-panel";
import { Edit2, Trash2, Truck, Info, Receipt } from "lucide-react";

interface DealDetailWrapperProps {
  deal: any;
  notes: any[];
  attachments: any[];
  activities: any[];
  timeline: any[];
  invoice?: any;
}

const cardClass =
  "p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4";
const fieldLabelClass =
  "text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block";
const fieldValueClass = "text-slate-800 dark:text-slate-100 font-medium";

const INVOICE_STATUS_STYLE: Record<string, string> = {
  PAID: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  CANCELLED: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
};

export function DealDetailWrapper({
  deal,
  notes,
  attachments,
  activities,
  timeline,
  invoice,
}: DealDetailWrapperProps) {
  const router = useRouter();
  const [isGeneratingInvoice, setIsGeneratingInvoice] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "OVERVIEW" | "NOTES" | "ACTIVITIES" | "ATTACHMENTS" | "TIMELINE"
  >("OVERVIEW");

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this deal?")) return;

    const res = await deleteDealAction(deal.id);
    if (res.ok) {
      toast.success("Deal deleted successfully");
      router.push("/crm/deals");
    } else {
      toast.error(res.error);
    }
  };

  const formattedCloseDate = deal.expectedCloseDate
    ? new Date(deal.expectedCloseDate).toLocaleDateString("en-IN")
    : "Not Specified";

  const formattedFollowUp = deal.nextFollowUpDate
    ? new Date(deal.nextFollowUpDate).toLocaleDateString("en-IN")
    : "Not Scheduled";

  const tabs: { key: typeof activeTab; label: string }[] = [
    { key: "OVERVIEW", label: "Overview" },
    { key: "NOTES", label: `Notes (${notes.length})` },
    { key: "ACTIVITIES", label: `Activities (${activities.length})` },
    { key: "ATTACHMENTS", label: `Files (${attachments.length})` },
    { key: "TIMELINE", label: "Audit" },
  ];

  return (
    <div className="space-y-4">
      {/* ─── SPLIT VIEW LAYOUT ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column: Deal overview fields */}
        <div className="lg:col-span-2 space-y-4">
          {/* Main Deal Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs text-center">
            <div className="space-y-1">
              <span className={fieldLabelClass}>Deal Value</span>
              <span className="text-slate-800 dark:text-slate-100 font-bold text-lg">
                ₹{deal.amount.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="space-y-1">
              <span className={fieldLabelClass}>Win Probability</span>
              <span className="text-(--frappe-primary-strong) font-bold text-lg">
                {deal.probability}%
              </span>
            </div>
            <div className="space-y-1">
              <span className={fieldLabelClass}>Close Target</span>
              <span className="text-slate-800 dark:text-slate-100 font-bold text-sm leading-8">
                {formattedCloseDate}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <Link
              href={`/crm/deals/${deal.id}/edit`}
              className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-4 py-2 rounded-lg text-xs font-semibold transition-colors"
            >
              <Edit2 className="size-3.5" />
              <span>Edit</span>
            </Link>
            <button
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 text-slate-600 dark:text-slate-300 px-4 py-2 rounded-lg text-xs font-semibold transition-colors"
            >
              <Trash2 className="size-3.5" />
              <span>Delete</span>
            </button>
          </div>

          {/* Deal Details */}
          <div className={cardClass}>
            <div className="flex items-center gap-3 border-b border-slate-200/90 dark:border-slate-800 pb-3">
              <Info className="size-4.5 text-(--frappe-primary)" />
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Deal Details</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6 text-sm">
              <div className="space-y-1">
                <span className={fieldLabelClass}>Customer Company</span>
                <span className={fieldValueClass}>
                  {deal.account ? (
                    <Link
                      href={`/crm/customers/${deal.account.id}`}
                      className="hover:underline text-(--frappe-primary) font-bold"
                    >
                      {deal.account.name}
                    </Link>
                  ) : (
                    "Not Specified"
                  )}
                </span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Primary Contact</span>
                <span className={fieldValueClass}>
                  {deal.contact ? (
                    <Link
                      href={`/crm/contacts/${deal.contact.id}`}
                      className="hover:underline text-slate-600 dark:text-slate-300"
                    >
                      {deal.contact.firstName
                        ? `${deal.contact.firstName} `
                        : ""}
                      {deal.contact.lastName}
                    </Link>
                  ) : (
                    "Not Specified"
                  )}
                </span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Next Follow-Up Date</span>
                <span className={fieldValueClass}>{formattedFollowUp}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Deal Owner</span>
                <span className={fieldValueClass}>{deal.owner.name}</span>
              </div>
            </div>
          </div>

          {/* Logistics Categorization */}
          <div className={cardClass}>
            <div className="flex items-center gap-3 border-b border-slate-200/90 dark:border-slate-800 pb-3">
              <Truck className="size-4.5 text-(--frappe-primary)" />
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Logistics &amp; Service Profile</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-y-4 gap-x-6 text-sm">
              <div className="space-y-1">
                <span className={fieldLabelClass}>Service Category</span>
                <span className={fieldValueClass}>{deal.serviceType || "Freight Forwarding"}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Logistics Type</span>
                <span className={fieldValueClass}>{deal.logisticsCategory || "Import"}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Competitor</span>
                <span className={fieldValueClass}>{deal.competitor || "None Tracked"}</span>
              </div>
            </div>
          </div>

          {/* Description & Lost reason / Invoice details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={cardClass}>
              <span className={`${fieldLabelClass} border-b border-slate-200/90 dark:border-slate-800 pb-1.5`}>
                Description
              </span>
              <p className="text-sm text-slate-500 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
                {deal.description || "No deal description details provided."}
              </p>
            </div>
            {deal.stage === "LOST" && (
              <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-rose-300 dark:border-rose-900 shadow-xs space-y-2">
                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider block border-b border-rose-200 dark:border-rose-900 pb-1.5">
                  Reason for Loss
                </span>
                <p className="text-sm text-rose-600 dark:text-rose-400 whitespace-pre-wrap leading-relaxed">
                  {deal.lostReason || "No loss details provided."}
                </p>
              </div>
            )}
            {deal.stage === "WON" && (
              <div className={cardClass}>
                <div className="flex items-center gap-3 border-b border-slate-200/90 dark:border-slate-800 pb-3">
                  <Receipt className="size-4.5 text-(--frappe-primary)" />
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Billing &amp; Invoice</h3>
                </div>
                {invoice ? (
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 dark:text-slate-400">Invoice Number:</span>
                      <Link
                        href={`/accounting/sales-invoices/${invoice.id}`}
                        className="text-(--frappe-primary) hover:underline font-mono font-bold"
                      >
                        {invoice.invoiceNumber}
                      </Link>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 dark:text-slate-400">Amount:</span>
                      <span className="text-slate-800 dark:text-slate-100 font-bold font-mono">
                        ₹{Number(invoice.grandTotal).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500 dark:text-slate-400">Status:</span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider ${
                          INVOICE_STATUS_STYLE[invoice.status] ??
                          "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
                        }`}
                      >
                        {invoice.status}
                      </span>
                    </div>
                    <div className="pt-2">
                      <Link
                        href={`/accounting/sales-invoices/${invoice.id}`}
                        className="inline-block text-center bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white px-4 py-2 rounded-xl text-xs uppercase tracking-wide transition-colors w-full"
                      >
                        View Invoice Detail
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 text-xs">
                    <p className="text-slate-500 dark:text-slate-400">
                      This deal is won. Prepare an immutable invoice request for
                      Accounting to validate, approve, and number.
                    </p>
                    <button
                      disabled={isGeneratingInvoice}
                      onClick={async () => {
                        try {
                          setIsGeneratingInvoice(true);
                          const res = await generateInvoiceFromDealAction(
                            deal.id,
                          );
                          if (res.ok) {
                            toast.success(
                              "Accounting invoice request prepared.",
                            );
                            router.refresh();
                          } else {
                            toast.error(res.error);
                          }
                        } catch (err: any) {
                          toast.error(
                            err.message || "Failed to prepare invoice request",
                          );
                        } finally {
                          setIsGeneratingInvoice(false);
                        }
                      }}
                      className="bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white px-4 py-2.5 rounded-xl text-xs uppercase tracking-wide transition-colors w-full disabled:opacity-50"
                    >
                      {isGeneratingInvoice
                        ? "Preparing Request..."
                        : "Prepare Invoice Request"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Related Lists & Timeline activities */}
        <div className="space-y-4">
          <div className={cardClass}>
            <div className="flex border-b border-slate-200/90 dark:border-slate-800 pb-1 gap-4 overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`pb-2 text-xs font-bold uppercase tracking-wider border-b-2 transition-colors shrink-0 ${
                    activeTab === tab.key
                      ? "border-(--frappe-primary) text-slate-800 dark:text-slate-100"
                      : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="space-y-4">
              {activeTab === "OVERVIEW" && (
                <div className="space-y-4 text-xs">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg space-y-2 border border-slate-200/80 dark:border-slate-800">
                    <span className="font-bold text-slate-800 dark:text-slate-100 block uppercase tracking-wider">
                      Opportunity Stats
                    </span>
                    <div className="space-y-1 text-slate-500 dark:text-slate-400">
                      <div>
                        <strong className="text-slate-800 dark:text-slate-100">Service Type: </strong>
                        {deal.serviceType || "Freight Forwarding"}
                      </div>
                      <div>
                        <strong className="text-slate-800 dark:text-slate-100">Category: </strong>
                        {deal.logisticsCategory || "Import"}
                      </div>
                      <div>
                        <strong className="text-slate-800 dark:text-slate-100">Close Date: </strong>
                        {formattedCloseDate}
                      </div>
                      <div>
                        <strong className="text-slate-800 dark:text-slate-100">Probability: </strong>
                        {deal.probability}%
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "NOTES" && (
                <NotesPanel
                  relatedToType="DEAL"
                  relatedToId={deal.id}
                  initialNotes={notes}
                />
              )}

              {activeTab === "ACTIVITIES" && (
                <ActivitiesPanel
                  relatedToType="DEAL"
                  relatedToId={deal.id}
                  initialActivities={activities}
                />
              )}

              {activeTab === "ATTACHMENTS" && (
                <AttachmentsPanel
                  relatedToType="DEAL"
                  relatedToId={deal.id}
                  initialAttachments={attachments}
                />
              )}

              {activeTab === "TIMELINE" && <TimelinePanel events={timeline} />}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
