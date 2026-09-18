"use client";

import { Card } from "@/components/ui/card";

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
import {
  Edit2,
  RefreshCcw,
  Trash2,
  MapPin,
  Info,
  Ship,
  Plane,
  Clock,
  Timer,
  History,
  TrendingUp,
  Plus,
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
const fieldValueClass = "text-slate-800 dark:text-slate-100 font-medium";
const sectionHeadingClass =
  "text-sm font-semibold text-slate-800 dark:text-slate-100";
const inputClass =
  "w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)";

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
        {/* Left Column: Business Card & Structured Fields */}
        <div className="lg:col-span-2 space-y-4">
          {/* Call action & operations toolbar */}
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div className="space-y-2">
              <span className="text-[10px] font-semibold text-(--frappe-primary) uppercase tracking-wide">
                Call Action / Lead Status
              </span>
              <div className="flex flex-wrap gap-2">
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
                      className={`inline-flex items-center rounded-lg border px-3 py-1.5 text-xs font-semibold uppercase tracking-wide transition-colors ${
                        active ? activeCls : `bg-white dark:bg-slate-900 ${idleCls}`
                      }`}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowConvertModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) px-3.5 py-2 text-xs font-semibold uppercase tracking-wide text-white shadow-sm transition-colors"
              >
                <RefreshCcw className="size-3.5" />
                <span>Convert Lead</span>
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

          {/* Business Card Section */}
          <div className={cardClass}>
            <div className="flex items-center gap-3 border-b border-slate-200/90 dark:border-slate-800 pb-3">
              <Info className="size-4.5 text-(--frappe-primary)" />
              <h3 className={sectionHeadingClass}>Business Card Details</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6 text-sm">
              <div className="space-y-1">
                <span className={fieldLabelClass}>Created By</span>
                <span className={fieldValueClass}>{creatorName}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Employee ID</span>
                <span className={fieldValueClass}>{creatorEmployeeId}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Email</span>
                <span className={fieldValueClass}>{creatorEmail}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Designation</span>
                <span className={fieldValueClass}>{creatorDesignation}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Organisation</span>
                <span className={fieldValueClass}>{creatorOrganisation}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Mobile</span>
                <span className={fieldValueClass}>{creatorPhone}</span>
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
                <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6 text-sm">
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Sea Type</span>
                    <span className={fieldValueClass}>
                      {lead.enquiryDetails.seaType} (
                      {lead.enquiryDetails.seaLclFcl})
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>POL</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.pol}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>POD</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.pod}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Commodity</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.commodity}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Weight</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.weight}</span>
                  </div>
                  {lead.enquiryDetails.seaLclFcl === "LCL" ? (
                    <div className="space-y-1">
                      <span className={fieldLabelClass}>Volume</span>
                      <span className={fieldValueClass}>{lead.enquiryDetails.cbm} CBM</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <span className={fieldLabelClass}>Dimensions / Container</span>
                      <span className={fieldValueClass}>{lead.enquiryDetails.containerType}</span>
                    </div>
                  )}
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Packages / Containers</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.containerCount}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Incoterm</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.incoterm}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Planning</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.shipmentPlanning}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Purpose</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.purpose}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Client Name</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.clientName}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Location</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.location}</span>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6 text-sm">
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>AOL</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.aol}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>AOD</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.aod}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Commodity</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.commodity}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Weight</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.weight}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Dimensions</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.dimensions}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Packages</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.packages}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Incoterm</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.incoterm}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Planning</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.shipmentPlanning}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Purpose</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.purpose}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Client Name</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.clientName}</span>
                  </div>
                  <div className="space-y-1">
                    <span className={fieldLabelClass}>Location</span>
                    <span className={fieldValueClass}>{lead.enquiryDetails.location}</span>
                  </div>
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
            <Card className="p-6 space-y-4">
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6 text-sm">
                <div className="space-y-1">
                  <span className={fieldLabelClass}>Customer Name</span>
                  <span className={fieldValueClass}>{lead.crmExternalLead.customerName}</span>
                </div>
                {lead.crmExternalLead.rawPayload &&
                  typeof lead.crmExternalLead.rawPayload === "object" &&
                  (lead.crmExternalLead.rawPayload as any).intentScore && (
                    <div className="space-y-1">
                      <span className={fieldLabelClass}>Intent Score</span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          (lead.crmExternalLead.rawPayload as any).intentScore
                            .toLowerCase()
                            .includes("very high")
                            ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800"
                            : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800"
                        }`}
                      >
                        🔥{" "}
                        {(lead.crmExternalLead.rawPayload as any).intentScore}
                      </span>
                    </div>
                  )}
                <div className="space-y-1">
                  <span className={fieldLabelClass}>Mobile Number</span>
                  <span className={fieldValueClass}>{lead.crmExternalLead.mobileNumber}</span>
                </div>
                <div className="space-y-1">
                  <span className={fieldLabelClass}>City / Location</span>
                  <span className={fieldValueClass}>{lead.crmExternalLead.city || "Not provided"}</span>
                </div>
                <div className="space-y-1">
                  <span className={fieldLabelClass}>Category / Query</span>
                  <span className={fieldValueClass}>{lead.crmExternalLead.category || "Not provided"}</span>
                </div>
                <div className="space-y-1">
                  <span className={fieldLabelClass}>Enquiry Source</span>
                  <span className={fieldValueClass}>
                    {lead.crmExternalLead.enquirySource || "Justdial Web Dashboard"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className={fieldLabelClass}>Original Status</span>
                  <span className={fieldValueClass}>
                    {lead.crmExternalLead.enquiryStatus || "N/A"} (
                    {lead.crmExternalLead.jdLeadStatus || "N/A"})
                  </span>
                </div>
                <div className="space-y-1">
                  <span className={fieldLabelClass}>Enquiry Time</span>
                  <span className={fieldValueClass}>
                    {lead.crmExternalLead.enquiryDateTime
                      ? new Date(
                          lead.crmExternalLead.enquiryDateTime,
                        ).toLocaleString("en-IN")
                      : "N/A"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className={fieldLabelClass}>Imported At</span>
                  <span className={fieldValueClass}>
                    {new Date(lead.crmExternalLead.importedAt).toLocaleString(
                      "en-IN",
                    )}
                  </span>
                </div>

                {/* Collapsible raw data payload */}
                <div className="md:col-span-2 pt-2">
                  <details className="group border border-slate-200/90 dark:border-slate-800 rounded-lg p-3 bg-slate-50 dark:bg-slate-800/40">
                    <summary className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 cursor-pointer list-none flex items-center justify-between">
                      <span>View Raw Snapshot Payload</span>
                      <span className="text-(--frappe-primary) group-open:hidden">
                        + Expand
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 hidden group-open:inline">
                        - Collapse
                      </span>
                    </summary>
                    <div className="mt-3 text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 p-2 rounded max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed border border-slate-200/90 dark:border-slate-800">
                      {JSON.stringify(lead.crmExternalLead.rawPayload, null, 2)}
                    </div>
                  </details>
                </div>
              </div>
            </Card>
          )}

          {/* Address & Tags Section */}
          <div className={cardClass}>
            <div className="flex items-center gap-3 border-b border-slate-200/90 dark:border-slate-800 pb-3">
              <MapPin className="size-4.5 text-(--frappe-primary)" />
              <h3 className={sectionHeadingClass}>Address &amp; Tags</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6 text-sm">
              <div className="md:col-span-2 space-y-1">
                <span className={fieldLabelClass}>Street Address</span>
                <span className={`${fieldValueClass} block`}>{lead.address || "Not Specified"}</span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>City &amp; State</span>
                <span className={fieldValueClass}>
                  {lead.city || ""}
                  {lead.city && lead.state ? ", " : ""}
                  {lead.state || "Not Specified"}
                </span>
              </div>
              <div className="space-y-1">
                <span className={fieldLabelClass}>Pincode &amp; Country</span>
                <span className={fieldValueClass}>
                  {lead.pincode || ""}
                  {lead.pincode && lead.country ? ", " : ""}
                  {lead.country || "Not Specified"}
                </span>
              </div>
              <div className="md:col-span-2 space-y-2">
                <span className={fieldLabelClass}>Record Tags</span>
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
          </div>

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
}: {
  lead: any;
  workTimeLogs: any[];
  quotes: any[];
  timeline: any[];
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

  const totalLoggedHours = workTimeLogs.reduce(
    (sum, log) => sum + (log.durationHours || 0),
    0,
  );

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
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl space-y-1.5">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
            <Timer className="size-3.5 text-(--frappe-primary)" />
            Response Time
          </span>
          <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
            {responseDurationStr}
          </div>
          <span className="text-[9px] text-slate-500 dark:text-slate-400 block truncate">
            Capture to first response
          </span>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl space-y-1.5">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
            <TrendingUp className="size-3.5 text-(--frappe-primary)" />
            Conversion Time
          </span>
          <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
            {conversionDurationStr}
          </div>
          <span className="text-[9px] text-slate-500 dark:text-slate-400 block truncate">
            Capture to account conversion
          </span>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl space-y-1.5">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
            <Clock className="size-3.5 text-(--frappe-primary)" />
            Quote Prep Time
          </span>
          <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
            {quotePrepDurationStr}
          </div>
          <span className="text-[9px] text-slate-500 dark:text-slate-400 block truncate">
            Conversion to first quote draft
          </span>
        </div>
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl space-y-1.5">
          <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
            <Clock className="size-3.5 text-(--frappe-primary)" />
            Submission SLA
          </span>
          <div className="text-lg font-bold text-slate-800 dark:text-slate-100">
            {submissionDurationStr}
          </div>
          <span className="text-[9px] text-slate-500 dark:text-slate-400 block truncate">
            Quote creation to submit approval
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-1 p-5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl space-y-4">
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

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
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
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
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

        <div className="xl:col-span-2 p-5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 rounded-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <History className="size-4 text-(--frappe-primary)" />
              <h4 className={sectionHeadingClass}>Work Time Logs History</h4>
            </div>
            <span className="text-[10px] font-bold text-(--frappe-primary-strong) uppercase bg-(--frappe-primary-soft) px-2 py-0.5 rounded">
              Total: {totalLoggedHours.toFixed(1)} hours
            </span>
          </div>

          {workTimeLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-500 dark:text-slate-400 text-xs italic">
              No time logs recorded for this client yet.
            </div>
          ) : (
            <div className="max-h-87.5 overflow-y-auto space-y-3 pr-1.5">
              {workTimeLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-lg flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-800 dark:text-slate-100 uppercase text-[10px] bg-slate-100 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 px-2 py-0.5 rounded">
                        {activityLabels[log.activityType] || log.activityType}
                      </span>
                      <span className="text-(--frappe-primary-strong) font-bold">
                        {log.durationHours} hr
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
                      Performed:{" "}
                      {new Date(log.loggedAt).toLocaleString("en-IN")}
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteLog(log.id)}
                    disabled={isDeleting === log.id}
                    className="p-1 bg-slate-100 dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 dark:hover:text-rose-400 text-slate-500 dark:text-slate-400 rounded transition-colors"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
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
