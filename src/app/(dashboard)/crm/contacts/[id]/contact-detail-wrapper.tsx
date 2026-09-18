"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { deleteContactAction } from "@/modules/crm/actions";
import { NotesPanel } from "@/modules/crm/components/records/notes-panel";
import { AttachmentsPanel } from "@/modules/crm/components/records/attachments-panel";
import { ActivitiesPanel } from "@/modules/crm/components/records/activities-panel";
import { TimelinePanel } from "@/modules/crm/components/records/timeline-panel";
import {Edit2,Trash2,Info,Building} from "lucide-react";

interface ContactDetailWrapperProps {
  contact: any;
  notes: any[];
  attachments: any[];
  activities: any[];
  timeline: any[];
}

const cardClass =
  "p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4";
const fieldLabelClass =
  "text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block";
const fieldValueClass = "text-slate-800 dark:text-slate-100 font-medium";

export function ContactDetailWrapper({
  contact,
  notes,
  attachments,
  activities,
  timeline,
}: ContactDetailWrapperProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"OVERVIEW" | "NOTES" | "ACTIVITIES" | "ATTACHMENTS" | "TIMELINE">("OVERVIEW");

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this contact?")) return;

    const res = await deleteContactAction(contact.id);
    if (res.ok) {
      toast.success("Contact deleted successfully");
      router.push("/crm/contacts");
    } else {
      toast.error(res.error);
    }
  };

  const contactName = `${contact.firstName || ""} ${contact.lastName}`.trim();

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

        {/* Left Column: Business Card & Structured Fields */}
        <div className="lg:col-span-2 space-y-4">

          {/* Contact Details Card */}
          <div className={cardClass}>
            <div className="flex items-center justify-end gap-2">
              <Link
                href={`/crm/contacts/${contact.id}/edit`}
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
            <div className="flex items-center gap-3 border-b border-slate-200/90 dark:border-slate-800 pb-3">
              <Info className="size-4.5 text-(--frappe-primary)" />
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Contact Profile Details</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6 text-sm">
              <div className="space-y-1">
                <span className={fieldLabelClass}>Full Name</span>
                <span className={fieldValueClass}>{contactName}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Linked Company</span>
                <span className={fieldValueClass}>
                  {contact.account ? (
                    <Link href={`/crm/customers/${contact.account.id}`} className="hover:underline text-(--frappe-primary) font-bold">
                      {contact.account.name}
                    </Link>
                  ) : (
                    "Not Specified"
                  )}
                </span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Email</span>
                <span className={fieldValueClass}>{contact.email || "Not Specified"}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Designation</span>
                <span className={fieldValueClass}>{contact.designation || "Not Specified"}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Department</span>
                <span className={fieldValueClass}>{contact.department || "Not Specified"}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Direct Line</span>
                <span className={fieldValueClass}>{contact.phone || "Not Specified"}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Mobile Number</span>
                <span className={fieldValueClass}>{contact.mobile || "Not Specified"}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Contact Owner</span>
                <span className={fieldValueClass}>{contact.owner.name}</span>
              </div>
              <div className="md:col-span-2 space-y-1">
                <span className={fieldLabelClass}>Office Address</span>
                <span className={fieldValueClass}>{contact.address || "Not Specified"}</span>
              </div>
            </div>
          </div>

          {/* Customer Account Details Card (Combined View) */}
          {contact.account && (
            <div className={cardClass}>
              <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <Building className="size-4.5 text-(--frappe-primary)" />
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Customer Account Details</h3>
                </div>
                <Link
                  href={`/crm/customers/${contact.account.id}`}
                  className="text-xs text-(--frappe-primary) hover:underline font-bold"
                >
                  View Full Profile
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6 text-sm">
                <div className="space-y-1">
                  <span className={fieldLabelClass}>Company Name</span>
                  <span className={fieldValueClass}>{contact.account.name}</span>
                </div>
                {contact.account.customerSubType && (
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Customer Sub-Type</span>
                    <span className={fieldValueClass}>{contact.account.customerSubType}</span>
                  </div>
                )}
                <div className="space-y-1">
                  <span className={fieldLabelClass}>Account Email</span>
                  <span className={fieldValueClass}>{contact.account.email || "Not Specified"}</span>
                </div>
                <div className="space-y-1">
                  <span className={fieldLabelClass}>Account Phone</span>
                  <span className={fieldValueClass}>{contact.account.phone || "Not Specified"}</span>
                </div>
                {contact.account.website && (
                  <div className="space-y-1 md:col-span-2">
                    <span className={fieldLabelClass}>Website</span>
                    <a href={contact.account.website} target="_blank" rel="noopener noreferrer" className="text-(--frappe-primary) hover:underline font-medium">
                      {contact.account.website}
                    </a>
                  </div>
                )}
                {contact.account.billingAddress && (
                  <div className="space-y-1 md:col-span-2">
                    <span className={fieldLabelClass}>Billing Address</span>
                    <span className="text-slate-500 dark:text-slate-400 font-medium whitespace-pre-line">{contact.account.billingAddress}</span>
                  </div>
                )}
                {contact.account.shippingAddress && (
                  <div className="space-y-1 md:col-span-2">
                    <span className={fieldLabelClass}>Shipping Address</span>
                    <span className="text-slate-500 dark:text-slate-400 font-medium whitespace-pre-line">{contact.account.shippingAddress}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Description Section */}
          {contact.description && (
            <div className={cardClass}>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 border-b border-slate-200/90 dark:border-slate-800 pb-3">Internal Profile Notes</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
                {contact.description}
              </p>
            </div>
          )}

        </div>

        {/* Right Column: Related Lists & Timeline Activities */}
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
                    <span className="font-bold text-slate-800 dark:text-slate-100 block uppercase tracking-wider">Contact Status</span>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                      This contact represents the {contact.isDecisionMaker ? "primary decision-making" : "liaison"} authority for {contact.account?.name || "their company"}.
                    </p>
                  </div>
                </div>
              )}

              {activeTab === "NOTES" && (
                <NotesPanel relatedToType="CONTACT" relatedToId={contact.id} initialNotes={notes} />
              )}

              {activeTab === "ACTIVITIES" && (
                <ActivitiesPanel relatedToType="CONTACT" relatedToId={contact.id} initialActivities={activities} />
              )}

              {activeTab === "ATTACHMENTS" && (
                <AttachmentsPanel relatedToType="CONTACT" relatedToId={contact.id} initialAttachments={attachments} />
              )}

              {activeTab === "TIMELINE" && (
                <TimelinePanel events={timeline} />
              )}
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}
