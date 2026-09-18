"use client";

import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  createDirectEnquiryAction,
  createLeadAction,
  updateLeadAction,
} from "@/modules/crm/actions";
import { Save, X, Briefcase, Mail, MapPin, Tag } from "lucide-react";

interface UserOption {
  id: string;
  name: string;
}

interface LeadPerishableDetails {
  perishableType?: string | null;
  tempRequired?: string | null;
  humidityControl?: string | null;
  ventilation?: string | null;
  perishableRemarks?: string | null;
}

interface LeadFormInitialData {
  id?: string;
  firstName?: string | null;
  lastName?: string | null;
  company?: string | null;
  designation?: string | null;
  email?: string | null;
  phone?: string | null;
  mobile?: string | null;
  fax?: string | null;
  website?: string | null;
  source?: string | null;
  status?: string | null;
  rating?: string | null;
  industry?: string | null;
  annualRevenue?: number | string | null;
  ownerId?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  country?: string | null;
  description?: string | null;
  isPerishable?: boolean;
  tags?: string[];
  perishableDetails?: unknown | null;
}

interface LeadFormProps {
  initialData?: LeadFormInitialData;
  employees: UserOption[];
  customers?: Array<{
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
  }>;
  leadSources?: string[];
  mode?: "lead" | "direct-enquiry";
}

const inputClass =
  "w-full px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)";
const labelClass =
  "block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const sectionHeadingClass =
  "text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-200/90 dark:border-slate-800 pb-2";

