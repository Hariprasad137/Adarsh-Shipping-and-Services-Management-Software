"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  deleteLeadAction,
  logWorkTimeAction,
  deleteWorkTimeAction,
  getCallAttemptsAction,
} from "@/modules/crm/actions";
import { ConvertModal } from "./convert-modal";
import { RemarksModal } from "./remarks-modal";
import { InterestedModal } from "./interested-modal";
import { FollowUpModal } from "./follow-up-modal";
import { NotesPanel } from "@/modules/crm/components/records/notes-panel";
import { AttachmentsPanel } from "@/modules/crm/components/records/attachments-panel";
import { ActivitiesPanel } from "@/modules/crm/components/records/activities-panel";
import { TimelinePanel } from "@/modules/crm/components/records/timeline-panel";
import { ServiceRateWorkflowPanel } from "@/modules/crm/components/service-enquiries/service-rate-workflow-panel";
import { useCrmRouteHeaderOverride } from "@/modules/crm/components/workspace/crm-workspace";
import {
  Edit2,
  RefreshCcw,
  Trash2,
  Info,
  Ship,
  Plane,
  Clock,
  Timer,
  History,
  TrendingUp,
  Plus,
  Mail,
  Phone,
  Tag,
} from "lucide-react";

interface LeadDetailWrapperProps {
  lead: any;
  notes: any[];
  attachments: any[];
  activities: any[];
  timeline: any[];
  workTimeLogs?: any[];
  quotes?: any[];
  calls?: any[];
  isManagerOrAdmin?: boolean;
}

const cardClass =
  "p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-4";
const fieldLabelClass =
  "text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block";
const sectionHeadingClass =
  "text-sm font-semibold text-slate-800 dark:text-slate-100";
const inputClass =
  "w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)";

// Compact key/value row — one line, label left / value right. Use instead of
// stacked label+value blocks so related fields read as one dense group.
function FieldRow({ label, value }: { label: string; value: React.ReactNode }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex items-center justify-between gap-3 text-xs p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
      <span className="text-slate-500 dark:text-slate-400 min-w-0 truncate">{label}</span>
      <span className="font-semibold text-slate-800 dark:text-slate-100 text-right min-w-0 truncate">{value}</span>
    </div>
  );
}

