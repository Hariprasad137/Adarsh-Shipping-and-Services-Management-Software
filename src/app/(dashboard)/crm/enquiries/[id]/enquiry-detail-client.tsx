"use client";

import { NativeSelect } from "@/components/ui/native-select";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  assignLeadOwnerAction,
  updateLeadStatusAction,
  updatePerishableDetailsAction,
  simulateInboundEmailAction,
  updateLeadAction,
  getCallAttemptsAction,
} from "@/modules/crm/actions";
import { NotesPanel } from "@/modules/crm/components/records/notes-panel";
import { ActivitiesPanel } from "@/modules/crm/components/records/activities-panel";
import { TimelinePanel } from "@/modules/crm/components/records/timeline-panel";
import { ServiceRateWorkflowPanel } from "@/modules/crm/components/service-enquiries/service-rate-workflow-panel";
import {
  ArrowLeft,
  Clock,

  Edit2,
  Save,
  Mail,
  X,
} from "lucide-react";

interface EnquiryDetailClientProps {
  lead: any;
  users: any[];
  notes: any[];
  attachments: any[];
  activities: any[];
  timeline: any[];
  workTimeLogs: any[];
  calls: any[];
  isManager: boolean;
  backHref?: string;
  backLabel?: string;
  serviceType?: "FREIGHT_FORWARDING" | "CUSTOMS_CLEARANCE";
}

const cardClass =
  "rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs";
const tileClass =
  "rounded-lg border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-3";
const tileLabelClass =
  "block text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400";
const tileValueClass =
  "mt-2 block text-sm font-semibold text-slate-800 dark:text-slate-100";
const tileSubClass = "mt-1 block text-xs text-slate-500 dark:text-slate-400";
const fieldLabelClass =
  "block text-[10px] font-normal text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1";
const inputClass =
  "w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:border-(--frappe-primary)";
const sectionSubheadClass =
  "text-[10px] font-bold text-(--frappe-primary) uppercase tracking-wide block border-b border-slate-200/90 dark:border-slate-800 pb-1";
const readLabelClass =
  "text-[11px] font-normal text-slate-500 dark:text-slate-400 uppercase tracking-wider block";
const readValueClass =
  "block pl-1 text-base font-normal text-slate-800 dark:text-slate-100";
const primaryBtnClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) px-4 py-2 text-xs font-bold text-white shadow-sm transition-colors disabled:opacity-50";
const secondaryBtnClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50";
const compactSecondaryBtnClass =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50";

