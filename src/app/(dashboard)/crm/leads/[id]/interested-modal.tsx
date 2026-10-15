"use client";

import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

import React, { useState, useRef, useEffect } from "react";
import { toast } from "@/modules/notifications/client";
import { updateLeadStatusAction } from "@/modules/crm/actions";
import { Ship, Plane, X } from "lucide-react";

interface InterestedModalProps {
  leadId: string;
  lead: any;
  onClose: () => void;
  onSuccess: () => void;
}

const fieldClass =
  "w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-600";
const requiredFieldClass =
  "w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-600";
const microLabelClass =
  "block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1";

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-4.5 w-8 items-center rounded-full transition-colors shrink-0 ${
        checked ? "bg-indigo-600" : "bg-slate-200 dark:bg-slate-700"
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-3.5 w-3.5 rounded-full bg-white border border-slate-300 dark:border-slate-500 transition-transform ${
          checked ? "translate-x-full border-white" : ""
        }`}
      />
    </button>
  );
}

export function InterestedModal({
  leadId,
  lead,
  onClose,
  onSuccess,
}: InterestedModalProps) {
  type ServiceScope =
    | "BOTH_FREIGHT_AND_CLEARANCE"
    | "ONLY_FREIGHT"
    | "ONLY_CLEARANCE";

  const [activeTab, setActiveTab] = useState<"Sea" | "Air">("Sea");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serviceScope, setServiceScope] =
    useState<ServiceScope>("BOTH_FREIGHT_AND_CLEARANCE");
  const [isPerishable, setIsPerishable] = useState(false);
  const [isFutureFollowUp, setIsFutureFollowUp] = useState(false);
  const [followUpReminderDate, setFollowUpReminderDate] = useState("");

  // Sea Enquiry States
  const [seaType, setSeaType] = useState<"Import" | "Export">("Import");
  const [seaLclFcl, setSeaLclFcl] = useState<"LCL" | "FCL">("LCL");
  const [pol, setPol] = useState("");
  const [pod, setPod] = useState("");
  const [seaCommodity, setSeaCommodity] = useState("");
  const [seaWeight, setSeaWeight] = useState("");
  const [seaCbm, setSeaCbm] = useState(""); // CBM field for LCL rates calculation
  const [seaDimensions, setSeaDimensions] = useState("");
  const [seaPackages, setSeaPackages] = useState("");
  const [seaIncoterm, setSeaIncoterm] = useState("FOB");
  const [seaClientName, setSeaClientName] = useState(
    `${lead.firstName || ""} ${lead.lastName || ""}`.trim(),
  );
  const [seaBusinessName, setSeaBusinessName] = useState(lead.company || "");
  const [seaLocation, setSeaLocation] = useState(lead.city || "");
  const [seaShipmentPlanning, setSeaShipmentPlanning] = useState("30 days");
  const [seaShipmentsDone, setSeaShipmentsDone] = useState<"Yes" | "No">("Yes");
  const [seaPurpose, setSeaPurpose] = useState("Commercial");

  // Air Enquiry States
  const [airType, setAirType] = useState<"Import" | "Export">("Import");
  const [aol, setAol] = useState("");
  const [aod, setAod] = useState("");
  const [airCommodity, setAirCommodity] = useState("");
  const [airWeight, setAirWeight] = useState("");
  const [airWeightUnit, setAirWeightUnit] = useState("KG");
  const [airDimensions, setAirDimensions] = useState("");
  const [airDimensionsUnit, setAirDimensionsUnit] = useState("Cm");
  const [airPackages, setAirPackages] = useState("");
  const [airPackagesUnit, setAirPackagesUnit] = useState("PKG");
  const [airIncoterm, setAirIncoterm] = useState("EXW");
  const [airClientName, setAirClientName] = useState(
    `${lead.firstName || ""} ${lead.lastName || ""}`.trim(),
  );
  const [airBusinessName, setAirBusinessName] = useState(lead.company || "");
  const [airLocation, setAirLocation] = useState(lead.city || "");
  const [airShipmentPlanning, setAirShipmentPlanning] = useState("30 days");
  const [airShipmentsDone, setAirShipmentsDone] = useState<"Yes" | "No">("Yes");
  const [airPurpose, setAirPurpose] = useState("Commercial");
  const [changeRemarks, setChangeRemarks] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [changeRemarks]);

  const handleFillDemo = () => {
    if (activeTab === "Sea") {
      setPol("Shanghai, China");
      setPod("Chennai, India");
      setSeaCommodity("Automotive Parts");
      setSeaWeight("1500 KG");
      setSeaCbm("2.5");
      setSeaDimensions("20FT General");
      setSeaPackages("12 boxes");
      setSeaIncoterm("FOB");
      setSeaLocation("Chennai Port");
      setSeaShipmentPlanning("30 days");
      setSeaShipmentsDone("Yes");
      setSeaPurpose("Commercial Manufacturing");
      setServiceScope("BOTH_FREIGHT_AND_CLEARANCE");
      toast.success("Sea enquiry demo data filled!");
    } else {
      setAol("London Heathrow (LHR)");
      setAod("Chennai International (MAA)");
      setAirType("Export");
      setAirCommodity("Electronic Components");
      setAirWeight("250");
      setAirWeightUnit("KG");
      setAirDimensions("120x80x80");
      setAirDimensionsUnit("Cm");
      setAirPackages("3");
      setAirPackagesUnit("pallet");
      setAirIncoterm("EXW");
      setAirLocation("Chennai Air Cargo");
      setAirShipmentPlanning("7 days");
      setAirShipmentsDone("Yes");
      setAirPurpose("Retail Distribution");
      setServiceScope("BOTH_FREIGHT_AND_CLEARANCE");
      toast.success("Air enquiry demo data filled!");
    }
  };

  const incotermOptions = [
    "EXW",
    "FOB",
    "CIF",
    "CFR",
    "DDP",
    "DAP",
    "FCA",
    "CPT",
    "CIP",
  ];
  const planningOptions = ["7 days", "15 days", "30 days", "45 days +"];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if ((isPerishable || isFutureFollowUp) && !changeRemarks.trim()) {
      toast.error(
        "Call remarks are required when Perishable Cargo or Future Follow Up is toggled.",
      );
      setIsSubmitting(false);
      return;
    }

    if (isFutureFollowUp && !followUpReminderDate) {
      toast.error("Follow up reminder date is required.");
      setIsSubmitting(false);
      return;
    }

    let payload: any = {};
    if (activeTab === "Sea") {
      payload = {
        type: "Sea",
        seaType,
        seaLclFcl,
        pol: pol || "Not Specified",
        pod: pod || "Not Specified",
        commodity: seaCommodity || "Not Specified",
        weight: seaWeight || "Not Specified",
        dimensions:
          seaLclFcl === "LCL"
            ? seaDimensions || "Not Specified"
            : undefined,
        cbm: seaLclFcl === "LCL" ? parseFloat(seaCbm) || 0 : undefined,
        containerType: seaDimensions || "Not Specified",
        containerCount: seaPackages || "Not Specified",
        incoterm: seaIncoterm,
        clientName: seaClientName,
        businessName: seaBusinessName,
        location: seaLocation,
        shipmentPlanning: seaShipmentPlanning,
        shipmentsDoneBefore: seaShipmentsDone,
        purpose: seaPurpose,
        serviceScope,
        rates: {
          oceanFreight: 0,
          cfsCharges: 0,
          customsClearance: 0,
          blCharges: 0,
          vgmCharges: 0,
          lclCharges: 0,
          doCharges: 0,
          cfsCustoms: 0,
        },
      };
    } else {
      payload = {
        type: "Air",
        airType,
        aol: aol || "Not Specified",
        aod: aod || "Not Specified",
        commodity: airCommodity || "Not Specified",
        weight: airWeight ? `${airWeight} ${airWeightUnit}` : "Not Specified",
        dimensions: airDimensions
          ? `${airDimensions} ${airDimensionsUnit}`
          : "Not Specified",
        packages: airPackages
          ? `${airPackages} ${airPackagesUnit}`
          : "Not Specified",
        incoterm: airIncoterm,
        clientName: airClientName,
        businessName: airBusinessName,
        location: airLocation,
        shipmentPlanning: airShipmentPlanning,
        shipmentsDoneBefore: airShipmentsDone,
        purpose: airPurpose,
        serviceScope,
        rates: {
          airFreight: 0,
          handlingCharges: 0,
          customsClearance: 0,
          awbCharges: 0,
          deliveryCharges: 0,
        },
      };
    }

    const res = await updateLeadStatusAction(leadId, "INTERESTED", {
      enquiry: payload,
      remarks: changeRemarks,
      isPerishable,
      isFutureFollowUp,
      followUpReminderDate: isFutureFollowUp ? followUpReminderDate : null,
    });
    setIsSubmitting(false);

    if (res.ok) {
      toast.success("Enquiry details saved successfully!");
      onSuccess();
    } else {
      toast.error(res.error || "Failed to update lead status");
    }
  };

  const remarksRequired =
    lead.status === "NOT_PICKED" ||
    lead.status === "NOT_REACHABLE" ||
    isPerishable ||
    isFutureFollowUp;

  return (
    <WorkspaceDialogLayer
      open
      onClose={onClose}
      size="workspace"
      labelledBy="interested-modal-title"
    >
      <div className="w-full bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <h2
              id="interested-modal-title"
              className="text-xl font-bold text-slate-900 dark:text-slate-100"
            >
              In-Call Enquiry Form
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Capture the enquiry details discussed during the call and
              convert the lead into an active enquiry.
            </p>
          </div>
          {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 dark:text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <X size={17} />
          </button>
        </div>

        <form
          id="interested-enquiry-form"
          onSubmit={handleSave}
          className="flex flex-col flex-1 overflow-hidden"
        >
          {/* Modal Navigation Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-6 py-4 shrink-0">
            {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
            <button
              type="button"
              onClick={() => setActiveTab("Sea")}
              className={`flex items-center justify-center gap-2 min-w-[220px] px-8 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeTab === "Sea"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Ship className="size-4" />
              <span>Sea Enquiry</span>
            </button>
            {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
            <button
              type="button"
              onClick={() => setActiveTab("Air")}
              className={`flex items-center justify-center gap-2 min-w-[220px] px-8 py-2 rounded-xl text-sm font-semibold transition-all ${
                activeTab === "Air"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Plane className="size-4" />
              <span>Air Enquiry</span>
            </button>
          </div>

          <div className="overflow-y-auto flex-1 px-6 py-5">
            <div className="space-y-5">
              <div className="space-y-3 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4">
                <div className="space-y-1">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
                    Scope of Work
                  </span>
                  <span className="block text-[9px] text-slate-500 dark:text-slate-400">
                    Choose whether the customer needs freight, clearance, or
                    both.
                  </span>
                </div>
                <div className="flex flex-wrap gap-3">
                  {(
                    [
                      {
                        key: "BOTH_FREIGHT_AND_CLEARANCE",
                        label: "Both Freight and Clearance",
                        width: "min-w-[220px]",
                      },
                      {
                        key: "ONLY_FREIGHT",
                        label: "Only Freight",
                        width: "min-w-[180px]",
                      },
                      {
                        key: "ONLY_CLEARANCE",
                        label: "Only Clearance",
                        width: "min-w-[180px]",
                      },
                    ] as const
                  ).map((opt) => (
                    // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setServiceScope(opt.key)}
                      className={`flex items-center justify-center gap-2 ${opt.width} px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                        serviceScope === opt.key
                          ? "bg-indigo-600 text-white shadow-sm"
                          : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles Panel */}
              <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 p-4 md:grid-cols-2">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider block">
                      Perishable Cargo
                    </span>
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">
                      Marks cargo as perishable (remarks mandatory)
                    </span>
                  </div>
                  <ToggleSwitch
                    checked={isPerishable}
                    label="Toggle perishable cargo"
                    onChange={(checked) => {
                      setIsPerishable(checked);
                      if (checked) setIsFutureFollowUp(false);
                    }}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider block">
                      Future Follow Up
                    </span>
                    <span className="text-[9px] text-slate-500 dark:text-slate-400 block">
                      Schedule a call reminder (date required)
                    </span>
                  </div>
                  <ToggleSwitch
                    checked={isFutureFollowUp}
                    label="Toggle future follow up"
                    onChange={(checked) => {
                      setIsFutureFollowUp(checked);
                      if (checked) setIsPerishable(false);
                    }}
                  />
                </div>
              </div>

              {isFutureFollowUp && (
                <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-800 space-y-2 animate-in fade-in duration-200 mb-2">
                  <label className={microLabelClass}>
                    Reminder Date & Time *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={followUpReminderDate}
                    onChange={(e) => setFollowUpReminderDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-indigo-300 dark:border-indigo-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}

              {activeTab === "Sea" ? (
                // SEA ENQUIRY FORM FIELDS
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className={microLabelClass}>Direction</label>
                      <select
                        value={seaType}
                        onChange={(e) => setSeaType(e.target.value as any)}
                        className={fieldClass}
                      >
                        <option value="Import">Import</option>
                        <option value="Export">Export</option>
                      </select>
                    </div>
                    <div>
                      <label className={microLabelClass}>Load Type</label>
                      <select
                        value={seaLclFcl}
                        onChange={(e) => setSeaLclFcl(e.target.value as any)}
                        className={fieldClass}
                      >
                        <option value="LCL">
                          LCL (Less than Container Load)
                        </option>
                        <option value="FCL">FCL (Full Container Load)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className={microLabelClass}>
                        POL (Port of Loading){" "}
                        {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <input
                        type="text"
                        required={!isPerishable && !isFutureFollowUp}
                        placeholder="e.g. Shanghai, China"
                        value={pol}
                        onChange={(e) => setPol(e.target.value)}
                        className={requiredFieldClass}
                      />
                    </div>
                    <div>
                      <label className={microLabelClass}>
                        POD (Port of Discharge){" "}
                        {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <input
                        type="text"
                        required={!isPerishable && !isFutureFollowUp}
                        placeholder="e.g. Chennai, India"
                        value={pod}
                        onChange={(e) => setPod(e.target.value)}
                        className={requiredFieldClass}
                      />
                    </div>
                  </div>

                  <div
                    className={`grid grid-cols-1 gap-4 ${
                      seaLclFcl === "LCL" ? "md:grid-cols-4" : "md:grid-cols-3"
                    }`}
                  >
                    <div>
                      <label className={microLabelClass}>
                        Commodity {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <input
                        type="text"
                        required={!isPerishable && !isFutureFollowUp}
                        placeholder="e.g. Auto Parts"
                        value={seaCommodity}
                        onChange={(e) => setSeaCommodity(e.target.value)}
                        className={requiredFieldClass}
                      />
                    </div>
                    <div>
                      <label className={microLabelClass}>
                        Weight {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <input
                        type="text"
                        required={!isPerishable && !isFutureFollowUp}
                        placeholder="e.g. 1500 KG"
                        value={seaWeight}
                        onChange={(e) => setSeaWeight(e.target.value)}
                        className={requiredFieldClass}
                      />
                    </div>
                    {seaLclFcl === "LCL" ? (
                      <>
                        <div>
                          <label className={microLabelClass}>
                            Dimensions{" "}
                            {!isPerishable && !isFutureFollowUp && "*"}
                          </label>
                          <input
                            type="text"
                            required={!isPerishable && !isFutureFollowUp}
                            placeholder="e.g. 120x80x60 cm"
                            value={seaDimensions}
                            onChange={(e) => setSeaDimensions(e.target.value)}
                            className={requiredFieldClass}
                          />
                        </div>
                        <div>
                          <label className={microLabelClass}>
                            CBM (Volume){" "}
                            {!isPerishable && !isFutureFollowUp && "*"}
                          </label>
                          <input
                            type="number"
                            step="any"
                            required={!isPerishable && !isFutureFollowUp}
                            placeholder="e.g. 2.5"
                            value={seaCbm}
                            onChange={(e) => setSeaCbm(e.target.value)}
                            className={requiredFieldClass}
                          />
                        </div>
                      </>
                    ) : (
                      <div>
                        <label className={microLabelClass}>
                          Dimensions / Container type
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 20FT General"
                          value={seaDimensions}
                          onChange={(e) => setSeaDimensions(e.target.value)}
                          className={fieldClass}
                        />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <label className={microLabelClass}>
                        {seaLclFcl === "LCL"
                          ? "No. of Packages"
                          : "No. of Containers"}{" "}
                        {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <input
                        type="text"
                        required={!isPerishable && !isFutureFollowUp}
                        placeholder={
                          seaLclFcl === "LCL"
                            ? "e.g. 12 boxes"
                            : "e.g. 2 containers"
                        }
                        value={seaPackages}
                        onChange={(e) => setSeaPackages(e.target.value)}
                        className={requiredFieldClass}
                      />
                    </div>
                    <div>
                      <label className={microLabelClass}>Incoterm</label>
                      <select
                        value={seaIncoterm}
                        onChange={(e) => setSeaIncoterm(e.target.value)}
                        className={fieldClass}
                      >
                        {incotermOptions.map((inc) => (
                          <option key={inc} value={inc}>
                            {inc}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={microLabelClass}>
                        Location / Port of Entry
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Chennai Port"
                        value={seaLocation}
                        onChange={(e) => setSeaLocation(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className={microLabelClass}>
                        Client Actual Name
                      </label>
                      <input
                        type="text"
                        value={seaClientName}
                        onChange={(e) => setSeaClientName(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className={microLabelClass}>Business Name</label>
                      <input
                        type="text"
                        value={seaBusinessName}
                        onChange={(e) => setSeaBusinessName(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <label className={microLabelClass}>
                        Shipment Planning
                      </label>
                      <select
                        value={seaShipmentPlanning}
                        onChange={(e) =>
                          setSeaShipmentPlanning(e.target.value)
                        }
                        className={fieldClass}
                      >
                        {planningOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={microLabelClass}>
                        Shipments Done Before?
                      </label>
                      <select
                        value={seaShipmentsDone}
                        onChange={(e) =>
                          setSeaShipmentsDone(e.target.value as any)
                        }
                        className={fieldClass}
                      >
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </div>
                    <div>
                      <label className={microLabelClass}>
                        Purpose of Cargo
                      </label>
                      <input
                        type="text"
                        value={seaPurpose}
                        onChange={(e) => setSeaPurpose(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                // AIR ENQUIRY FORM FIELDS
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className={microLabelClass}>
                        AOL (Airport of Loading){" "}
                        {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <input
                        type="text"
                        required={!isPerishable && !isFutureFollowUp}
                        placeholder="e.g. London Heathrow (LHR)"
                        value={aol}
                        onChange={(e) => setAol(e.target.value)}
                        className={requiredFieldClass}
                      />
                    </div>
                    <div>
                      <label className={microLabelClass}>
                        AOD (Airport of Discharge){" "}
                        {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <input
                        type="text"
                        required={!isPerishable && !isFutureFollowUp}
                        placeholder="e.g. Chennai International (MAA)"
                        value={aod}
                        onChange={(e) => setAod(e.target.value)}
                        className={requiredFieldClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <label className={microLabelClass}>
                        Commodity {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <input
                        type="text"
                        required={!isPerishable && !isFutureFollowUp}
                        placeholder="e.g. Electronics"
                        value={airCommodity}
                        onChange={(e) => setAirCommodity(e.target.value)}
                        className={requiredFieldClass}
                      />
                    </div>
                    <div>
                      <label className={microLabelClass}>
                        Weight {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="number"
                          required={!isPerishable && !isFutureFollowUp}
                          placeholder="e.g. 250"
                          value={airWeight}
                          onChange={(e) => setAirWeight(e.target.value)}
                          className={requiredFieldClass}
                        />
                        <select
                          value={airWeightUnit}
                          onChange={(e) => setAirWeightUnit(e.target.value)}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 px-1 focus:outline-none"
                        >
                          <option value="KG">KG</option>
                          <option value="Lbs">Lbs</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className={microLabelClass}>
                        Dimensions {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          required={!isPerishable && !isFutureFollowUp}
                          placeholder="e.g. 50x50x40"
                          value={airDimensions}
                          onChange={(e) => setAirDimensions(e.target.value)}
                          className={requiredFieldClass}
                        />
                        <select
                          value={airDimensionsUnit}
                          onChange={(e) =>
                            setAirDimensionsUnit(e.target.value)
                          }
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 px-1 focus:outline-none"
                        >
                          <option value="Cm">Cm</option>
                          <option value="mm">mm</option>
                          <option value="inch">inch</option>
                          <option value="meter">meter</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <label className={microLabelClass}>
                        No. of Packages{" "}
                        {!isPerishable && !isFutureFollowUp && "*"}
                      </label>
                      <div className="flex gap-1.5">
                        <input
                          type="number"
                          required={!isPerishable && !isFutureFollowUp}
                          placeholder="e.g. 5"
                          value={airPackages}
                          onChange={(e) => setAirPackages(e.target.value)}
                          className={requiredFieldClass}
                        />
                        <select
                          value={airPackagesUnit}
                          onChange={(e) => setAirPackagesUnit(e.target.value)}
                          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-700 dark:text-slate-300 px-1 focus:outline-none"
                        >
                          <option value="PKG">PKG</option>
                          <option value="Box">Box</option>
                          <option value="pallet">pallet</option>
                          <option value="cartons">cartons</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className={microLabelClass}>Incoterm</label>
                      <select
                        value={airIncoterm}
                        onChange={(e) => setAirIncoterm(e.target.value)}
                        className={fieldClass}
                      >
                        {incotermOptions.map((inc) => (
                          <option key={inc} value={inc}>
                            {inc}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={microLabelClass}>Location</label>
                      <input
                        type="text"
                        placeholder="e.g. Chennai airport"
                        value={airLocation}
                        onChange={(e) => setAirLocation(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label className={microLabelClass}>
                        Client Actual Name
                      </label>
                      <input
                        type="text"
                        value={airClientName}
                        onChange={(e) => setAirClientName(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label className={microLabelClass}>Business Name</label>
                      <input
                        type="text"
                        value={airBusinessName}
                        onChange={(e) => setAirBusinessName(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <div>
                      <label className={microLabelClass}>
                        Shipment Planning
                      </label>
                      <select
                        value={airShipmentPlanning}
                        onChange={(e) =>
                          setAirShipmentPlanning(e.target.value)
                        }
                        className={fieldClass}
                      >
                        {planningOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={microLabelClass}>
                        Shipments Done Before?
                      </label>
                      <select
                        value={airShipmentsDone}
                        onChange={(e) =>
                          setAirShipmentsDone(e.target.value as any)
                        }
                        className={fieldClass}
                      >
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </div>
                    <div>
                      <label className={microLabelClass}>
                        Purpose of Cargo
                      </label>
                      <input
                        type="text"
                        value={airPurpose}
                        onChange={(e) => setAirPurpose(e.target.value)}
                        className={fieldClass}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Reason for status change field */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className={microLabelClass}>
                  Reason for Status Change / Call Remarks{" "}
                  {remarksRequired ? "(Required) *" : "(Optional)"}
                </label>
                <textarea
                  ref={textareaRef}
                  rows={2}
                  style={{ resize: "none", overflow: "hidden" }}
                  required={remarksRequired}
                  placeholder="Provide a brief reason for changing the status of this lead..."
                  value={changeRemarks}
                  onChange={(e) => setChangeRemarks(e.target.value)}
                  className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 dark:focus:border-indigo-600 min-h-[50px]"
                />
              </div>
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
          <button
            type="button"
            onClick={handleFillDemo}
            className="mr-auto px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold transition-all"
          >
            Fill Demo
          </button>
          {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg text-sm font-semibold transition-all"
          >
            Cancel
          </button>
          {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
          <button
            type="submit"
            form="interested-enquiry-form"
            disabled={isSubmitting}
            className="px-5 py-2 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white rounded-lg text-sm font-bold shadow-lg shadow-indigo-600/25 transition-all disabled:opacity-60"
          >
            {isSubmitting ? "Saving..." : "Save Enquiry Details"}
          </button>
        </div>
      </div>
    </WorkspaceDialogLayer>
  );
}