export function LeadDetailWrapper({
  lead,
  notes,
  attachments,
  activities,
  timeline,
  workTimeLogs = [],
  quotes = [],
  calls = [],
  isManagerOrAdmin = false,
}: LeadDetailWrapperProps) {
  const router = useRouter();
  const [showConvertModal, setShowConvertModal] = useState(false);
  const [showInterestedModal, setShowInterestedModal] = useState(false);
  const [showRemarksModal, setShowRemarksModal] = useState(false);
  const [showFollowUpModal, setShowFollowUpModal] = useState(false);
  const [followUpStatus, setFollowUpStatus] = useState<
    "NOT_PICKED" | "NOT_REACHABLE" | null
  >(null);
  const [activeTab, setActiveTab] = useState<
    | "OVERVIEW"
    | "NOTES"
    | "ACTIVITIES"
    | "ATTACHMENTS"
    | "TIMELINE"
    | "TIME_TRACKER"
    | "CALLS"
  >("OVERVIEW");

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this lead?")) return;

    const res = await deleteLeadAction(lead.id);
    if (res.ok) {
      toast.success("Lead deleted successfully");
      router.push("/crm/leads");
    } else {
      toast.error(res.error);
    }
  };

  const statusActions: {
    label: string;
    value: string;
    tone: "accent" | "danger";
    onClick: () => void;
  }[] = [
    { label: "Interested", value: "INTERESTED", tone: "accent", onClick: () => setShowInterestedModal(true) },
    { label: "Not Interested", value: "NOT_INTERESTED", tone: "danger", onClick: () => setShowRemarksModal(true) },
    {
      label: "Not Picked",
      value: "NOT_PICKED",
      tone: "accent",
      onClick: () => {
        setFollowUpStatus("NOT_PICKED");
        setShowFollowUpModal(true);
      },
    },
    {
      label: "Not Reachable",
      value: "NOT_REACHABLE",
      tone: "accent",
      onClick: () => {
        setFollowUpStatus("NOT_REACHABLE");
        setShowFollowUpModal(true);
      },
    },
  ];

  const leadName = `${lead.firstName || ""} ${lead.lastName}`.trim();

  useCrmRouteHeaderOverride({
    eyebrow: lead.status.replace(/_/g, " "),
    title: leadName || "Lead detail",
    description: lead.company
      ? `${lead.company}${lead.designation ? ` · ${lead.designation}` : ""}`
      : "Review lead activity and progress.",
  });

  const creator = lead.createdBy ?? lead.owner;
  const creatorName = creator?.name || "Unknown user";
  const creatorEmail = creator?.email || "Not Specified";
  const creatorDesignation = creator?.designation || "Not Specified";
  const creatorPhone = creator?.personalPhone || "Not Specified";
  const creatorOrganisation = creator?.org?.name || "Not Specified";
  const creatorEmployeeId =
    creator?.employeeNumber !== null && creator?.employeeNumber !== undefined
      ? String(creator.employeeNumber)
      : "Not Specified";

  const tabs: { key: typeof activeTab; label: string }[] = [
    { key: "OVERVIEW", label: "Summary" },
    { key: "NOTES", label: `Notes (${notes.length})` },
    { key: "ACTIVITIES", label: `Tasks (${activities.length})` },
    { key: "ATTACHMENTS", label: `Files (${attachments.length})` },
    { key: "TIMELINE", label: "Audit" },
    { key: "TIME_TRACKER", label: `Time Tracker (${workTimeLogs.length})` },
    { key: "CALLS", label: `Calls (${calls.length})` },
  ];

  return (
    <div className="space-y-4">
      {/* ─── SPLIT VIEW LAYOUT ──────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column: Identity, contact, and enquiry details */}
        <div className="lg:col-span-2 space-y-4">
          {/* Identity header: contact chips and primary actions (name/status/company already shown in the page header above) */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400 min-w-0">
                {lead.email ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="size-3.5" />
                    {lead.email}
                  </span>
                ) : null}
                {lead.phone ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="size-3.5" />
                    {lead.phone}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="size-3.5" />
                  {lead.source || "Cold Call"}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => setShowConvertModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) px-3.5 py-2 text-xs font-semibold uppercase tracking-wide text-white shadow-sm transition-colors"
                >
                  <RefreshCcw className="size-3.5" />
                  <span>Convert</span>
                </button>
                <Link
                  href={`/crm/leads/${lead.id}/edit`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-slate-800 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-800 dark:hover:text-slate-200"
                >
                  <Edit2 className="size-3.5" />
                  <span>Edit</span>
                </Link>
                <button
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 dark:border-rose-800 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-400 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="size-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wide mr-1">
                Call outcome:
              </span>
              {statusActions.map((s) => {
                const active = lead.status === s.value;
                const activeCls =
                  s.tone === "danger"
                    ? "bg-rose-600 border-rose-600 text-white"
                    : "bg-(--frappe-primary) border-(--frappe-primary) text-white";
                const idleCls =
                  s.tone === "danger"
                    ? "border-rose-300 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:border-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                    : "border-slate-200/90 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-(--frappe-primary-soft-border) hover:text-(--frappe-primary)";
                return (
                  <button
                    key={s.value}
                    onClick={s.onClick}
                    className={`inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      active ? activeCls : `bg-white dark:bg-slate-900 ${idleCls}`
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Contact & Address — one cumulative card instead of two */}
          <div className={cardClass}>
            <div className="flex items-center gap-3 border-b border-slate-200/90 dark:border-slate-800 pb-3">
              <Info className="size-4.5 text-(--frappe-primary)" />
              <h3 className={sectionHeadingClass}>Contact &amp; Address</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <FieldRow label="Created by" value={creatorName} />
              <FieldRow label="Employee ID" value={creatorEmployeeId} />
              <FieldRow label="Creator email" value={creatorEmail} />
              <FieldRow label="Creator designation" value={creatorDesignation} />
              <FieldRow label="Organisation" value={creatorOrganisation} />
              <FieldRow label="Creator mobile" value={creatorPhone} />
              <FieldRow label="Street address" value={lead.address || "Not specified"} />
              <FieldRow
                label="City & state"
                value={
                  lead.city || lead.state
                    ? `${lead.city || ""}${lead.city && lead.state ? ", " : ""}${lead.state || ""}`
                    : "Not specified"
                }
              />
              <FieldRow
                label="Pincode & country"
                value={
                  lead.pincode || lead.country
                    ? `${lead.pincode || ""}${lead.pincode && lead.country ? ", " : ""}${lead.country || ""}`
                    : "Not specified"
                }
              />
            </div>

            <div className="space-y-1.5 pt-1">
              <span className={fieldLabelClass}>Record tags</span>
              <div className="flex flex-wrap gap-1.5">
                {lead.tags && lead.tags.length > 0 ? (
                  lead.tags.map((tg: string) => (
                    <span
                      key={tg}
                      className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-(--frappe-primary-strong) border border-slate-200/90 dark:border-slate-700"
                    >
                      {tg}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 dark:text-slate-400 italic">
                    No tags associated
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Enquiry & Rates Worksheet Card */}
          {lead.status === "INTERESTED" && lead.enquiryDetails && (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-(--frappe-primary-soft-border) shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className="size-8 rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary-strong) flex items-center justify-center font-bold text-sm">
                    {lead.enquiryDetails.type === "Sea" ? (
                      <Ship className="size-4.5" />
                    ) : (
                      <Plane className="size-4.5" />
                    )}
                  </div>
                  <h3 className={sectionHeadingClass}>
                    Customer Enquiry Details ({lead.enquiryDetails.type})
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-(--frappe-primary-soft) text-(--frappe-primary-strong)">
                  Active Enquiry
                </span>
              </div>

              {lead.enquiryDetails.type === "Sea" ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <FieldRow label="Sea type" value={`${lead.enquiryDetails.seaType} (${lead.enquiryDetails.seaLclFcl})`} />
                  <FieldRow label="POL" value={lead.enquiryDetails.pol} />
                  <FieldRow label="POD" value={lead.enquiryDetails.pod} />
                  <FieldRow label="Commodity" value={lead.enquiryDetails.commodity} />
                  <FieldRow label="Weight" value={lead.enquiryDetails.weight} />
                  {lead.enquiryDetails.seaLclFcl === "LCL" ? (
                    <FieldRow label="Volume" value={`${lead.enquiryDetails.cbm} CBM`} />
                  ) : (
                    <FieldRow label="Dimensions / container" value={lead.enquiryDetails.containerType} />
                  )}
                  <FieldRow label="Packages / containers" value={lead.enquiryDetails.containerCount} />
                  <FieldRow label="Incoterm" value={lead.enquiryDetails.incoterm} />
                  <FieldRow label="Planning" value={lead.enquiryDetails.shipmentPlanning} />
                  <FieldRow label="Purpose" value={lead.enquiryDetails.purpose} />
                  <FieldRow label="Client name" value={lead.enquiryDetails.clientName} />
                  <FieldRow label="Location" value={lead.enquiryDetails.location} />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  <FieldRow label="AOL" value={lead.enquiryDetails.aol} />
                  <FieldRow label="AOD" value={lead.enquiryDetails.aod} />
                  <FieldRow label="Commodity" value={lead.enquiryDetails.commodity} />
                  <FieldRow label="Weight" value={lead.enquiryDetails.weight} />
                  <FieldRow label="Dimensions" value={lead.enquiryDetails.dimensions} />
                  <FieldRow label="Packages" value={lead.enquiryDetails.packages} />
                  <FieldRow label="Incoterm" value={lead.enquiryDetails.incoterm} />
                  <FieldRow label="Planning" value={lead.enquiryDetails.shipmentPlanning} />
                  <FieldRow label="Purpose" value={lead.enquiryDetails.purpose} />
                  <FieldRow label="Client name" value={lead.enquiryDetails.clientName} />
                  <FieldRow label="Location" value={lead.enquiryDetails.location} />
                </div>
              )}

              {/* Rates worksheet section */}
              <div className="pt-4 border-t border-slate-200/90 dark:border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <span className={fieldLabelClass}>
                    Rates Worksheet (In-call rates &amp; calculations)
                  </span>
                  {lead.enquiryDetails.seaType === "Import" &&
                    lead.enquiryDetails.seaLclFcl === "LCL" && (
                      <span className="text-[10px] font-bold text-(--frappe-primary-strong) uppercase tracking-wide bg-(--frappe-primary-soft) px-2 py-0.5 rounded">
                        Auto-Calculated Import LCL Rule Active
                      </span>
                    )}
                </div>

                <ServiceRateWorkflowPanel lead={lead} />
              </div>
            </div>
          )}

          {/* Justdial Original Enquiry Section */}
          {lead.crmExternalLead && (
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200/80 dark:border-amber-900 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className="size-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center font-black text-sm">
                    JD
                  </div>
                  <h3 className={sectionHeadingClass}>Justdial Original Enquiry</h3>
                </div>
                <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800">
                  Imported Inbound
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <FieldRow label="Customer name" value={lead.crmExternalLead.customerName} />
                {lead.crmExternalLead.rawPayload &&
                  typeof lead.crmExternalLead.rawPayload === "object" &&
                  (lead.crmExternalLead.rawPayload as any).intentScore && (
                    <div className="flex items-center justify-between gap-3 text-xs p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded-lg">
                      <span className="text-slate-500 dark:text-slate-400">Intent score</span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          (lead.crmExternalLead.rawPayload as any).intentScore
                            .toLowerCase()
                            .includes("very high")
                            ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800"
                            : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800"
                        }`}
                      >
                        🔥 {(lead.crmExternalLead.rawPayload as any).intentScore}
                      </span>
                    </div>
                  )}
                <FieldRow label="Mobile number" value={lead.crmExternalLead.mobileNumber} />
                <FieldRow label="City / location" value={lead.crmExternalLead.city || "Not provided"} />
                <FieldRow label="Category / query" value={lead.crmExternalLead.category || "Not provided"} />
                <FieldRow
                  label="Enquiry source"
                  value={lead.crmExternalLead.enquirySource || "Justdial Web Dashboard"}
                />
                <FieldRow
                  label="Original status"
                  value={`${lead.crmExternalLead.enquiryStatus || "N/A"} (${lead.crmExternalLead.jdLeadStatus || "N/A"})`}
                />
                <FieldRow
                  label="Enquiry time"
                  value={
                    lead.crmExternalLead.enquiryDateTime
                      ? new Date(lead.crmExternalLead.enquiryDateTime).toLocaleString("en-IN")
                      : "N/A"
                  }
                />
                <FieldRow
                  label="Imported at"
                  value={new Date(lead.crmExternalLead.importedAt).toLocaleString("en-IN")}
                />
              </div>

              {/* Collapsible raw data payload */}
              <details className="group border border-slate-200/90 dark:border-slate-800 rounded-lg p-3 bg-slate-50 dark:bg-slate-800/40">
                <summary className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer list-none flex items-center justify-between">
                  <span>View Raw Snapshot Payload</span>
                  <span className="text-(--frappe-primary) group-open:hidden">+ Expand</span>
                  <span className="text-slate-500 dark:text-slate-400 hidden group-open:inline">
                    - Collapse
                  </span>
                </summary>
                <div className="mt-3 text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 p-2 rounded max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed border border-slate-200/90 dark:border-slate-800">
                  {JSON.stringify(lead.crmExternalLead.rawPayload, null, 2)}
                </div>
              </details>
            </div>
          )}

          {/* Description Section */}
          <div className={cardClass}>
            <h3 className={`${sectionHeadingClass} border-b border-slate-200/90 dark:border-slate-800 pb-3`}>
              Description / Enquiry Details
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
              {lead.description || "No description logged for this lead."}
            </p>
          </div>
        </div>

        {/* Right Column: Related Lists & Timeline Activities */}
        <div className="space-y-4">
          {/* Tabs Navigation Card */}
          <div className={cardClass}>
            {/* Horizontal Tabs Selection */}
            <div className="flex flex-wrap gap-2 pb-3 border-b border-slate-200/90 dark:border-slate-800">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    activeTab === tab.key
                      ? "bg-(--frappe-primary) text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab Rendering Content */}
            <div className="space-y-4">
              {activeTab === "OVERVIEW" && (
                <div className="space-y-4 text-xs">
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg space-y-2 border border-slate-200/80 dark:border-slate-800">
                    <span className="font-bold text-slate-800 dark:text-slate-100 block uppercase tracking-wider">
                      Lead Summary
                    </span>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      This lead was logged on{" "}
                      {new Date(lead.createdAt).toLocaleDateString("en-IN")}. If
                      this contact has been fully qualified, convert this record
                      using the Convert Lead button in the top action panel.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-slate-500 dark:text-slate-400">
                    <div>
                      <span className="font-semibold block uppercase text-[10px]">
                        Created By
                      </span>
                      <span>
                        {lead.createdBy?.name ||
                          lead.createdBy?.email ||
                          (lead.createdById ? "Unknown user" : "Unknown")}
                      </span>
                    </div>
                    <div>
                      <span className="font-semibold block uppercase text-[10px]">
                        Updated At
                      </span>
                      <span>{new Date(lead.updatedAt).toLocaleDateString("en-IN")}</span>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "NOTES" && (
                <NotesPanel
                  relatedToType="LEAD"
                  relatedToId={lead.id}
                  initialNotes={notes}
                />
              )}

              {activeTab === "ACTIVITIES" && (
                <ActivitiesPanel
                  relatedToType="LEAD"
                  relatedToId={lead.id}
                  initialActivities={activities}
                />
              )}

              {activeTab === "ATTACHMENTS" && (
                <AttachmentsPanel
                  relatedToType="LEAD"
                  relatedToId={lead.id}
                  initialAttachments={attachments}
                />
              )}

              {activeTab === "TIMELINE" && <TimelinePanel events={timeline} />}

              {activeTab === "TIME_TRACKER" && (
                <TimeTrackerPanel
                  lead={lead}
                  workTimeLogs={workTimeLogs}
                  quotes={quotes}
                  timeline={timeline}
                  calls={calls}
                />
              )}

              {activeTab === "CALLS" && (
                <CallsPanel
                  calls={calls}
                  isManagerOrAdmin={isManagerOrAdmin}
                  leadId={lead.id}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Convert Lead Modal */}
      {showConvertModal && (
        <ConvertModal
          leadId={lead.id}
          leadName={leadName}
          companyName={lead.company}
          onClose={() => setShowConvertModal(false)}
        />
      )}

      {/* Interested Modal */}
      {showInterestedModal && (
        <InterestedModal
          leadId={lead.id}
          lead={lead}
          onClose={() => setShowInterestedModal(false)}
          onSuccess={() => {
            setShowInterestedModal(false);
            router.refresh();
          }}
        />
      )}

      {/* Remarks Modal */}
      {showRemarksModal && (
        <RemarksModal
          leadId={lead.id}
          onClose={() => setShowRemarksModal(false)}
          onSuccess={() => {
            setShowRemarksModal(false);
            router.refresh();
          }}
        />
      )}

      {/* Follow Up Modal */}
      {showFollowUpModal && followUpStatus && (
        <FollowUpModal
          leadId={lead.id}
          status={followUpStatus}
          onClose={() => {
            setShowFollowUpModal(false);
            setFollowUpStatus(null);
          }}
          onSuccess={() => {
            setShowFollowUpModal(false);
            setFollowUpStatus(null);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function TimeTrackerPanel({
  lead,
  workTimeLogs,
  quotes,
  timeline,
  calls = [],
}: {
  lead: any;
  workTimeLogs: any[];
  quotes: any[];
  timeline: any[];
  calls?: any[];
}) {
  const router = useRouter();
  const [activityType, setActivityType] = useState("LEAD_PROCESSING");
  const [durationHours, setDurationHours] = useState("1.0");
  const [description, setDescription] = useState("");
  const [loggedAt, setLoggedAt] = useState(
    new Date().toISOString().slice(0, 16),
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const firstResponseEvent = [...timeline]
    .reverse()
    .find(
      (e) => e.eventType !== "LEAD_CREATED" && e.eventType !== "LEAD_IMPORT",
    );
  let responseDurationStr = "Pending Contact";
  if (firstResponseEvent) {
    const ms =
      new Date(firstResponseEvent.createdAt).getTime() -
      new Date(lead.createdAt).getTime();
    const hours = ms / 3600000;
    responseDurationStr =
      hours < 1 ? `${Math.round(hours * 60)} mins` : `${hours.toFixed(1)} hrs`;
  }

  let conversionDurationStr = "Unconverted";
  if (lead.isConverted && lead.convertedAt) {
    const ms =
      new Date(lead.convertedAt).getTime() - new Date(lead.createdAt).getTime();
    const days = ms / 86400000;
    conversionDurationStr =
      days < 1 ? `${(days * 24).toFixed(1)} hrs` : `${days.toFixed(1)} days`;
  }

  let quotePrepDurationStr = "No Quotes Yet";
  const firstQuote = quotes.length > 0 ? quotes[quotes.length - 1] : null;
  if (lead.isConverted && lead.convertedAt && firstQuote) {
    const ms =
      new Date(firstQuote.createdAt || firstQuote.date).getTime() -
      new Date(lead.convertedAt).getTime();
    const days = ms / 86400000;
    quotePrepDurationStr =
      days < 1 ? `${(days * 24).toFixed(1)} hrs` : `${days.toFixed(1)} days`;
  }

  let submissionDurationStr = "Not Submitted";
  const submittedQuote = quotes.find((q) => q.submittedAt);
  if (firstQuote && submittedQuote && submittedQuote.submittedAt) {
    const ms =
      new Date(submittedQuote.submittedAt).getTime() -
      new Date(firstQuote.createdAt || firstQuote.date).getTime();
    const days = ms / 86400000;
    submissionDurationStr =
      days < 1 ? `${(days * 24).toFixed(1)} hrs` : `${days.toFixed(1)} days`;
  }

  // Auto-tracked time: real call durations, already captured by the call
  // recording pipeline regardless of whether the rep logs anything manually.
  // This is what keeps the report populated for reps who never open this
  // form — manual logging below is an optional addition for desk work
  // (rates prep, meetings) that no automatic signal can see.
  const autoLogs = calls
    .filter((call) => call.status === "COMPLETED" && (call.durationSeconds || 0) > 0)
    .map((call) => ({
      id: `auto-call-${call.id}`,
      activityType: "IN_CALL_ENQUIRY",
      durationHours: call.durationSeconds / 3600,
      description: null,
      loggedAt: call.callStartedAt,
      user: { name: call.salesperson?.name || "Call system" },
      auto: true,
    }));

  const combinedLogs = [...autoLogs, ...workTimeLogs.map((log) => ({ ...log, auto: false }))].sort(
    (a, b) => new Date(b.loggedAt).getTime() - new Date(a.loggedAt).getTime(),
  );

  const totalLoggedHours = combinedLogs.reduce(
    (sum, log) => sum + (log.durationHours || 0),
    0,
  );
  const totalAutoHours = autoLogs.reduce((sum, log) => sum + log.durationHours, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityType) return toast.error("Please select an activity type");
    const hours = parseFloat(durationHours);
    if (isNaN(hours) || hours <= 0)
      return toast.error("Please enter a valid duration greater than 0");

    setIsSubmitting(true);
    const res = await logWorkTimeAction({
      leadId: lead.id,
      activityType,
      durationHours: hours,
      description,
      loggedAt,
    });
    setIsSubmitting(false);

    if (res.ok) {
      toast.success("Work hours logged successfully");
      setDescription("");
      setDurationHours("1.0");
      router.refresh();
    } else {
      toast.error(res.error || "Failed to log work hours");
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (!confirm("Are you sure you want to delete this work log?")) return;
    setIsDeleting(logId);
    const res = await deleteWorkTimeAction(logId);
    setIsDeleting(null);

    if (res.ok) {
      toast.success("Work log deleted");
      router.refresh();
    } else {
      toast.error(res.error || "Failed to delete work log");
    }
  };

  const activityLabels: Record<string, string> = {
    LEAD_PROCESSING: "Lead Processing",
    IN_CALL_ENQUIRY: "In-Call Enquiry",
    RATES_PREPARATION: "Rates Preparation",
    QUOTE_DRAFTING: "Quote Drafting",
    SUBMITTED_FOR_APPROVAL: "Quote Approval Prep",
    CLIENT_MEETING: "Client Meeting",
    FOLLOW_UP: "Follow-up",
    OTHER: "Other",
  };

  return (
    <div className="space-y-4 @container">
      {/*
        This panel always renders inside the narrow right-rail tab card, never
        the full page width — so layout must respond to ITS OWN width, not the
        viewport. Tailwind's viewport breakpoints (sm:/lg:/xl:) were firing on
        a wide monitor even though this container is ~320px, squeezing 4 tiles
        and a 2-column form into a sliver and truncating every label. Container
        queries (@sm/@lg, keyed to this div's own width via @container) fix
        that at the root instead of shrinking text further.
      */}
      <div className="grid grid-cols-1 @sm:grid-cols-2 gap-3">
        {[
          {
            icon: Timer,
            label: "Response Time",
            value: responseDurationStr,
            detail: "Capture to first response",
          },
          {
            icon: TrendingUp,
            label: "Conversion Time",
            value: conversionDurationStr,
            detail: "Capture to account conversion",
          },
          {
            icon: Clock,
            label: "Quote Prep Time",
            value: quotePrepDurationStr,
            detail: "Conversion to first quote draft",
          },
          {
            icon: Clock,
            label: "Submission SLA",
            value: submissionDurationStr,
            detail: "Quote creation to submit approval",
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="min-w-0 p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl space-y-1.5"
          >
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide flex items-center gap-1.5 min-w-0">
              <metric.icon className="size-3.5 text-(--frappe-primary) shrink-0" />
              <span className="truncate">{metric.label}</span>
            </span>
            <div className="text-lg font-bold text-slate-800 dark:text-slate-100 truncate">
              {metric.value}
            </div>
            <span className="text-[9px] text-slate-500 dark:text-slate-400 block truncate">
              {metric.detail}
            </span>
          </div>
        ))}
      </div>

      {/*
        Log form and history used to split into columns at the xl: viewport
        breakpoint — which fires on any wide monitor regardless of how narrow
        this tab panel actually is. Stack them unconditionally instead: the
        history list gets the full column width and the vertical space below
        the form, which is exactly where this panel has room to grow.
      */}
      <div className="grid grid-cols-1 gap-4">
        <div className="p-5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-200/90 dark:border-slate-800 pb-2.5">
            <Plus className="size-4 text-(--frappe-primary)" />
            <h4 className={sectionHeadingClass}>Log Work Hours</h4>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                Activity Type *
              </label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                className={inputClass}
              >
                {Object.entries(activityLabels).map(([key, value]) => (
                  <option key={key} value={key}>
                    {value}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 @sm:grid-cols-2 gap-3">
              <div className="min-w-0">
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1 truncate">
                  Duration (Hours) *
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={durationHours}
                  onChange={(e) => setDurationHours(e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
              <div className="min-w-0">
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1 truncate">
                  Work Date *
                </label>
                <input
                  type="datetime-local"
                  value={loggedAt}
                  onChange={(e) => setLoggedAt(e.target.value)}
                  className={inputClass}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                Description / Notes
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What details did you gather or process?"
                rows={3}
                className={`${inputClass} resize-y`}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) disabled:opacity-50 text-white rounded-lg text-xs font-bold shadow-sm transition-colors"
            >
              <span>{isSubmitting ? "Logging Hours..." : "Log Work Time"}</span>
            </button>
          </form>
        </div>

        <div className="p-5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/90 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <History className="size-4 text-(--frappe-primary)" />
              <h4 className={sectionHeadingClass}>Work Time Logs History</h4>
            </div>
            <div className="flex items-center gap-1.5">
              {totalAutoHours > 0 && (
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 uppercase bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 px-2 py-0.5 rounded">
                  Auto: {totalAutoHours.toFixed(1)} hrs
                </span>
              )}
              <span className="text-[10px] font-bold text-(--frappe-primary-strong) uppercase bg-(--frappe-primary-soft) px-2 py-0.5 rounded">
                Total: {totalLoggedHours.toFixed(1)} hours
              </span>
            </div>
          </div>

          {combinedLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs italic space-y-1">
              <p>No time logs recorded for this client yet.</p>
              <p className="text-[10px] not-italic text-slate-400 dark:text-slate-500">
                Time is auto-tracked from completed calls — this fills in once a call is logged.
              </p>
            </div>
          ) : (
            <div className="max-h-87.5 overflow-y-auto space-y-3 pr-1.5">
              {combinedLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {log.auto ? (
                        <span className="font-bold text-emerald-700 dark:text-emerald-400 uppercase text-[10px] bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 px-2 py-0.5 rounded">
                          Auto
                        </span>
                      ) : null}
                      <span className="font-bold text-slate-800 dark:text-slate-100 uppercase text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 px-2 py-0.5 rounded">
                        {activityLabels[log.activityType] || log.activityType}
                      </span>
                      <span className="text-(--frappe-primary-strong) font-bold">
                        {log.durationHours.toFixed(1)} hr
                        {log.durationHours === 1 ? "" : "s"}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-500 dark:text-slate-400 font-medium">
                        {log.user.name}
                      </span>
                    </div>
                    {log.description && (
                      <p className="text-slate-500 dark:text-slate-400 leading-normal pl-0.5">
                        {log.description}
                      </p>
                    )}
                    <div className="text-[9px] text-slate-400 pl-0.5">
                      {log.auto ? "Call started: " : "Performed: "}
                      {new Date(log.loggedAt).toLocaleString("en-IN")}
                    </div>
                  </div>
                  {!log.auto ? (
                    <button
                      onClick={() => handleDeleteLog(log.id)}
                      disabled={isDeleting === log.id}
                      className="p-1 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 text-slate-500 dark:text-slate-400 rounded transition-colors"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── CALLS & RECORDINGS PANEL ───────────────────────────────────────────────────

function CallsPanel({
  calls = [],
  isManagerOrAdmin = false,
  leadId,
}: {
  calls: any[];
  isManagerOrAdmin: boolean;
  leadId: string;
}) {
  const [selectedCallId, setSelectedCallId] = useState<string | null>(
    calls[0]?.id || null,
  );
  const [subTab, setSubTab] = useState<"TRANSCRIPT" | "SUMMARY" | "REVIEW">(
    "TRANSCRIPT",
  );
  const [rating, setRating] = useState<number>(5);
  const [comments, setComments] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [localCalls, setLocalCalls] = useState(calls);

  useEffect(() => {
    setLocalCalls(calls);
    if (calls.length > 0 && !selectedCallId) {
      setSelectedCallId(calls[0].id);
    }
  }, [calls]);

  useEffect(() => {
    const hasUploading = localCalls.some((c: any) =>
      c.recordings?.some((r: any) => r.uploadStatus === "UPLOADING"),
    );

    const intervalTime = hasUploading ? 3000 : 10000;

    const interval = setInterval(async () => {
      const res = await getCallAttemptsAction(leadId);
      if (res.ok && res.data) {
        setLocalCalls(res.data);
      }
    }, intervalTime);

    return () => clearInterval(interval);
  }, [localCalls, leadId]);

  const selectedCall = localCalls.find((c) => c.id === selectedCallId);
  const recording = selectedCall?.recordings?.[0];
  const transcript = recording?.transcript;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recording) return;

    setSubmitting(true);
    try {
      const res = await fetch(`/api/crm/recordings/${recording.id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comments }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit review");

      toast.success("Call quality review logged successfully!");

      // Update local state to show review immediately
      setLocalCalls((prevCalls) =>
        prevCalls.map((c) => {
          if (c.id === selectedCall.id) {
            const reviews = c.recordings[0].reviews || [];
            const newReview = {
              id: data.review.id,
              rating,
              comments,
              createdAt: new Date().toISOString(),
              reviewer: { name: "You" },
            };
            return {
              ...c,
              recordings: [
                {
                  ...c.recordings[0],
                  reviews: [newReview, ...reviews],
                },
              ],
            };
          }
          return c;
        }),
      );
      setComments("");
    } catch (err: any) {
      toast.error(err.message || "An error occurred");
    } finally {
      setSubmitting(false);
    }
  };

  if (calls.length === 0) {
    return (
      <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs italic">
        No call attempts tracked for this client yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
      {/* Calls List */}
      <div className="space-y-3 md:col-span-1 border-r border-slate-200/90 dark:border-slate-800 pr-0 md:pr-4 max-h-125 overflow-y-auto">
        <h4 className={`${sectionHeadingClass} mb-2`}>Call Log History</h4>
        {localCalls.map((call) => {
          const hasRecording = call.recordings && call.recordings.length > 0;
          const rec = call.recordings?.[0];
          const quality = rec?.transcript?.qualityScore;

          return (
            <div
              key={call.id}
              onClick={() => setSelectedCallId(call.id)}
              className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                selectedCallId === call.id
                  ? "bg-white dark:bg-slate-900 border-(--frappe-primary-soft-border) shadow-xs"
                  : "bg-slate-50 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-600 dark:text-slate-300">
                  {call.salesperson?.name || "Agent"}
                </span>
                {hasRecording && quality && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[8px] font-bold tracking-wider ${
                      quality >= 80
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800"
                        : "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
                    }`}
                  >
                    AI {quality}%
                  </span>
                )}
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1">
                {new Date(call.callStartedAt).toLocaleString("en-IN")}
              </p>
              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-200/90 dark:border-slate-800">
                <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                  {call.durationSeconds
                    ? `${Math.floor(call.durationSeconds / 60)}m ${call.durationSeconds % 60}s`
                    : "Pending"}
                </span>
                <span
                  className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded ${
                    call.status === "COMPLETED" ||
                    rec?.uploadStatus === "UPLOADED"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : rec?.uploadStatus === "UPLOADING"
                        ? "text-(--frappe-primary)"
                        : rec?.uploadStatus === "CANCELLED"
                          ? "text-amber-600 dark:text-amber-400"
                          : rec?.uploadStatus === "FAILED"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {rec?.uploadStatus === "UPLOADED"
                    ? "COMPLETED"
                    : rec?.uploadStatus === "UPLOADING"
                      ? "UPLOADING"
                      : rec?.uploadStatus === "CANCELLED"
                        ? "CANCELLED"
                        : rec?.uploadStatus === "FAILED"
                          ? "FAILED"
                          : call.status}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Call Details / Analytics Panel */}
      <div className="md:col-span-2 space-y-4">
        {selectedCall ? (
          <>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h4 className={sectionHeadingClass}>Call Details</h4>
                  <p className="text-slate-500 dark:text-slate-400 text-[10px] mt-0.5">
                    ID: <span className="font-mono">{selectedCall.id}</span> •
                    Customer Number:{" "}
                    <span className="font-mono">
                      {selectedCall.customerPhone}
                    </span>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold uppercase block text-slate-500 dark:text-slate-400">
                    Duration
                  </span>
                  <span className="text-slate-600 dark:text-slate-300 font-bold">
                    {selectedCall.durationSeconds
                      ? `${selectedCall.durationSeconds} seconds`
                      : "N/A"}
                  </span>
                </div>
              </div>

              {/* Audio Playback Section */}
              {recording ? (
                <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 dark:text-slate-100 uppercase text-[10px] tracking-wide flex items-center gap-1.5">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          recording.uploadStatus === "UPLOADED"
                            ? "bg-emerald-500"
                            : recording.uploadStatus === "UPLOADING"
                              ? "bg-(--frappe-primary) animate-pulse"
                              : recording.uploadStatus === "CANCELLED"
                                ? "bg-amber-500"
                                : "bg-rose-500"
                        }`}
                      ></span>
                      Audio Call Recording
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                          recording.uploadStatus === "UPLOADED"
                            ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                            : recording.uploadStatus === "UPLOADING"
                              ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) animate-pulse"
                              : recording.uploadStatus === "CANCELLED"
                                ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
                                : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400"
                        }`}
                      >
                        {recording.uploadStatus === "UPLOADED"
                          ? "UPLOADED SUCCESSFULLY"
                          : recording.uploadStatus}
                      </span>
                      {recording.uploadStatus === "UPLOADED" && (
                        <a
                          href={`/api/crm/recordings/${recording.id}/download`}
                          className="text-[10px] text-(--frappe-primary) font-bold uppercase hover:underline"
                        >
                          Download MP3
                        </a>
                      )}
                    </div>
                  </div>

                  {recording.uploadStatus === "UPLOADED" ? (
                    <audio
                      src={`/api/crm/recordings/${recording.id}/playback`}
                      controls
                      className="w-full h-9 rounded-lg"
                    />
                  ) : recording.uploadStatus === "UPLOADING" ? (
                    <div className="space-y-1 py-1">
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                        <div
                          className="bg-(--frappe-primary) h-1.5 rounded-full transition-all duration-300"
                          style={{ width: `${recording.uploadProgress || 0}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] text-(--frappe-primary) font-mono">
                        <span>Uploading from mobile...</span>
                        <span>{recording.uploadProgress || 0}%</span>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`text-[10px] p-2 rounded border space-y-1 ${
                        recording.uploadStatus === "CANCELLED"
                          ? "text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200/80 dark:border-amber-800"
                          : "text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800"
                      }`}
                    >
                      <span className="font-bold uppercase text-[9px] block">
                        {recording.uploadStatus === "CANCELLED"
                          ? "Upload Cancelled:"
                          : "Upload Failure:"}
                      </span>
                      <p>
                        {recording.errorMessage ||
                          (recording.uploadStatus === "CANCELLED"
                            ? "The upload was cancelled by the user."
                            : "The upload has failed.")}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[9px] text-slate-500 dark:text-slate-400">
                    <span>
                      File size: {(recording.fileSize / 1024 / 1024).toFixed(2)}{" "}
                      MB
                    </span>
                    <span>
                      Matched by: {recording.matchReason} (Confidence:{" "}
                      {recording.matchConfidence}%)
                    </span>
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-slate-100 dark:bg-slate-800 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-center text-slate-500 dark:text-slate-400 italic">
                  No recording uploaded for this call attempt.
                </div>
              )}
            </div>

            {/* AI Analysis Tab Panel */}
            {recording && (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-4">
                {/* Detail Tabs */}
                <div className="flex border-b border-slate-200/90 dark:border-slate-800 pb-1 gap-4">
                  <button
                    onClick={() => setSubTab("TRANSCRIPT")}
                    className={`pb-1.5 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors ${
                      subTab === "TRANSCRIPT"
                        ? "border-(--frappe-primary) text-slate-800 dark:text-slate-100"
                        : "border-transparent text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    AI Transcript
                  </button>
                  <button
                    onClick={() => setSubTab("SUMMARY")}
                    className={`pb-1.5 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors ${
                      subTab === "SUMMARY"
                        ? "border-(--frappe-primary) text-slate-800 dark:text-slate-100"
                        : "border-transparent text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    AI Analysis &amp; Actions
                  </button>
                  <button
                    onClick={() => setSubTab("REVIEW")}
                    className={`pb-1.5 text-[10px] font-bold uppercase tracking-wider border-b-2 transition-colors ${
                      subTab === "REVIEW"
                        ? "border-(--frappe-primary) text-slate-800 dark:text-slate-100"
                        : "border-transparent text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    Manager Quality Review ({recording.reviews?.length || 0})
                  </button>
                </div>

                <div className="pt-1">
                  {/* AI Transcript View */}
                  {subTab === "TRANSCRIPT" && (
                    <div className="space-y-3">
                      {transcript ? (
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 max-h-62.5 overflow-y-auto whitespace-pre-line leading-relaxed text-slate-500 dark:text-slate-400">
                          {transcript.transcriptText}
                        </div>
                      ) : (
                        <div className="p-4 text-center text-slate-500 dark:text-slate-400 italic">
                          AI Transcription is currently{" "}
                          {recording.transcriptionStatus.toLowerCase()}...
                        </div>
                      )}
                    </div>
                  )}

                  {/* AI Analysis View */}
                  {subTab === "SUMMARY" && (
                    <div className="space-y-3">
                      {transcript ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-3 col-span-1">
                            <div>
                              <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                                AI Summary
                              </span>
                              <p className="text-slate-500 dark:text-slate-400 mt-1 leading-normal font-medium">
                                {transcript.summary}
                              </p>
                            </div>
                            <div>
                              <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                                Objections Raised
                              </span>
                              <p
                                className={`mt-1 font-bold ${transcript.objections === "None" ? "text-emerald-600 dark:text-emerald-400" : "text-(--frappe-primary)"}`}
                              >
                                {transcript.objections}
                              </p>
                            </div>
                          </div>

                          <div className="space-y-3 col-span-1">
                            <div>
                              <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                                Follow-up Actions
                              </span>
                              <p className="text-slate-500 dark:text-slate-400 mt-1 font-medium leading-normal">
                                {transcript.followUpActions}
                              </p>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                                  Sentiment
                                </span>
                                <span
                                  className={`inline-block mt-1 font-bold uppercase text-[10px] px-2 py-0.5 rounded ${
                                    transcript.sentiment === "POSITIVE"
                                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800"
                                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/90 dark:border-slate-700"
                                  }`}
                                >
                                  {transcript.sentiment}
                                </span>
                              </div>
                              <div>
                                <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                                  Quality Score
                                </span>
                                <span className="text-slate-800 dark:text-slate-100 mt-1 font-bold text-sm block font-mono">
                                  {transcript.qualityScore}%
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 text-center text-slate-500 dark:text-slate-400 italic">
                          AI Analysis is pending transcription completion.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Manager Quality Review Tab */}
                  {subTab === "REVIEW" && (
                    <div className="space-y-4">
                      {/* Review Submission Form (Only for Managers/Admins) */}
                      {isManagerOrAdmin ? (
                        <form
                          onSubmit={handleSubmitReview}
                          className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 space-y-3"
                        >
                          <span className="font-bold text-slate-800 dark:text-slate-100 uppercase text-[10px] tracking-wide block">
                            Log Quality Review
                          </span>

                          <div className="grid grid-cols-3 items-center gap-3">
                            <div className="col-span-1">
                              <label className="text-slate-500 dark:text-slate-400 font-bold uppercase text-[9px] block mb-1">
                                Quality Rating
                              </label>
                              <select
                                value={rating}
                                onChange={(e) =>
                                  setRating(parseInt(e.target.value))
                                }
                                className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-800 dark:text-slate-100 px-2 py-1 rounded text-xs focus:outline-none"
                              >
                                <option value={5}>⭐⭐⭐⭐⭐ (5/5)</option>
                                <option value={4}>⭐⭐⭐⭐ (4/5)</option>
                                <option value={3}>⭐⭐⭐ (3/5)</option>
                                <option value={2}>⭐⭐ (2/5)</option>
                                <option value={1}>⭐ (1/5)</option>
                              </select>
                            </div>
                            <div className="col-span-2">
                              <label className="text-slate-500 dark:text-slate-400 font-bold uppercase text-[9px] block mb-1">
                                Comments / Action items
                              </label>
                              <input
                                type="text"
                                value={comments}
                                onChange={(e) => setComments(e.target.value)}
                                placeholder="Provide audit feedback or training directives..."
                                className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 text-slate-800 dark:text-slate-100 px-3 py-1 rounded text-xs focus:outline-none placeholder-slate-400"
                                required
                              />
                            </div>
                          </div>

                          <div className="flex justify-end">
                            <button
                              type="submit"
                              disabled={submitting}
                              className="bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wide transition-colors disabled:opacity-50"
                            >
                              {submitting
                                ? "Submitting..."
                                : "Submit Call Audit"}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 text-center text-slate-500 dark:text-slate-400 italic">
                          Manager call reviews are read-only for
                          representatives.
                        </div>
                      )}

                      {/* Logged Reviews list */}
                      <div className="space-y-2">
                        <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                          Audit Log History
                        </span>
                        {recording.reviews && recording.reviews.length > 0 ? (
                          <div className="space-y-2.5 max-h-50 overflow-y-auto">
                            {recording.reviews.map((rev: any) => (
                              <div
                                key={rev.id}
                                className="p-2.5 bg-slate-50 dark:bg-slate-800/40 rounded border border-slate-200/80 dark:border-slate-800 flex flex-col gap-1.5"
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-slate-600 dark:text-slate-300">
                                    {rev.reviewer?.name || "Manager"}
                                  </span>
                                  <span className="text-(--frappe-primary) font-bold">
                                    {"⭐".repeat(rev.rating)}
                                  </span>
                                </div>
                                {rev.comments && (
                                  <p className="text-slate-500 dark:text-slate-400 text-xs font-normal pl-0.5 leading-normal">
                                    {rev.comments}
                                  </p>
                                )}
                                <span className="text-[8px] text-slate-400 text-right pr-0.5">
                                  {new Date(rev.createdAt).toLocaleString(
                                    "en-IN",
                                  )}
                                </span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="p-4 text-center text-slate-500 dark:text-slate-400 italic">
                            No manager audits logged for this call recording.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl text-slate-500 dark:text-slate-400 italic">
            Select a call attempt from the left to view metrics.
          </div>
        )}
      </div>
    </div>
  );
}