function StatusPill({
  tone,
  children,
}: {
  tone: "accent" | "warning" | "success" | "neutral";
  children: React.ReactNode;
}) {
  const toneClass =
    tone === "accent"
      ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)"
      : tone === "warning"
        ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
        : tone === "success"
          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${toneClass}`}
    >
      {children}
    </span>
  );
}

export function EnquiryDetailClient({
  lead,
  users,
  notes,
  activities,
  timeline,
  workTimeLogs,
  calls,
  isManager,
  backHref = "/crm/enquiries",
  backLabel = "Back to Enquiries",
  serviceType,
}: EnquiryDetailClientProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<
    | "OVERVIEW"
    | "NOTES"
    | "ACTIVITIES"
    | "ATTACHMENTS"
    | "TIMELINE"
    | "TIME_TRACKER"
    | "CALLS"
  >("OVERVIEW");
  const [selectedCallIndex, setSelectedCallIndex] = useState<number | null>(
    null,
  );
  const [callSubTab, setCallSubTab] = useState<
    "TRANSCRIPT" | "SUMMARY" | "REVIEW"
  >("TRANSCRIPT");

  const [localCalls, setLocalCalls] = useState(calls);

  const sharedContextTabs = [
    { key: "OVERVIEW", label: "Summary", count: null },
    { key: "NOTES", label: "Notes", count: notes.length },
    { key: "ACTIVITIES", label: "Tasks", count: activities.length },
    { key: "TIMELINE", label: "Audit", count: null },
    { key: "TIME_TRACKER", label: "Time", count: workTimeLogs.length },
    { key: "CALLS", label: "Calls", count: localCalls.length },
  ] as const;

  const activeSharedContext =
    sharedContextTabs.find((tab) => tab.key === activeTab) ?? sharedContextTabs[0];

  useEffect(() => {
    setLocalCalls(calls);
  }, [calls]);

  useEffect(() => {
    const hasUploading = localCalls.some((c: any) =>
      c.recordings?.some((r: any) => r.uploadStatus === "UPLOADING"),
    );

    const intervalTime = hasUploading
      ? 3000
      : activeTab === "CALLS"
        ? 10000
        : null;

    if (!intervalTime) return;

    const interval = setInterval(async () => {
      const res = await getCallAttemptsAction(lead.id);
      if (res.ok && res.data) {
        setLocalCalls(res.data);
      }
    }, intervalTime);

    return () => clearInterval(interval);
  }, [localCalls, activeTab, lead.id]);

  // Status management states
  const [isMarkingFollowUp, setIsMarkingFollowUp] = useState(false);
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpRemarks, setFollowUpRemarks] = useState("");

  // Manager Owner Assignment state
  const [selectedOwnerId, setSelectedOwnerId] = useState(lead.ownerId || "");
  const [isAssigning, setIsAssigning] = useState(false);

  // Perishable Cargo Edit state
  const [isEditingPerishables, setIsEditingPerishables] = useState(false);
  const perishableDetails = (lead.perishableDetails as any) || {};
  const [perishableType, setPerishableType] = useState(
    perishableDetails.cargoType || "Fruit/Vegetables",
  );
  const [temperature, setTemperature] = useState(
    perishableDetails.tempCelsius || "",
  );
  const [humidity, setHumidity] = useState(
    perishableDetails.humidityPercent || "",
  );
  const [perishableRemarks, setPerishableRemarks] = useState(
    perishableDetails.specialRemarks || "",
  );

  // Contact & Enquiry Details Edit state
  const [isEditingCargoDetails, setIsEditingCargoDetails] = useState(false);
  const enquiryDetails = (lead.enquiryDetails as any) || {};
  const [clientName, setClientName] = useState(
    enquiryDetails.clientName ||
      `${lead.firstName || ""} ${lead.lastName || ""}`.trim(),
  );
  const [company, setCompany] = useState(lead.company || "");
  const [email, setEmail] = useState(lead.email || "");
  const [phone, setPhone] = useState(lead.phone || "");
  const [mobile, setMobile] = useState(lead.mobile || "");

  const [enquiryType, setEnquiryType] = useState<"Sea" | "Air">(
    enquiryDetails.type || "Sea",
  );
  const [pol, setPol] = useState(enquiryDetails.pol || "");
  const [pod, setPod] = useState(enquiryDetails.pod || "");
  const [aol, setAol] = useState(enquiryDetails.aol || "");
  const [aod, setAod] = useState(enquiryDetails.aod || "");
  const [commodity, setCommodity] = useState(enquiryDetails.commodity || "");
  const [weight, setWeight] = useState(enquiryDetails.weight || "");
  const [incoterm, setIncoterm] = useState(enquiryDetails.incoterm || "FOB");
  const [planning, setPlanning] = useState(
    enquiryDetails.shipmentPlanning || "30 days",
  );
  const [purpose, setPurpose] = useState(
    enquiryDetails.purpose || "Commercial",
  );

  // Email simulation states
  const [simSubject, setSimSubject] = useState(
    `Re: Rates request [${lead.enquiryRef || "GEN-ENQ"}]`,
  );
  const [simFromEmail, setSimFromEmail] = useState(
    "agent.pricing@freightpartner.com",
  );
  const [simBody, setSimBody] = useState(
    `Hello Team,\n\nHere are the rates matching your request ${lead.enquiryRef || "ADR-ENQ-XXXXX"}:\n\nOcean Freight charges is USD 1,200\nCFS Charges is Rs. 4,500\nCustoms Clearance rate is Rs. 3,500\nDO Charges is Rs. 1,800\n\nRegards,\nAgent Team`,
  );
  const [isSimulatingEmail, setIsSimulatingEmail] = useState(false);

  // Manual Paste parsing states
  const [pasteText, setPasteText] = useState("");
  const [isParsingPaste, setIsParsingPaste] = useState(false);
  // Handle Mark as Follow-up status update
  const handleMarkAsFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpDate) {
      toast.error("Please provide a reminder date and time for the follow up.");
      return;
    }
    if (!followUpRemarks.trim()) {
      toast.error("Call remarks are required to schedule a follow up.");
      return;
    }

    setIsSubmitting(true);
    const res = await updateLeadStatusAction(lead.id, "FOLLOW_UP", {
      remarks: followUpRemarks,
      isFutureFollowUp: true,
      followUpReminderDate: followUpDate,
      isPerishable: lead.isPerishable,
      enquiry: lead.enquiryDetails,
    });
    setIsSubmitting(false);

    if (res.ok) {
      toast.success("Enquiry marked as Follow Up successfully!");
      setIsMarkingFollowUp(false);
      router.refresh();
    } else {
      toast.error(res.error || "Failed to update status");
    }
  };

  // Handle Manager assignment
  const handleAssignOwner = async () => {
    setIsAssigning(true);
    const res = await assignLeadOwnerAction(lead.id, selectedOwnerId);
    setIsAssigning(false);

    if (res.ok) {
      toast.success("Salesperson assigned successfully!");
      router.refresh();
    } else {
      toast.error(res.error || "Failed to assign owner");
    }
  };

  // Handle Perishable details save
  const handleSavePerishables = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const res = await updatePerishableDetailsAction(lead.id, true, {
      cargoType: perishableType,
      tempCelsius: temperature,
      humidityPercent: humidity,
      specialRemarks: perishableRemarks,
    });
    setIsSubmitting(false);

    if (res.ok) {
      toast.success("Perishable details updated successfully!");
      setIsEditingPerishables(false);
      router.refresh();
    } else {
      toast.error(res.error || "Failed to update details");
    }
  };

  // Handle general Cargo and Contact details save
  const handleSaveCargoDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const formData = new FormData();
    formData.append("firstName", clientName.split(" ")[0] || "");
    formData.append("lastName", clientName.split(" ").slice(1).join(" ") || "");
    formData.append("company", company);
    formData.append("email", email);
    formData.append("phone", phone);
    formData.append("mobile", mobile);
    formData.append("isPerishable", lead.isPerishable ? "true" : "false");

    // Maintain enquiry structure
    const updatedEnquiry = {
      ...enquiryDetails,
      type: enquiryType,
      clientName,
      pol: enquiryType === "Sea" ? pol : undefined,
      pod: enquiryType === "Sea" ? pod : undefined,
      aol: enquiryType === "Air" ? aol : undefined,
      aod: enquiryType === "Air" ? aod : undefined,
      commodity,
      weight,
      incoterm,
      shipmentPlanning: planning,
      purpose,
    };

    // The updateLeadAction in actions expects standard form fields, and can parse extra fields or we can pass additional parameters.
    // Let's pass the updated lead details
    const res = await updateLeadAction(lead.id, formData);

    if (res.ok) {
      // Save details to lead status as well to sync the enquiry json block
      const syncRes = await updateLeadStatusAction(lead.id, lead.status, {
        enquiry: updatedEnquiry,
        isPerishable: lead.isPerishable,
        isFutureFollowUp: lead.isFutureFollowUp,
        followUpReminderDate: lead.followUpReminderDate,
      });

      if (syncRes.ok) {
        toast.success("Cargo and contact details updated!");
        setIsEditingCargoDetails(false);
        router.refresh();
      } else {
        toast.error(syncRes.error || "Failed to sync enquiry details");
      }
    } else {
      toast.error(res.error || "Failed to update contact info");
    }
    setIsSubmitting(false);
  };

  // Handle email simulation
  const handleSimulateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSimulatingEmail(true);
    const res = await simulateInboundEmailAction(
      simSubject,
      simBody,
      simFromEmail,
    );
    setIsSimulatingEmail(false);

    if (res.ok) {
      toast.success("Simulated reply processed successfully!");
      const data = (res as any).data;
      if (data && data.parsedRates) {
        toast.info(`Parsed rates: ${Object.keys(data.parsedRates).join(", ")}`);
      }
      router.refresh();
    } else {
      toast.error(res.error || "Failed to simulate email");
    }
  };

  // Client side regex rate parsing test
  const handleParsePasteText = () => {
    setIsParsingPaste(true);

    // Regular expressions matching pricing rates
    const regexRules = [
      { key: "oceanFreight", keywords: ["ocean", "freight", "sea"] },
      { key: "airFreight", keywords: ["air", "flight", "airfreight"] },
      { key: "cfsCharges", keywords: ["cfs", "container freight station"] },
      { key: "customsClearance", keywords: ["customs", "clearance", "cha"] },
      { key: "blCharges", keywords: ["bl", "bill of lading"] },
      { key: "doCharges", keywords: ["do", "delivery order"] },
      { key: "awbCharges", keywords: ["awb", "airway bill"] },
    ];

    const results: any = {};
    regexRules.forEach((rule) => {
      for (const keyword of rule.keywords) {
        const pattern = new RegExp(
          `${keyword}\\s*(?:charges|freight)?\\s*(?:[:=-]|\\bis\\b)\\s*(?:rs\\.?|inr|usd|\\$)?\\s*([\\d,]+(?:\\.\\d+)?)`,
          "i",
        );
        const match = pasteText.match(pattern);
        if (match && match[1]) {
          const val = parseFloat(match[1].replace(/,/g, ""));
          results[rule.key] = val;
          break;
        }
      }
    });

    setIsParsingPaste(false);
    if (Object.keys(results).length > 0) {
      toast.success(
        `Successfully parsed ${Object.keys(results).length} rates!`,
      );
      // Update local rates states if saved in lead rates sheet or prompt save
      const displayParsed = Object.entries(results)
        .map(([k, v]) => `${k}: ₹${v}`)
        .join("\n");
      alert(
        `Parsed Rates Results:\n\n${displayParsed}\n\nYou can input these below or trigger the simulated email to update the database.`,
      );
    } else {
      toast.error(
        "Could not parse any charges. Make sure the text matches patterns like 'Ocean Freight: 1200' or 'cfs charges is Rs. 3500'",
      );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className={`${cardClass} p-6 space-y-5`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Demand record
            </span>
            <h2 className="mt-1 text-lg font-semibold text-slate-800 dark:text-slate-100">
              Enquiry detail
            </h2>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
              Review the enquiry, complete the next operational step, and only
              then unlock the following commercial stage.
            </p>
          </div>
          <a
            href={backHref}
            className={`${secondaryBtnClass} shrink-0`}
          >
            <ArrowLeft className="size-4" />
            <span>{backLabel}</span>
          </a>
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
          <div className="min-w-0 space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill tone="accent">{lead.enquiryRef || "GEN-ENQ"}</StatusPill>
                <StatusPill tone={lead.status === "FOLLOW_UP" ? "warning" : "success"}>
                  {lead.status === "FOLLOW_UP" ? "Follow Up Active" : "Interested Enquiry"}
                </StatusPill>
                {serviceType ? (
                  <StatusPill tone="neutral">
                    {serviceType === "FREIGHT_FORWARDING"
                      ? "Freight Forwarding"
                      : "Customs Clearance"}
                  </StatusPill>
                ) : null}
              </div>
              <div className="space-y-2">
                <h2 className="text-[clamp(1.6rem,2.2vw,2.2rem)] font-semibold leading-tight text-slate-800 dark:text-slate-100">
                  {lead.firstName ? `${lead.firstName} ` : ""}
                  {lead.lastName}
                </h2>
                <p className="max-w-3xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                  {company || "Direct client"} · {email || "Email pending"} ·{" "}
                  {mobile || phone || "Phone pending"}
                </p>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className={tileClass}>
                <span className={tileLabelClass}>Current owner</span>
                <strong className={tileValueClass}>
                  {lead.owner?.name || "Unassigned"}
                </strong>
                <span className={tileSubClass}>
                  {lead.owner?.email || "No email available"}
                </span>
              </div>
              <div className={tileClass}>
                <span className={tileLabelClass}>Qualified on</span>
                <strong className={tileValueClass}>
                  {new Date(lead.updatedAt).toLocaleDateString("en-IN")}
                </strong>
                <span className={tileSubClass}>
                  {lead.source || "Direct source"}
                </span>
              </div>
              <div className={tileClass}>
                <span className={tileLabelClass}>Cargo mode</span>
                <strong className={tileValueClass}>{enquiryType}</strong>
                <span className={tileSubClass}>
                  {commodity || "Commodity pending"}
                </span>
              </div>
              <div className={tileClass}>
                <span className={tileLabelClass}>Next action</span>
                <strong className={tileValueClass}>
                  {lead.status === "FOLLOW_UP" ? "Close follow up" : "Send rate request"}
                </strong>
                <span className={tileSubClass}>
                  Workflow stays progressive from this step onward.
                </span>
              </div>
            </div>
          </div>

          <div className="grid gap-3">
            {lead.isFutureFollowUp && lead.followUpReminderDate ? (
              <div className="rounded-lg border border-amber-300/60 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/30 px-4 py-4">
                <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-amber-700 dark:text-amber-400">
                  Follow-up alarm
                </span>
                <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                  <Clock className="size-4 text-amber-600 dark:text-amber-400" />
                  <span>{new Date(lead.followUpReminderDate).toLocaleString("en-IN")}</span>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  A reminder is active for this enquiry. Clear it by completing the follow-up outcome.
                </p>
              </div>
            ) : null}

            <div className={`${tileClass} py-4`}>
              <span className={tileLabelClass}>Action lane</span>
              <div className="mt-3 flex flex-wrap gap-2">
                {lead.status === "INTERESTED" ? (
                  <button
                    type="button"
                    onClick={() => setIsMarkingFollowUp(true)}
                    className={compactSecondaryBtnClass}
                  >
                    <Clock className="size-4" />
                    <span>Schedule Follow Up</span>
                  </button>
                ) : null}
              </div>

              {lead.status === "FOLLOW_UP" && isManager ? (
                <div className="mt-4 grid gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                    Assign owner
                  </span>
                  <NativeSelect
                    value={selectedOwnerId}
                    onChange={(e) => setSelectedOwnerId(e.target.value)}
                    className="min-w-0"
                  >
                    <option value="">Unassigned</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </NativeSelect>
                  <button
                    type="button"
                    onClick={handleAssignOwner}
                    disabled={isAssigning}
                    className={compactSecondaryBtnClass}
                  >
                    {isAssigning ? "Saving..." : "Apply owner"}
                  </button>
                </div>
              ) : (
                <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
                  Commercial controls open further down the page only as each prior step is completed.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mark as Follow Up Popup / Expandable Area */}
      {isMarkingFollowUp ? (
        <div className={`rounded-2xl border border-amber-300/60 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/30 p-6`}>
          <form onSubmit={handleMarkAsFollowUp} className="space-y-4">
            <div className="flex items-center justify-between border-b border-amber-200/60 dark:border-amber-900 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-400">
                  Follow Up Workflow
                </p>
                <h3 className="mt-1 flex items-center gap-2 text-base font-semibold text-slate-800 dark:text-slate-100">
                  <Clock className="size-4" />
                  <span>Schedule sales follow up</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsMarkingFollowUp(false)}
                className={compactSecondaryBtnClass}
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className={fieldLabelClass}>
                  Follow up reminder date and time <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <input
                  type="datetime-local"
                  required
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={fieldLabelClass}>
                  Follow up call remarks and directives <span className="text-rose-600 dark:text-rose-400">*</span>
                </label>
                <textarea
                  rows={2}
                  required
                  value={followUpRemarks}
                  onChange={(e) => setFollowUpRemarks(e.target.value)}
                  placeholder="Call outcome, notes, and specific follow-up actions required..."
                  className={inputClass}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className={secondaryBtnClass} onClick={() => setIsMarkingFollowUp(false)}>
                Cancel
              </button>
              <button type="submit" disabled={isSubmitting} className={primaryBtnClass}>
                {isSubmitting ? "Scheduling..." : "Confirm Schedule & Save"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <div className={`${cardClass} p-6 space-y-5`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Qualified enquiry
            </span>
            <h3 className="mt-1 text-base font-semibold text-slate-800 dark:text-slate-100">
              Enquiry and cargo details
            </h3>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
              Use the full page width to review client, contact, route, and shipment intent before moving into commercial work.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingCargoDetails(!isEditingCargoDetails)}
            className={compactSecondaryBtnClass}
          >
            {isEditingCargoDetails ? (
              <X className="size-3.5" />
            ) : (
              <Edit2 className="size-3.5" />
            )}
            <span>{isEditingCargoDetails ? "Cancel" : "Edit Details"}</span>
          </button>
        </div>

        {isEditingCargoDetails ? (
          <form onSubmit={handleSaveCargoDetails} className="space-y-5">
                {/* Contact Sub-Grid */}
                <div className="space-y-3">
                  <span className={sectionSubheadClass}>
                    Client Contact Info
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={fieldLabelClass}>
                        Client Name
                      </label>
                      <input
                        type="text"
                        required
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelClass}>
                        Company
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelClass}>
                        Email
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className={fieldLabelClass}>
                          Phone
                        </label>
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={fieldLabelClass}>
                          Mobile
                        </label>
                        <input
                          type="text"
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cargo Details Sub-Grid */}
                <div className="space-y-3 pt-2">
                  <span className={sectionSubheadClass}>
                    Cargo Details & Route
                  </span>
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className={fieldLabelClass}>
                        Cargo Mode
                      </label>
                      <NativeSelect
                        value={enquiryType}
                        onChange={(e) => setEnquiryType(e.target.value as any)}
                        className="w-full"
                      >
                        <option value="Sea">Sea Enquiry</option>
                        <option value="Air">Air Enquiry</option>
                      </NativeSelect>
                    </div>
                    <div>
                      <label className={fieldLabelClass}>
                        Commodity
                      </label>
                      <input
                        type="text"
                        value={commodity}
                        onChange={(e) => setCommodity(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelClass}>
                        Weight / Packages
                      </label>
                      <input
                        type="text"
                        value={weight}
                        onChange={(e) => setWeight(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {enquiryType === "Sea" ? (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className={fieldLabelClass}>
                          POL (Port of Loading)
                        </label>
                        <input
                          type="text"
                          value={pol}
                          onChange={(e) => setPol(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className={fieldLabelClass}>
                          POD (Port of Discharge)
                        </label>
                        <input
                          type="text"
                          value={pod}
                          onChange={(e) => setPod(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                          AOL (Airport of Loading)
                        </label>
                        <input
                          type="text"
                          value={aol}
                          onChange={(e) => setAol(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                          AOD (Airport of Discharge)
                        </label>
                        <input
                          type="text"
                          value={aod}
                          onChange={(e) => setAod(e.target.value)}
                          className={inputClass}
                        />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className={fieldLabelClass}>
                        Incoterm
                      </label>
                      <input
                        type="text"
                        value={incoterm}
                        onChange={(e) => setIncoterm(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelClass}>
                        Shipment Planning
                      </label>
                      <input
                        type="text"
                        value={planning}
                        onChange={(e) => setPlanning(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelClass}>
                        Purpose of Cargo
                      </label>
                      <input
                        type="text"
                        value={purpose}
                        onChange={(e) => setPurpose(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-3 border-t border-slate-200/90 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsEditingCargoDetails(false)}
                    className={secondaryBtnClass}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={primaryBtnClass}
                  >
                    <Save className="size-3.5" />
                    <span>{isSubmitting ? "Saving..." : "Save Details"}</span>
                  </button>
                </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 lg:grid-cols-2 xl:grid-cols-3">
                <div className="space-y-1">
                  <span className={readLabelClass}>
                    Client Name
                  </span>
                  <span className={readValueClass}>
                    {clientName}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className={readLabelClass}>
                    Company
                  </span>
                  <span className={readValueClass}>
                    {company || "Direct Client"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className={readLabelClass}>
                    Email
                  </span>
                  <span className="block pl-1 text-base font-normal text-slate-800 dark:text-slate-100">
                    {email || "Not Specified"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className={readLabelClass}>
                    Phone Number
                  </span>
                  <span className="block pl-1 text-base font-normal text-slate-800 dark:text-slate-100">
                    {phone || "Not Specified"}
                  </span>
                </div>
                <div className="space-y-1">
                  <span className={readLabelClass}>
                    Mobile Number
                  </span>
                  <span className="block pl-1 text-base font-normal text-slate-800 dark:text-slate-100">
                    {mobile || "Not Specified"}
                  </span>
                </div>

                <div className="border-t border-slate-200/90 dark:border-slate-800 pt-4 lg:col-span-2 xl:col-span-3">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                  <div className="space-y-1">
                    <span className={readLabelClass}>
                      Cargo Mode
                    </span>
                    <span className={readValueClass}>
                      {enquiryType}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className={readLabelClass}>
                      Commodity
                    </span>
                    <span className="block pl-1 text-slate-800 dark:text-slate-100 font-normal">
                      {commodity || "Not Specified"} •{" "}
                      {weight || "Not Specified"}
                    </span>
                  </div>

                  {enquiryType === "Sea" ? (
                    <div className="space-y-1 md:col-span-2 xl:col-span-2">
                      <span className="text-[11px] font-normal text-(--frappe-primary) uppercase tracking-wider block font-mono">
                        Routing (Sea POL ➔ POD)
                      </span>
                      <span className="block pl-1 text-slate-800 dark:text-slate-100 font-normal text-sm">
                        {pol || "N/A"} ➔ {pod || "N/A"}
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-1 md:col-span-2 xl:col-span-2">
                      <span className="text-[11px] font-normal text-(--frappe-primary) uppercase tracking-wider block font-mono">
                        Routing (Air AOL ➔ AOD)
                      </span>
                      <span className="block pl-1 text-slate-800 dark:text-slate-100 font-normal text-sm">
                        {aol || "N/A"} ➔ {aod || "N/A"}
                      </span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <span className={readLabelClass}>
                      Shipment Planning
                    </span>
                    <span className="block pl-1 text-base font-normal text-slate-800 dark:text-slate-100">
                      {planning}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className={readLabelClass}>
                      Purpose of Cargo
                    </span>
                    <span className="block pl-1 text-base font-normal text-slate-800 dark:text-slate-100">
                      {purpose}
                    </span>
                  </div>
                </div>
              </div>
            </div>
        )}
      </div>

      {/* Perishable Cargo Card (displays always if lead.isPerishable is true, or provides toggle) */}
      {lead.isPerishable && (
        <div className="rounded-xl border border-amber-300/40 dark:border-amber-900 bg-white dark:bg-slate-900 p-6">
          <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200/90 dark:border-slate-800 pb-3 mb-2">
                <div className="flex items-center gap-3">
                  <span className="size-8 rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary) flex items-center justify-center text-base">
                    ❄️
                  </span>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Perishable Cargo Parameters
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingPerishables(!isEditingPerishables)}
                  className={compactSecondaryBtnClass}
                >
                  {isEditingPerishables ? (
                    <X className="size-3.5" />
                  ) : (
                    <Edit2 className="size-3.5" />
                  )}
                  <span>
                    {isEditingPerishables ? "Cancel" : "Edit Parameters"}
                  </span>
                </button>
              </div>

              {isEditingPerishables ? (
                <form onSubmit={handleSavePerishables} className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className={fieldLabelClass}>
                        Cargo Category
                      </label>
                      <NativeSelect
                        value={perishableType}
                        onChange={(e) => setPerishableType(e.target.value)}
                        className="w-full"
                      >
                        <option value="Fruit/Vegetables">
                          Fruit & Vegetables
                        </option>
                        <option value="Meat/Poultry">Meat & Poultry</option>
                        <option value="Seafood">Fresh Seafood</option>
                        <option value="Pharmaceuticals">
                          Pharmaceuticals / Medicine
                        </option>
                        <option value="Chemicals">
                          Temperature-sensitive Chemicals
                        </option>
                        <option value="Dairy">Dairy Products</option>
                      </NativeSelect>
                    </div>
                    <div>
                      <label className={fieldLabelClass}>
                        Required Temp (°C)
                      </label>
                      <input
                        type="text"
                        value={temperature}
                        onChange={(e) => setTemperature(e.target.value)}
                        placeholder="e.g. 2 to 8"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={fieldLabelClass}>
                        Humidity Control (%)
                      </label>
                      <input
                        type="text"
                        value={humidity}
                        onChange={(e) => setHumidity(e.target.value)}
                        placeholder="e.g. 85%"
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                      Special Handling Remarks / Ventilation
                    </label>
                    <textarea
                      rows={2}
                      value={perishableRemarks}
                      onChange={(e) => setPerishableRemarks(e.target.value)}
                      placeholder="Specify container ventilation settings, pre-cooling requirements, or emergency instructions..."
                      className={`${inputClass} placeholder:text-slate-400 dark:placeholder:text-slate-500`}
                    />
                  </div>
                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => setIsEditingPerishables(false)}
                      className={secondaryBtnClass}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className={primaryBtnClass}
                    >
                      <Save className="size-3.5" />
                      <span>
                        {isSubmitting ? "Saving..." : "Save Parameters"}
                      </span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="space-y-1">
                    <span className={readLabelClass}>
                      Cargo Category
                    </span>
                    <span className="text-slate-800 dark:text-slate-100 font-normal">
                      {perishableType}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className={readLabelClass}>
                      Operating Temp
                    </span>
                    <span className="text-(--frappe-primary) font-normal block font-mono">
                      {temperature || "Ambient"} °C
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className={readLabelClass}>
                      Humidity Target
                    </span>
                    <span className="text-slate-800 dark:text-slate-100 font-normal block font-mono">
                      {humidity || "N/A"}
                    </span>
                  </div>
                  <div className="col-span-3 border-t border-slate-200/90 dark:border-slate-800 pt-3 mt-1 space-y-1">
                    <span className={readLabelClass}>
                      Ventilation & Airflow Remarks
                    </span>
                    <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg border border-slate-200/80 dark:border-slate-800 leading-relaxed italic">
                      {perishableRemarks ||
                        "No special handling instructions logged."}
                    </p>
                  </div>
                </div>
              )}
          </div>
        </div>
      )}

      {false && (
        <div className={`${cardClass} p-6 space-y-4`}>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Automation checks
            </span>
            <h3 className="mt-1 text-base font-semibold text-slate-800 dark:text-slate-100">
              Inbound email rate parser and simulator
            </h3>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
              Verify automatic pricing extraction by pasting pricing feedback or simulating agent inbound email replies.
            </p>
          </div>

            {/* Paste box tool */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold text-(--frappe-primary) uppercase tracking-wide block font-mono">
                1. Direct Text Paste Parser (Test Regex)
              </span>
              <div className="space-y-2">
                <textarea
                  rows={3}
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  placeholder="Paste raw quote email text here. E.g., 'Ocean Freight: 1500 USD, CFS Charges: 4000 INR...'"
                  className={`${inputClass} py-2 placeholder:text-slate-400 dark:placeholder:text-slate-500`}
                />
                <button
                  type="button"
                  onClick={handleParsePasteText}
                  disabled={isParsingPaste || !pasteText.trim()}
                  className={secondaryBtnClass}
                >
                  {isParsingPaste ? "Extracting..." : "Parse Text & Test"}
                </button>
              </div>
            </div>

            {/* Simulation form */}
            <div className="space-y-3 border-t border-slate-200/90 dark:border-slate-800 pt-3">
              <span className="text-[10px] font-bold text-(--frappe-primary) uppercase tracking-wide block font-mono">
                2. Simulate Inbound Agent Reply Email (Database Update)
              </span>
              <form
                onSubmit={handleSimulateEmail}
                className="space-y-3 bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                      From Address
                    </label>
                    <input
                      type="text"
                      required
                      value={simFromEmail}
                      onChange={(e) => setSimFromEmail(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                      Email Subject Line (Ref Required)
                    </label>
                    <input
                      type="text"
                      required
                      value={simSubject}
                      onChange={(e) => setSimSubject(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                    Email Body Content
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={simBody}
                    onChange={(e) => setSimBody(e.target.value)}
                    className={`${inputClass} font-mono leading-relaxed`}
                  />
                </div>
                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={isSimulatingEmail}
                    className={primaryBtnClass}
                  >
                    <Mail className="size-3.5" />
                    <span>
                      {isSimulatingEmail
                        ? "Processing Simulation..."
                        : "Trigger Simulation"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
        </div>
      )}

      <div className={`${cardClass} p-6 space-y-4`}>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Shared context
          </span>
          <h3 className="mt-1 text-base font-semibold text-slate-800 dark:text-slate-100">
            Notes, activity, audit, and calls
          </h3>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
            Keep notes, tasks, audit history, time, and calls in one familiar detail workspace.
          </p>
        </div>

        <div className="grid gap-4 min-w-0">
          <div className="grid gap-3 border-b border-slate-200/90 dark:border-slate-800 pb-3">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-3 py-1.5">
              <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
                Context
              </span>
              <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                {activeSharedContext.label}
              </strong>
            </div>
            <div className="flex flex-wrap gap-2" role="tablist">
              {sharedContextTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  role="tab"
                  aria-selected={activeTab === tab.key}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === tab.key
                      ? "bg-(--frappe-primary) text-white"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count !== null ? (
                    <small
                      className={`inline-flex min-w-[1.15rem] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        activeTab === tab.key
                          ? "bg-white/20 text-white"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {tab.count}
                    </small>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3 text-xs">
              {activeTab === "OVERVIEW" && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 p-3.5 space-y-2">
                    <span className="font-normal text-slate-800 dark:text-slate-100 block uppercase tracking-wider">
                      Enquiry Logging Details
                    </span>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed">
                      This enquiry record was qualified on{" "}
                      {new Date(lead.updatedAt).toLocaleDateString("en-IN")}.
                      Standard validation rules apply before quoting.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-slate-500 dark:text-slate-400">
                    <div>
                      <span className="font-normal text-slate-500 dark:text-slate-400 block uppercase text-[9px]">
                        Source
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {lead.source || "Direct"}
                      </span>
                    </div>
                    <div>
                      <span className="font-normal text-slate-500 dark:text-slate-400 block uppercase text-[9px]">
                        Qualified At
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {new Date(lead.updatedAt).toLocaleDateString("en-IN")}
                      </span>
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

              {activeTab === "TIMELINE" && <TimelinePanel events={timeline} />}

              {/* ── TIME TRACKER TAB ── */}
              {activeTab === "TIME_TRACKER" && (
                <div className="space-y-3">
                  {workTimeLogs.length === 0 ? (
                    <p className="text-slate-500 dark:text-slate-400 italic py-4 text-center">
                      No time logs recorded for this enquiry yet.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {workTimeLogs.map((log: any, i: number) => (
                        <div
                          key={log.id || i}
                          className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-lg border border-slate-200/80 dark:border-slate-800 flex items-start justify-between"
                        >
                          <div>
                            <span className="text-slate-800 dark:text-slate-100 font-bold text-xs">
                              {log.user?.name || "Unknown"}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 text-[10px] ml-2">
                              {log.activityType || "General"}
                            </span>
                            {log.description && (
                              <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-1">
                                {log.description}
                              </p>
                            )}
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-(--frappe-primary) font-bold font-mono text-sm">
                              {log.durationHours}h
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 text-[10px] block">
                              {new Date(log.loggedAt).toLocaleDateString(
                                "en-IN",
                              )}
                            </span>
                          </div>
                        </div>
                      ))}
                      <div className="text-right pt-2 border-t border-slate-200/90 dark:border-slate-800">
                        <span className="text-slate-500 dark:text-slate-400 text-[10px] uppercase font-bold">
                          Total:{" "}
                        </span>
                        <span className="text-slate-800 dark:text-slate-100 font-bold font-mono">
                          {workTimeLogs
                            .reduce(
                              (sum: number, l: any) =>
                                sum + (l.durationHours || 0),
                              0,
                            )
                            .toFixed(1)}
                          h
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── CALLS TAB ── */}
              {activeTab === "CALLS" && (
                <div className="space-y-3">
                  {localCalls.length === 0 ? (
                    <p className="text-slate-500 dark:text-slate-400 italic py-4 text-center">
                      No call recordings for this enquiry yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {/* Call attempt list */}
                      {localCalls.map((call: any, idx: number) => {
                        const recording = call.recordings?.[0];
                        const transcript = recording?.transcript;
                        const isExpanded = selectedCallIndex === idx;

                        return (
                          <div
                            key={call.id}
                            className="rounded-lg border border-slate-200/90 dark:border-slate-800 overflow-hidden"
                          >
                            {/* Call header */}
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedCallIndex(isExpanded ? null : idx)
                              }
                              className="w-full p-3 bg-slate-50 dark:bg-slate-800/40 flex items-center justify-between text-left hover:bg-slate-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                <span className="size-8 rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary) flex items-center justify-center text-xs">
                                  📞
                                </span>
                                <div>
                                  <span className="text-slate-800 dark:text-slate-100 font-bold text-xs block">
                                    {call.salesperson?.name || "Salesperson"}
                                  </span>
                                  <span className="text-slate-500 dark:text-slate-400 text-[10px]">
                                    {call.customerPhone} •{" "}
                                    {new Date(
                                      call.callStartedAt,
                                    ).toLocaleString("en-IN")}
                                  </span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                {call.durationSeconds && (
                                  <span className="text-(--frappe-primary) font-mono font-bold text-xs">
                                    {Math.floor(call.durationSeconds / 60)}:
                                    {String(call.durationSeconds % 60).padStart(
                                      2,
                                      "0",
                                    )}
                                  </span>
                                )}
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                    call.status === "COMPLETED" ||
                                    recording?.uploadStatus === "UPLOADED"
                                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                                      : recording?.uploadStatus === "UPLOADING"
                                        ? "bg-(--frappe-primary-soft) text-(--frappe-primary)"
                                        : recording?.uploadStatus ===
                                            "CANCELLED"
                                          ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
                                          : recording?.uploadStatus === "FAILED"
                                            ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400"
                                            : call.status === "PENDING"
                                              ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
                                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                                  }`}
                                >
                                  {recording?.uploadStatus === "UPLOADED"
                                    ? "COMPLETED"
                                    : recording?.uploadStatus === "UPLOADING"
                                      ? "UPLOADING"
                                      : recording?.uploadStatus === "CANCELLED"
                                        ? "CANCELLED"
                                        : recording?.uploadStatus === "FAILED"
                                          ? "FAILED"
                                          : call.status}
                                </span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  {isExpanded ? "▲" : "▼"}
                                </span>
                              </div>
                            </button>

                            {/* Expanded: recording + transcript */}
                            {isExpanded && (
                              <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200/90 dark:border-slate-800 space-y-3">
                                {recording ? (
                                  <>
                                    {/* Audio player */}
                                    <div className="space-y-2 p-2 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200/90 dark:border-slate-800">
                                      <div className="flex items-center justify-between gap-3 min-w-0">
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                          <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 uppercase shrink-0">
                                            Recording:
                                          </span>
                                          <span
                                            className="text-slate-500 dark:text-slate-400 text-[11px] truncate"
                                            title={recording.fileName}
                                          >
                                            {recording.fileName}
                                          </span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                          <span
                                            className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase ${
                                              recording.uploadStatus ===
                                              "UPLOADED"
                                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
                                                : recording.uploadStatus ===
                                                    "UPLOADING"
                                                  ? "bg-(--frappe-primary-soft) text-(--frappe-primary) animate-pulse"
                                                  : recording.uploadStatus ===
                                                      "CANCELLED"
                                                    ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400"
                                                    : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400"
                                            }`}
                                          >
                                            {recording.uploadStatus ===
                                            "UPLOADED"
                                              ? "UPLOADED SUCCESSFULLY"
                                              : recording.uploadStatus}
                                          </span>
                                          {recording.uploadStatus ===
                                            "UPLOADED" && (
                                            <a
                                              href={`/api/crm/recordings/${recording.id}/download`}
                                              className="text-[10px] text-(--frappe-primary) font-bold uppercase hover:underline transition-all cursor-pointer"
                                              title="Download recording"
                                            >
                                              Download
                                            </a>
                                          )}
                                        </div>
                                      </div>

                                      {/* Audio playback component */}
                                      {recording.uploadStatus ===
                                        "UPLOADED" && (
                                        <audio
                                          src={`/api/crm/recordings/${recording.id}/playback`}
                                          controls
                                          className="w-full h-9 rounded-lg mt-1"
                                        />
                                      )}

                                      {/* Live Upload Progress Bar */}
                                      {recording.uploadStatus ===
                                        "UPLOADING" && (
                                        <div className="space-y-1">
                                          <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full overflow-hidden">
                                            <div
                                              className="bg-(--frappe-primary) h-1.5 rounded-full transition-all duration-300"
                                              style={{
                                                width: `${recording.uploadProgress || 0}%`,
                                              }}
                                            />
                                          </div>
                                          <div className="flex justify-between text-[9px] text-(--frappe-primary) font-mono">
                                            <span>
                                              Uploading from mobile...
                                            </span>
                                            <span>
                                              {recording.uploadProgress || 0}%
                                            </span>
                                          </div>
                                        </div>
                                      )}

                                      {/* Error or Cancelled Notice */}
                                      {(recording.uploadStatus === "FAILED" ||
                                        recording.uploadStatus ===
                                          "CANCELLED") && (
                                        <div
                                          className={`text-[10px] p-2 rounded border space-y-1 ${
                                            recording.uploadStatus ===
                                            "CANCELLED"
                                              ? "text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-900"
                                              : "text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-900"
                                          }`}
                                        >
                                          <span className="font-bold uppercase text-[9px] block">
                                            {recording.uploadStatus ===
                                            "CANCELLED"
                                              ? "Upload Cancelled:"
                                              : "Upload Failure:"}
                                          </span>
                                          <p>
                                            {recording.errorMessage ||
                                              (recording.uploadStatus ===
                                              "CANCELLED"
                                                ? "The upload was cancelled by the user."
                                                : "The upload has failed.")}
                                          </p>
                                        </div>
                                      )}
                                    </div>

                                    {/* Transcript sub-tabs */}
                                    <div className="flex gap-3 border-b border-slate-200/90 dark:border-slate-800 pb-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setCallSubTab("TRANSCRIPT")
                                        }
                                        className={`text-[10px] font-bold uppercase tracking-wider pb-1 border-b-2 cursor-pointer transition-colors ${
                                          callSubTab === "TRANSCRIPT"
                                            ? "border-(--frappe-primary) text-slate-800 dark:text-slate-100"
                                            : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                        }`}
                                      >
                                        AI Transcript
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setCallSubTab("SUMMARY")}
                                        className={`text-[10px] font-bold uppercase tracking-wider pb-1 border-b-2 cursor-pointer transition-colors ${
                                          callSubTab === "SUMMARY"
                                            ? "border-(--frappe-primary) text-slate-800 dark:text-slate-100"
                                            : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                                        }`}
                                      >
                                        AI Summary
                                      </button>
                                    </div>

                                    {callSubTab === "TRANSCRIPT" && (
                                      <div>
                                        {transcript ? (
                                          <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/90 dark:border-slate-800 max-h-[200px] overflow-y-auto whitespace-pre-line leading-relaxed text-slate-500 dark:text-slate-400 text-[11px]">
                                            {transcript.transcriptText}
                                          </div>
                                        ) : (
                                          <p className="text-slate-500 dark:text-slate-400 italic text-[11px]">
                                            Transcription{" "}
                                            {recording.transcriptionStatus?.toLowerCase() ||
                                              "pending"}
                                            ...
                                          </p>
                                        )}
                                      </div>
                                    )}

                                    {callSubTab === "SUMMARY" && (
                                      <div>
                                        {transcript ? (
                                          <div className="space-y-2">
                                            <div>
                                              <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                                                AI Summary
                                              </span>
                                              <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-1 leading-normal">
                                                {transcript.summary}
                                              </p>
                                            </div>
                                            <div>
                                              <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                                                Objections
                                              </span>
                                              <p
                                                className={`text-[11px] mt-1 font-bold ${transcript.objections === "None" ? "text-emerald-600 dark:text-emerald-400" : "text-(--frappe-primary)"}`}
                                              >
                                                {transcript.objections}
                                              </p>
                                            </div>
                                            <div>
                                              <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                                                Follow-up Actions
                                              </span>
                                              <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-1">
                                                {transcript.followUpActions}
                                              </p>
                                            </div>
                                            <div className="flex gap-4">
                                              <div>
                                                <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                                                  Sentiment
                                                </span>
                                                <span
                                                  className={`inline-block mt-1 font-extrabold uppercase text-[10px] px-2 py-0.5 rounded ${
                                                    transcript.sentiment ===
                                                    "POSITIVE"
                                                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-900"
                                                      : transcript.sentiment ===
                                                          "NEGATIVE"
                                                        ? "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-300 dark:border-rose-900"
                                                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/90 dark:border-slate-700"
                                                  }`}
                                                >
                                                  {transcript.sentiment}
                                                </span>
                                              </div>
                                              <div>
                                                <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[9px] block">
                                                  Quality Score
                                                </span>
                                                <span className="text-slate-800 dark:text-slate-100 mt-1 font-extrabold text-[13px] block font-mono">
                                                  {transcript.qualityScore}%
                                                </span>
                                              </div>
                                            </div>
                                          </div>
                                        ) : (
                                          <p className="text-slate-500 dark:text-slate-400 italic text-[11px]">
                                            AI analysis pending transcription.
                                          </p>
                                        )}
                                      </div>
                                    )}
                                  </>
                                ) : (
                                  <p className="text-slate-500 dark:text-slate-400 italic text-[11px]">
                                    No recording uploaded for this call attempt.
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
          </div>
        </div>
      </div>

      <div className={`${cardClass} p-6 space-y-4`}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              Commercial worksheet
            </span>
            <h3 className="mt-1 text-base font-semibold text-slate-800 dark:text-slate-100">
              Commercial workflow
            </h3>
            <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
              The worksheet now unlocks stage by stage so users see only the next action instead of the whole process at once.
            </p>
          </div>
          <StatusPill tone="accent">Worksheet calculator</StatusPill>
        </div>
        <ServiceRateWorkflowPanel lead={lead} serviceType={serviceType} />
      </div>
    </div>
  );
}