export function LeadForm({
  initialData,
  employees,
  customers = [],
  leadSources = [],
  mode = "lead",
}: LeadFormProps) {
  const router = useRouter();
  const isEdit = !!initialData;
  const isDirectEnquiry = mode === "direct-enquiry";
  const initialPerishableDetails =
    initialData?.perishableDetails &&
    typeof initialData.perishableDetails === "object" &&
    !Array.isArray(initialData.perishableDetails)
      ? (initialData.perishableDetails as LeadPerishableDetails)
      : undefined;
  const editRecordId = initialData?.id;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastName, setLastName] = useState(initialData?.lastName || "");
  const [company, setCompany] = useState(initialData?.company || "");
  const [isPerishable, setIsPerishable] = useState(
    initialData?.isPerishable || false,
  );
  const [showPerishablesDialog, setShowPerishablesDialog] = useState(false);
  const [perishableType, setPerishableType] = useState(
    initialPerishableDetails?.perishableType || "",
  );
  const [tempRequired, setTempRequired] = useState(
    initialPerishableDetails?.tempRequired || "",
  );
  const [humidityControl, setHumidityControl] = useState(
    initialPerishableDetails?.humidityControl || "",
  );
  const [ventilation, setVentilation] = useState(
    initialPerishableDetails?.ventilation || "",
  );
  const [perishableRemarks, setPerishableRemarks] = useState(
    initialPerishableDetails?.perishableRemarks || "",
  );
  const sources =
    leadSources.length > 0
      ? leadSources
      : [
          "Cold Call",
          "Web Site",
          "Partner Referral",
          "Employee Referral",
          "Trade Show",
          "External Agency",
          "Existing Client",
          "Web Enquiry",
        ];
  const initialSource = initialData?.source || "Cold Call";
  const initialSourceIsPreset = sources.includes(initialSource);
  const [source, setSource] = useState(
    initialSourceIsPreset ? initialSource : "CUSTOM",
  );
  const [customSource, setCustomSource] = useState(
    initialSourceIsPreset ? "" : initialSource,
  );
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [shipmentMode, setShipmentMode] = useState<"SEA" | "AIR">("SEA");
  const [shipmentDirection, setShipmentDirection] = useState<"IMP" | "EXP">("IMP");
  const [serviceScope, setServiceScope] = useState<
    "BOTH_FREIGHT_AND_CLEARANCE" | "ONLY_FREIGHT" | "ONLY_CLEARANCE"
  >("BOTH_FREIGHT_AND_CLEARANCE");
  const [originPoint, setOriginPoint] = useState("");
  const [destinationPoint, setDestinationPoint] = useState("");
  const [commodity, setCommodity] = useState("");
  const [weight, setWeight] = useState("");
  const [dimensions, setDimensions] = useState("");
  const [packages, setPackages] = useState("");
  const [incoterm, setIncoterm] = useState("FOB");
  const [seaLoadType, setSeaLoadType] = useState<"LCL" | "FCL">("LCL");
  const [directEnquiryRequestKey] = useState(() =>
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `direct-enquiry-${Date.now()}`,
  );

  const handleFillDemo = () => {
    // Set controlled states
    setLastName("Hari");
    setCompany("Adarsh Shipping Logistics");
    setSource("Partner Referral");
    setCustomSource("");

    // Set other inputs
    const formEl = document.querySelector("form");
    if (formEl) {
      const setVal = (name: string, val: string) => {
        const el = formEl.elements.namedItem(name) as
          HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
        if (el) el.value = val;
      };
      setVal("firstName", "Adarsh");
      setVal("designation", "Operations Manager");
      setVal("email", "adarsh.hari@example.com");
      setVal("phone", "+91 44 2819 1234");
      setVal("mobile", "+91 98840 12345");
      setVal("fax", "+91 44 2819 5678");
      setVal("website", "https://www.adarshshipping.in");
      setVal("status", isDirectEnquiry ? "INTERESTED" : "NEW");
      setVal("rating", "Hot");
      setVal("industry", "Logistics & Supply Chain");
      setVal("annualRevenue", "15000000");
      setVal("address", "14 East Coast Road, Thiruvanmiyur");
      setVal("city", "Chennai");
      setVal("state", "Tamil Nadu");
      setVal("pincode", "600041");
      setVal("country", "India");
      setVal("tags", "VIP Customer, Custom Clearance");
      setVal(
        "description",
        "Requires regular import shipments of automotive parts from Shanghai to Chennai Port. Expects LCL consolidation and custom clearing CHA support.",
      );
      if (isDirectEnquiry) {
        setShipmentMode("SEA");
        setShipmentDirection("IMP");
        setServiceScope("BOTH_FREIGHT_AND_CLEARANCE");
        setOriginPoint("Shanghai, China");
        setDestinationPoint("Chennai, India");
        setCommodity("Automotive Parts");
        setWeight("1500 KG");
        setDimensions("20FT General");
        setPackages("12 boxes");
        setIncoterm("FOB");
        setSeaLoadType("LCL");
      }
      toast.success("Lead form demo data filled!");
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!lastName.trim() || !company.trim()) {
      toast.error("Lead Name/Last Name and Company are required");
      return;
    }
    if (isEdit && !editRecordId) {
      toast.error("Unable to update this record because the lead ID is missing");
      return;
    }

    setIsSubmitting(true);
    const fd = new FormData(e.currentTarget);

    const res = isEdit
      ? await updateLeadAction(editRecordId!, fd)
      : isDirectEnquiry
        ? await createDirectEnquiryAction(fd)
        : await createLeadAction(fd);

    setIsSubmitting(false);

    if (res.ok) {
      toast.success(
        isEdit
          ? isDirectEnquiry
            ? "Enquiry updated successfully"
            : "Lead updated successfully"
          : isDirectEnquiry
            ? "Enquiry created successfully"
            : "Lead created successfully",
      );
        router.push(
        isEdit
          ? isDirectEnquiry
            ? `/crm/enquiries/${editRecordId}`
            : `/crm/leads/${editRecordId}`
          : isDirectEnquiry
            ? `/crm/enquiries/${res.data?.leadId ?? ""}`
            : "/crm/leads",
      );
    } else {
      toast.error(res.error);
    }
  };

  const statuses = [
    "NEW",
    "ATTEMPTED_TO_CONTACT",
    "CONTACTED",
    "QUALIFIED",
    "LOST",
  ];
  const ratings = ["Hot", "Warm", "Cold"];
  const resolvedSource =
    source === "CUSTOM" ? customSource.trim() : source || "Cold Call";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 max-w-5xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs"
    >
      {isDirectEnquiry ? (
        <>
          <input type="hidden" name="directEnquiryRequestKey" value={directEnquiryRequestKey} />
          <input type="hidden" name="customerId" value={selectedCustomerId} />
          <input type="hidden" name="serviceScope" value={serviceScope} />
          <input type="hidden" name="shipmentMode" value={shipmentMode} />
          <input type="hidden" name="shipmentDirection" value={shipmentDirection} />
          <input type="hidden" name="originPoint" value={originPoint} />
          <input type="hidden" name="destinationPoint" value={destinationPoint} />
          <input type="hidden" name="commodity" value={commodity} />
          <input type="hidden" name="weight" value={weight} />
          <input type="hidden" name="dimensions" value={dimensions} />
          <input type="hidden" name="packages" value={packages} />
          <input type="hidden" name="incoterm" value={incoterm} />
          <input type="hidden" name="seaLoadType" value={seaLoadType} />
        </>
      ) : null}

      {isDirectEnquiry ? (
        <div className="space-y-4 rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-5">
          <h3 className={sectionHeadingClass}>Direct Enquiry Routing</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass}>Existing Customer</label>
              <select
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
                className={inputClass}
              >
                <option value="">Select existing customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>Requested Services *</label>
              <select
                value={serviceScope}
                onChange={(e) =>
                  setServiceScope(
                    e.target.value as
                      | "BOTH_FREIGHT_AND_CLEARANCE"
                      | "ONLY_FREIGHT"
                      | "ONLY_CLEARANCE",
                  )
                }
                className={inputClass}
              >
                <option value="BOTH_FREIGHT_AND_CLEARANCE">
                  Both Freight and Clearance
                </option>
                <option value="ONLY_FREIGHT">Freight Forwarding only</option>
                <option value="ONLY_CLEARANCE">Customs Clearance only</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Shipment Mode *</label>
              <select
                value={shipmentMode}
                onChange={(e) => setShipmentMode(e.target.value as "SEA" | "AIR")}
                className={inputClass}
              >
                <option value="SEA">Sea</option>
                <option value="AIR">Air</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Direction *</label>
              <select
                value={shipmentDirection}
                onChange={(e) => setShipmentDirection(e.target.value as "IMP" | "EXP")}
                className={inputClass}
              >
                <option value="IMP">Import</option>
                <option value="EXP">Export</option>
              </select>
            </div>
            {shipmentMode === "SEA" ? (
              <div>
                <label className={labelClass}>Sea Load Type</label>
                <select
                  value={seaLoadType}
                  onChange={(e) => setSeaLoadType(e.target.value as "LCL" | "FCL")}
                  className={inputClass}
                >
                  <option value="LCL">LCL</option>
                  <option value="FCL">FCL</option>
                </select>
              </div>
            ) : null}
            <div>
              <label className={labelClass}>Origin *</label>
              <input
                type="text"
                value={originPoint}
                onChange={(e) => setOriginPoint(e.target.value)}
                placeholder={shipmentMode === "SEA" ? "Port of loading" : "Airport of loading"}
                className={inputClass}
                required={isDirectEnquiry}
              />
            </div>
            <div>
              <label className={labelClass}>Destination *</label>
              <input
                type="text"
                value={destinationPoint}
                onChange={(e) => setDestinationPoint(e.target.value)}
                placeholder={shipmentMode === "SEA" ? "Port of discharge" : "Airport of discharge"}
                className={inputClass}
                required={isDirectEnquiry}
              />
            </div>
            <div>
              <label className={labelClass}>Commodity *</label>
              <input
                type="text"
                value={commodity}
                onChange={(e) => setCommodity(e.target.value)}
                placeholder="Cargo / commodity"
                className={inputClass}
                required={isDirectEnquiry}
              />
            </div>
            <div>
              <label className={labelClass}>Weight *</label>
              <input
                type="text"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder="e.g. 1500 KG"
                className={inputClass}
                required={isDirectEnquiry}
              />
            </div>
            <div>
              <label className={labelClass}>Dimensions</label>
              <input
                type="text"
                value={dimensions}
                onChange={(e) => setDimensions(e.target.value)}
                placeholder="Container type / dimensions"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Packages</label>
              <input
                type="text"
                value={packages}
                onChange={(e) => setPackages(e.target.value)}
                placeholder="e.g. 12 boxes"
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Incoterm</label>
              <input
                type="text"
                value={incoterm}
                onChange={(e) => setIncoterm(e.target.value)}
                placeholder="e.g. FOB"
                className={inputClass}
              />
            </div>
          </div>
        </div>
      ) : null}

      {/* ─── SECTION: BASIC INFO ────────────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <Briefcase className="size-4 text-(--frappe-primary)" />
          <span>Lead &amp; Company Information</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>First Name</label>
            <input
              type="text"
              name="firstName"
              defaultValue={initialData?.firstName || ""}
              placeholder="e.g. Adarsh"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Last Name / Lead Name *</label>
            <input
              type="text"
              name="lastName"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="e.g. Hari"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Company Name *</label>
            <input
              type="text"
              name="company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="e.g. Adarsh Shipping Ltd"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Designation</label>
            <input
              type="text"
              name="designation"
              defaultValue={initialData?.designation || ""}
              placeholder="e.g. Logistics Director"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* ─── SECTION: CONTACT CHANNELS ───────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <Mail className="size-4 text-(--frappe-primary)" />
          <span>Contact Channels</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Email Address</label>
            <input
              type="email"
              name="email"
              defaultValue={initialData?.email || ""}
              placeholder="e.g. client@domain.com"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Phone (Office)</label>
            <input
              type="text"
              name="phone"
              defaultValue={initialData?.phone || ""}
              placeholder="e.g. +91 44 2819 1234"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Mobile Number</label>
            <input
              type="text"
              name="mobile"
              defaultValue={initialData?.mobile || ""}
              placeholder="e.g. +91 98840 12345"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Fax Number</label>
            <input
              type="text"
              name="fax"
              defaultValue={initialData?.fax || ""}
              placeholder="e.g. +91 44 2819 5678"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Website URL</label>
            <input
              type="url"
              name="website"
              defaultValue={initialData?.website || ""}
              placeholder="e.g. https://www.company.com"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* ─── SECTION: CLASSIFICATION ────────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <Tag className="size-4 text-(--frappe-primary)" />
          <span>Classification &amp; Scoring</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>
              {isDirectEnquiry ? "Enquiry Source" : "Lead Source"}
            </label>
            <div className="space-y-2">
              <input type="hidden" name="source" value={resolvedSource} />
              <select
                value={source}
                onChange={(e) => {
                  const nextValue = e.target.value;
                  setSource(nextValue);
                  if (nextValue !== "CUSTOM") {
                    setCustomSource("");
                  }
                }}
                className={inputClass}
              >
                {sources.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
                <option value="CUSTOM">+ Add new source</option>
              </select>
              {source === "CUSTOM" ? (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={customSource}
                    onChange={(e) => setCustomSource(e.target.value)}
                    placeholder="Enter a new enquiry source"
                    className={inputClass}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSource("Cold Call");
                      setCustomSource("");
                    }}
                    className="text-xs font-semibold text-(--frappe-primary) hover:underline"
                  >
                    Use a preset source instead
                  </button>
                </div>
              ) : null}
            </div>
          </div>
          {isDirectEnquiry ? (
            <div>
              <label className={labelClass}>Enquiry Status</label>
              <input type="hidden" name="status" value="INTERESTED" />
              <div className="flex min-h-10 items-center rounded-lg border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) px-3.5 text-sm font-semibold text-(--frappe-primary-strong)">
                Interested
              </div>
            </div>
          ) : (
            <div>
              <label className={labelClass}>Lead Status</label>
              <select
                name="status"
                defaultValue={initialData?.status || "NEW"}
                className={inputClass}
              >
                {statuses.map((st) => (
                  <option key={st} value={st}>
                    {st.replace("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className={labelClass}>Rating</label>
            <select
              name="rating"
              defaultValue={initialData?.rating || "Warm"}
              className={inputClass}
            >
              {ratings.map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Industry Segment</label>
            <input
              type="text"
              name="industry"
              defaultValue={initialData?.industry || ""}
              placeholder="e.g. Shipping / Logistics"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Annual Revenue (INR)</label>
            <input
              type="number"
              name="annualRevenue"
              defaultValue={initialData?.annualRevenue || ""}
              placeholder="e.g. 5000000"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Lead Owner (HRMS Linked) *</label>
            <select
              name="ownerId"
              defaultValue={initialData?.ownerId || ""}
              className={inputClass}
              required
            >
              <option value="">Select Owner</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ─── SECTION: PERISHABLE CARGO ───────────────────────────────────── */}
      <div className="space-y-4 p-5 rounded-xl bg-slate-50/60 dark:bg-slate-800/30 border border-slate-200/90 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              Perishable Cargo Handling
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Specify if this client requires temperature-controlled or
              perishable cargo shipping
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isPerishable}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsPerishable(checked);
                if (checked) {
                  setShowPerishablesDialog(true);
                }
              }}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-slate-300 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-slate-300 dark:after:bg-slate-600 peer-checked:after:bg-(--frappe-primary) after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-(--frappe-primary-soft) peer-checked:border-(--frappe-primary-soft-border)"></div>
          </label>
        </div>

        {/* Hidden inputs to be caught by FormData */}
        <input type="hidden" name="isPerishable" value={isPerishable ? "true" : "false"} />
        <input type="hidden" name="perishableType" value={perishableType} />
        <input type="hidden" name="tempRequired" value={tempRequired} />
        <input type="hidden" name="humidityControl" value={humidityControl} />
        <input type="hidden" name="ventilation" value={ventilation} />
        <input type="hidden" name="perishableRemarks" value={perishableRemarks} />

        {isPerishable && (
          <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200/90 dark:border-slate-800 text-xs grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide block mb-0.5">
                Cargo Type
              </span>
              <span className="text-slate-800 dark:text-slate-100 font-medium">
                {perishableType || "Not specified"}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide block mb-0.5">
                Temperature Range
              </span>
              <span className="text-slate-800 dark:text-slate-100 font-medium">
                {tempRequired || "Not specified"}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide block mb-0.5">
                Humidity / Vent
              </span>
              <span className="text-slate-800 dark:text-slate-100 font-medium">
                H: {humidityControl || "N/A"} / V: {ventilation || "N/A"}
              </span>
            </div>
            <div>
              <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide block mb-0.5">
                Remarks
              </span>
              <span className="text-slate-800 dark:text-slate-100 font-medium block truncate">
                {perishableRemarks || "None"}
              </span>
            </div>
            <div className="col-span-2 md:col-span-4 flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowPerishablesDialog(true)}
                className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-(--frappe-primary) rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
              >
                Edit Perishable Info
              </button>
            </div>
          </div>
        )}
      </div>

      {showPerishablesDialog && (
        <WorkspaceDialogLayer
          open={showPerishablesDialog}
          onClose={() => setShowPerishablesDialog(false)}
          size="default"
          labelledBy="perishable-cargo-title"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-200/90 dark:border-slate-800">
              <span
                id="perishable-cargo-title"
                className="font-bold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider"
              >
                Perishable Cargo Specification
              </span>
              <button
                type="button"
                onClick={() => setShowPerishablesDialog(false)}
                className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                  Cargo Type (e.g. Fresh Fruits, Seafood, Vaccines)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Chilled Blueberries"
                  value={perishableType}
                  onChange={(e) => setPerishableType(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-(--frappe-primary-soft-border) rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                    Required Temp (°C)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2°C to 4°C"
                    value={tempRequired}
                    onChange={(e) => setTempRequired(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-(--frappe-primary-soft-border) rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                    Humidity (%)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 85%"
                    value={humidityControl}
                    onChange={(e) => setHumidityControl(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-(--frappe-primary-soft-border) rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                    Ventilation
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 25 cbm/h"
                    value={ventilation}
                    onChange={(e) => setVentilation(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-(--frappe-primary-soft-border) rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">
                  Special Remarks &amp; Instructions
                </label>
                <textarea
                  rows={3}
                  placeholder="Provide remarks regarding temperature logging, reefer power connection, or pre-cooling needs..."
                  value={perishableRemarks}
                  onChange={(e) => setPerishableRemarks(e.target.value)}
                  className="w-full p-2.5 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary) resize-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 p-4 border-t border-slate-200/90 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setShowPerishablesDialog(false);
                }}
                className="px-4 py-2 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white rounded-lg text-xs font-bold shadow-sm transition-colors"
              >
                Save Details
              </button>
            </div>
          </div>
        </WorkspaceDialogLayer>
      )}

      {/* ─── SECTION: ADDRESS ───────────────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <MapPin className="size-4 text-(--frappe-primary)" />
          <span>Address Details</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-3">
            <label className={labelClass}>Street Address</label>
            <input
              type="text"
              name="address"
              defaultValue={initialData?.address || ""}
              placeholder="e.g. 14 East Coast Road, Thiruvanmiyur"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>City</label>
            <input
              type="text"
              name="city"
              defaultValue={initialData?.city || ""}
              placeholder="e.g. Chennai"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>State</label>
            <input
              type="text"
              name="state"
              defaultValue={initialData?.state || ""}
              placeholder="e.g. Tamil Nadu"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Pincode</label>
            <input
              type="text"
              name="pincode"
              defaultValue={initialData?.pincode || ""}
              placeholder="e.g. 600041"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Country</label>
            <input
              type="text"
              name="country"
              defaultValue={initialData?.country || ""}
              placeholder="e.g. India"
              className={inputClass}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Comma-separated Tags</label>
            <input
              type="text"
              name="tags"
              defaultValue={initialData?.tags?.join(", ") || ""}
              placeholder="e.g. VIP, Customs Clearance, CHA"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Description */}
      <div>
        <label className={labelClass}>Enquiry / Description</label>
        <textarea
          name="description"
          defaultValue={initialData?.description || ""}
          placeholder="Enter details of customer enquiry, freight needs, or meeting notes..."
          rows={4}
          className={`${inputClass} resize-y`}
        />
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3.5 pt-4 border-t border-slate-200/90 dark:border-slate-800">
        <button
          type="button"
          onClick={handleFillDemo}
          className="px-5 py-2 bg-(--frappe-primary-soft) hover:brightness-95 border border-(--frappe-primary-soft-border) text-(--frappe-primary-strong) rounded-lg text-sm font-semibold transition-all"
        >
          Fill Demo Data
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="px-5 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg text-sm font-semibold transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 px-6 py-2 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) disabled:opacity-50 text-white rounded-lg text-sm font-bold shadow-sm transition-colors"
        >
          <Save className="size-4.5" />
          <span>
            {isSubmitting
              ? "Saving..."
              : isEdit
                ? isDirectEnquiry
                  ? "Update Enquiry"
                  : "Update Lead"
                : isDirectEnquiry
                  ? "Save Enquiry"
                  : "Save Lead"}
          </span>
        </button>
      </div>
    </form>
  );
}
