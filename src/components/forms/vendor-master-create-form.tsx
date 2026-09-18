"use client";

import Link from "next/link";
import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  DollarSign,
  FileText,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Truck,
  User,
} from "lucide-react";
import {
  createVendorAction,
  fetchGstDetailsAction,
} from "@/modules/crm/actions";
import {
  GST_PUBLIC_SEARCH_URL,
  isGstLookupConfigurationError,
} from "@/lib/gst-public-search";

// Stitch design system local helpers
const inputClass =
  "w-full h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:bg-slate-50 dark:disabled:bg-slate-800/50 disabled:text-slate-500";
const selectClass = inputClass;
const labelClass =
  "text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-1.5";
const sectionHeadingClass = "text-sm font-bold text-slate-800 dark:text-slate-100";
const choiceControlClass = "size-4 accent-(--frappe-primary)";
const fileInputClass =
  "w-full text-xs text-slate-500 dark:text-slate-400 file:mr-4 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-(--frappe-primary-soft) file:text-(--frappe-primary) hover:file:bg-(--frappe-primary-soft-border)";

function NativeSelect({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${selectClass} ${className ?? ""}`} {...props}>
      {children}
    </select>
  );
}

type EmployeeOption = {
  id: string;
  name: string;
};

type VendorMasterCreateFormProps = {
  employees: EmployeeOption[];
  basePath?: string;
};

const steps = [
  { id: 1, label: "Profile", icon: <User size={16} /> },
  { id: 2, label: "Contact", icon: <Mail size={16} /> },
  { id: 3, label: "Address", icon: <MapPin size={16} /> },
  { id: 4, label: "Finance", icon: <DollarSign size={16} /> },
  { id: 5, label: "KYC Documents", icon: <FileText size={16} /> },
  { id: 6, label: "Portal", icon: <Globe size={16} /> },
  { id: 7, label: "Review", icon: <Check size={16} /> },
];

export function VendorMasterCreateForm({
  employees,
  basePath = "/accounting/vendor-master",
}: VendorMasterCreateFormProps) {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [gstManualFallback, setGstManualFallback] = useState(false);

  const [vendorSubType, setVendorSubType] = useState("Business");
  const [companyName, setCompanyName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [industry, setIndustry] = useState("Customs & Logistics Services");
  const [language, setLanguage] = useState("English");
  const [gstTreatment, setGstTreatment] = useState(
    "Registered Business - Regular",
  );
  const [placeOfSupply, setPlaceOfSupply] = useState("Tamil Nadu");
  const [pan, setPan] = useState("");
  const [gstin, setGstin] = useState("");

  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [channelEmail, setChannelEmail] = useState(true);
  const [channelSms, setChannelSms] = useState(false);

  const [billingAttention, setBillingAttention] = useState("");
  const [billingCountry, setBillingCountry] = useState("India");
  const [billingStreet1, setBillingStreet1] = useState("");
  const [billingStreet2, setBillingStreet2] = useState("");
  const [billingCity, setBillingCity] = useState("");
  const [billingState, setBillingState] = useState("");
  const [billingPincode, setBillingPincode] = useState("");
  const [billingPhone, setBillingPhone] = useState("");
  const [billingFax, setBillingFax] = useState("");

  const [shippingAttention, setShippingAttention] = useState("");
  const [shippingCountry, setShippingCountry] = useState("India");
  const [shippingStreet1, setShippingStreet1] = useState("");
  const [shippingStreet2, setShippingStreet2] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingState, setShippingState] = useState("");
  const [shippingPincode, setShippingPincode] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [shippingFax, setShippingFax] = useState("");

  const [serviceCategory, setServiceCategory] = useState(
    "Custom Clearance & Forwarding",
  );
  const [currency, setCurrency] = useState("INR");
  const [openingBalanceBranch, setOpeningBalanceBranch] = useState("Chennai");
  const [openingBalanceAmount, setOpeningBalanceAmount] = useState("0");
  const [paymentTerms, setPaymentTerms] = useState("Net 30");
  const [ownerId, setOwnerId] = useState(employees[0]?.id || "");
  const [taxPreference, setTaxPreference] = useState("Taxable");

  const [isPortalEnabled, setIsPortalEnabled] = useState(false);

  const [gstFile, setGstFile] = useState<File | null>(null);
  const [panFile, setPanFile] = useState<File | null>(null);
  const [msmeFile, setMsmeFile] = useState<File | null>(null);
  const [bankProofFile, setBankProofFile] = useState<File | null>(null);
  const [addressProofFile, setAddressProofFile] = useState<File | null>(null);

  const handleGstinChange = async (val: string) => {
    const cleanGst = val.trim().toUpperCase();
    setGstin(cleanGst);

    if (cleanGst.length >= 12) {
      setPan(cleanGst.substring(2, 12));
    }

    if (cleanGst.length === 15) {
      setGstManualFallback(false);
      const promise = fetchGstDetailsAction(cleanGst).then((res) => {
        if (!res.ok) {
          if (isGstLookupConfigurationError(res.error)) {
            setGstManualFallback(true);
            throw new Error(
              "Automatic GST lookup is unavailable right now. Use Verify on GST Portal to confirm and copy the details manually.",
            );
          }
          throw new Error(res.error || "GST fetch failed");
        }

        const d = res.data as
          | {
              legalName: string;
              tradeName?: string;
              gstTreatment: string;
              placeOfSupply: string;
              billingAddress?: {
                attention?: string;
                country?: string;
                street1?: string;
                street2?: string;
                city?: string;
                state?: string;
                pincode?: string;
                phone?: string;
                fax?: string;
              };
            }
          | undefined;

        if (!d) {
          throw new Error("GST registration details were empty");
        }

        setCompanyName(d.legalName);
        setDisplayName(d.tradeName || d.legalName);
        setGstTreatment(d.gstTreatment);
        setPlaceOfSupply(d.placeOfSupply);

        if (d.billingAddress) {
          setBillingAttention(d.billingAddress.attention ?? "");
          setBillingCountry(d.billingAddress.country ?? "");
          setBillingStreet1(d.billingAddress.street1 ?? "");
          setBillingStreet2(d.billingAddress.street2 ?? "");
          setBillingCity(d.billingAddress.city ?? "");
          setBillingState(d.billingAddress.state ?? "");
          setBillingPincode(d.billingAddress.pincode ?? "");
          setBillingPhone(d.billingAddress.phone ?? "");
          setBillingFax(d.billingAddress.fax ?? "");

          setShippingAttention(d.billingAddress.attention ?? "");
          setShippingCountry(d.billingAddress.country ?? "");
          setShippingStreet1(d.billingAddress.street1 ?? "");
          setShippingStreet2(d.billingAddress.street2 ?? "");
          setShippingCity(d.billingAddress.city ?? "");
          setShippingState(d.billingAddress.state ?? "");
          setShippingPincode(d.billingAddress.pincode ?? "");
          setShippingPhone(d.billingAddress.phone ?? "");
          setShippingFax(d.billingAddress.fax ?? "");
        }

        return `Auto-populated details for ${d.legalName}`;
      });

      toast.promise(promise, {
        loading: "Fetching GST registration details...",
        success: (msg) => msg,
        error: (err) => err.message || "Failed to fetch GST details",
      });
    }
  };

  const handleCopyAddress = () => {
    setShippingAttention(billingAttention);
    setShippingCountry(billingCountry);
    setShippingStreet1(billingStreet1);
    setShippingStreet2(billingStreet2);
    setShippingCity(billingCity);
    setShippingState(billingState);
    setShippingPincode(billingPincode);
    setShippingPhone(billingPhone);
    setShippingFax(billingFax);
    toast.success("Billing address copied to Shipping address");
  };

  const handleNameFieldBlur = () => {
    if (!displayName) {
      if (companyName) setDisplayName(companyName);
      else if (contactPerson) setDisplayName(contactPerson);
    }
  };

  const validateStep = () => {
    if (currentStep === 1) {
      const computedName = displayName || companyName || contactPerson;
      if (!computedName) {
        toast.error("Please enter a Vendor Display Name or Company Name.");
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep()) {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const formatAddressString = () => {
    const parts = [];
    if (billingAttention) parts.push(`Attention: ${billingAttention}`);
    if (billingStreet1) parts.push(billingStreet1);
    if (billingStreet2) parts.push(billingStreet2);

    const cityStateZip = [];
    if (billingCity) cityStateZip.push(billingCity);
    if (billingState) cityStateZip.push(billingState);
    if (billingPincode) cityStateZip.push(billingPincode);
    if (cityStateZip.length > 0) parts.push(cityStateZip.join(", "));

    if (billingCountry) parts.push(billingCountry);
    if (billingPhone) parts.push(`Phone: ${billingPhone}`);
    if (billingFax) parts.push(`Fax: ${billingFax}`);

    return parts.join("\n").trim();
  };

  const handleSubmit = async (e?: React.FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);

    const payload = new FormData();
    const nameToSave =
      displayName.trim() ||
      companyName.trim() ||
      contactPerson.trim() ||
      "Unnamed Vendor";

    payload.set("name", nameToSave);
    payload.set("contactName", contactPerson.trim());
    payload.set("phone", phone.trim());
    payload.set("email", email.trim());
    payload.set("gstin", gstin.trim().toUpperCase());
    payload.set("services", serviceCategory.trim() || industry.trim());
    payload.set("address", formatAddressString());
    payload.set("ownerId", ownerId);
    payload.set("status", "ACTIVE");

    try {
      const result = await createVendorAction(payload);
      if (!result.ok) {
        toast.error(result.error || "Failed to save vendor");
        return;
      }

      toast.success("Vendor master saved");
      router.push(basePath);
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to save vendor",
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-w-0 space-y-8">
      <div className="flex items-center justify-end gap-3">
        <Button variant="outline" type="button" onClick={() => router.push(basePath)}>
          <span className="whitespace-nowrap">Cancel</span>
        </Button>
        <Button
          type="button"
          onClick={() => {
            if (currentStep === 7) {
              void handleSubmit();
              return;
            }
            handleNext();
          }}
          disabled={isSubmitting}
        >
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          <span className="whitespace-nowrap">
            {currentStep === 7 ? "Save Vendor" : "Continue"}
          </span>
        </Button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-6">
        <div className="relative select-none">
          <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-200 dark:bg-slate-800 -translate-y-1/2 hidden md:block" />
          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4">
            {steps.map((s) => {
              const isActive = s.id === currentStep;
              const isCompleted = s.id < currentStep;
              return (
                <div key={s.id} className="flex flex-col items-center">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-full border transition-all ${
                      isActive
                        ? "bg-(--frappe-primary) border-(--frappe-primary) text-white shadow-sm"
                        : isCompleted
                          ? "bg-(--frappe-primary) border-(--frappe-primary) text-white"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400"
                    }`}
                  >
                    {isCompleted ? <Check size={18} /> : s.id}
                  </div>
                  <span
                    className={`mt-2 text-xs font-semibold uppercase tracking-wider ${
                      isActive
                        ? "text-(--frappe-primary) font-bold"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 shadow-xs space-y-6"
      >
        {currentStep === 1 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className={`${sectionHeadingClass} flex items-center gap-2`}>
                <Truck className="text-(--frappe-primary) size-5" /> Vendor Profile
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass}>Vendor Type</label>
                <div className="flex gap-4">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-100">
                    <Input
                      type="radio"
                      name="vendorSubType"
                      value="Business"
                      checked={vendorSubType === "Business"}
                      onChange={() => setVendorSubType("Business")}
                      className={choiceControlClass}
                    />
                    Business
                  </label>
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-100">
                    <Input
                      type="radio"
                      name="vendorSubType"
                      value="Individual"
                      checked={vendorSubType === "Individual"}
                      onChange={() => setVendorSubType("Individual")}
                      className={choiceControlClass}
                    />
                    Individual
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className={labelClass}>Vendor Company Name *</label>
                  <Input
                    type="text"
                    placeholder="e.g. South Linehaul Packers"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    onBlur={handleNameFieldBlur}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Display Name *</label>
                  <Input
                    type="text"
                    placeholder="Vendor display name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className={`${inputClass} font-semibold`}
                    required
                  />
                </div>
                <div>
                  <label className={labelClass}>Service Segment</label>
                  <Input
                    type="text"
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Vendor Language</label>
                  <NativeSelect
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                  >
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Tamil">Tamil</option>
                    <option value="Telugu">Telugu</option>
                  </NativeSelect>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className={labelClass}>GST Treatment</label>
                  <NativeSelect
                    value={gstTreatment}
                    onChange={(e) => setGstTreatment(e.target.value)}
                  >
                    <option value="Registered Business - Regular">
                      Registered Business - Regular
                    </option>
                    <option value="Registered Business - Composition">
                      Registered Business - Composition
                    </option>
                    <option value="Unregistered Business">
                      Unregistered Business
                    </option>
                    <option value="Consumer">Consumer</option>
                    <option value="Overseas">Overseas</option>
                    <option value="SEZ">SEZ</option>
                  </NativeSelect>
                </div>
                <div>
                  <label className={labelClass}>GSTIN</label>
                  <Input
                    type="text"
                    placeholder="e.g. 33AABCA1234F1Z1"
                    value={gstin}
                    onChange={(e) => void handleGstinChange(e.target.value)}
                    className={inputClass}
                  />
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                    <Link
                      href={GST_PUBLIC_SEARCH_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-(--frappe-primary) hover:underline"
                    >
                      Verify on GST Portal
                    </Link>
                    <span className="text-slate-500 dark:text-slate-400">
                      Public portal lookup requires manual captcha verification.
                    </span>
                  </div>
                  {gstManualFallback ? (
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      Auto-fetch is not configured for this environment yet. Use
                      the GST Portal link above to verify the GSTIN and enter the
                      details manually.
                    </p>
                  ) : null}
                </div>
                <div>
                  <label className={labelClass}>PAN Card Number</label>
                  <Input
                    type="text"
                    placeholder="e.g. ABCDE1234F"
                    value={pan}
                    onChange={(e) => setPan(e.target.value.toUpperCase())}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className={`${sectionHeadingClass} flex items-center gap-2`}>
                <Mail className="text-(--frappe-primary) size-5" /> Vendor Contact
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>Contact Person</label>
                <Input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g. Ramesh Kumar"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Website</label>
                <Input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="e.g. https://vendor.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Email</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. ops@vendor.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Phone</label>
                <Input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +91 94440 12345"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block mb-2">
                Communication Preferences
              </label>
              <div className="flex gap-4">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-100">
                  <Input
                    type="checkbox"
                    checked={channelEmail}
                    onChange={(e) => setChannelEmail(e.target.checked)}
                    className={choiceControlClass}
                  />
                  Email updates
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-100">
                  <Input
                    type="checkbox"
                    checked={channelSms}
                    onChange={(e) => setChannelSms(e.target.checked)}
                    className={choiceControlClass}
                  />
                  SMS updates
                </label>
              </div>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className={`${sectionHeadingClass} flex items-center gap-2`}>
                <MapPin className="text-(--frappe-primary) size-5" /> Vendor Address
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Billing Address
                </h3>
                <Input
                  placeholder="Attention"
                  value={billingAttention}
                  onChange={(e) => setBillingAttention(e.target.value)}
                  className={inputClass}
                />
                <Input
                  placeholder="Street 1"
                  value={billingStreet1}
                  onChange={(e) => setBillingStreet1(e.target.value)}
                  className={inputClass}
                />
                <Input
                  placeholder="Street 2"
                  value={billingStreet2}
                  onChange={(e) => setBillingStreet2(e.target.value)}
                  className={inputClass}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="City"
                    value={billingCity}
                    onChange={(e) => setBillingCity(e.target.value)}
                    className={inputClass}
                  />
                  <Input
                    placeholder="State"
                    value={billingState}
                    onChange={(e) => setBillingState(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Pincode"
                    value={billingPincode}
                    onChange={(e) => setBillingPincode(e.target.value)}
                    className={inputClass}
                  />
                  <Input
                    placeholder="Country"
                    value={billingCountry}
                    onChange={(e) => setBillingCountry(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Phone"
                    value={billingPhone}
                    onChange={(e) => setBillingPhone(e.target.value)}
                    className={inputClass}
                  />
                  <Input
                    placeholder="Fax"
                    value={billingFax}
                    onChange={(e) => setBillingFax(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Shipping Address
                  </h3>
                  <Button type="button" variant="outline" onClick={handleCopyAddress}>
                    Copy Billing
                  </Button>
                </div>
                <Input
                  placeholder="Attention"
                  value={shippingAttention}
                  onChange={(e) => setShippingAttention(e.target.value)}
                  className={inputClass}
                />
                <Input
                  placeholder="Street 1"
                  value={shippingStreet1}
                  onChange={(e) => setShippingStreet1(e.target.value)}
                  className={inputClass}
                />
                <Input
                  placeholder="Street 2"
                  value={shippingStreet2}
                  onChange={(e) => setShippingStreet2(e.target.value)}
                  className={inputClass}
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="City"
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    className={inputClass}
                  />
                  <Input
                    placeholder="State"
                    value={shippingState}
                    onChange={(e) => setShippingState(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Pincode"
                    value={shippingPincode}
                    onChange={(e) => setShippingPincode(e.target.value)}
                    className={inputClass}
                  />
                  <Input
                    placeholder="Country"
                    value={shippingCountry}
                    onChange={(e) => setShippingCountry(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="Phone"
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value)}
                    className={inputClass}
                  />
                  <Input
                    placeholder="Fax"
                    value={shippingFax}
                    onChange={(e) => setShippingFax(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {currentStep === 4 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className={`${sectionHeadingClass} flex items-center gap-2`}>
                <DollarSign className="text-(--frappe-primary) size-5" /> Vendor Finance
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>Services Provided</label>
                <Input
                  value={serviceCategory}
                  onChange={(e) => setServiceCategory(e.target.value)}
                  placeholder="e.g. Custom clearance, linehaul trucking"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Currency</label>
                <NativeSelect
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </NativeSelect>
              </div>
              <div>
                <label className={labelClass}>Opening Balance Branch</label>
                <Input
                  value={openingBalanceBranch}
                  onChange={(e) => setOpeningBalanceBranch(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Opening Balance Amount</label>
                <Input
                  type="number"
                  value={openingBalanceAmount}
                  onChange={(e) => setOpeningBalanceAmount(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Payment Terms</label>
                <NativeSelect
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                >
                  <option value="Net 15">Net 15</option>
                  <option value="Net 30">Net 30</option>
                  <option value="Net 45">Net 45</option>
                  <option value="Due on Receipt">Due on Receipt</option>
                </NativeSelect>
              </div>
              <div>
                <label className={labelClass}>Vendor Owner / Account Manager</label>
                <NativeSelect
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
              <div>
                <label className={labelClass}>Tax Preference</label>
                <NativeSelect
                  value={taxPreference}
                  onChange={(e) => setTaxPreference(e.target.value)}
                >
                  <option value="Taxable">Taxable</option>
                  <option value="Tax Exempt">Tax Exempt</option>
                </NativeSelect>
              </div>
              <div>
                <label className={labelClass}>Place of Supply</label>
                <Input
                  value={placeOfSupply}
                  onChange={(e) => setPlaceOfSupply(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
          </div>
        )}

        {currentStep === 5 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className={`${sectionHeadingClass} flex items-center gap-2`}>
                <FileText className="text-(--frappe-primary) size-5" /> Vendor KYC Documents
              </h2>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Capture the same onboarding checklist visually as customer
              creation. These selections are currently reviewed in the wizard
              but are not yet persisted into a vendor document store.
            </p>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {[
                { label: "GST Registration", file: gstFile, setter: setGstFile },
                { label: "PAN Card", file: panFile, setter: setPanFile },
                {
                  label: "MSME Certificate",
                  file: msmeFile,
                  setter: setMsmeFile,
                },
                {
                  label: "Bank Proof",
                  file: bankProofFile,
                  setter: setBankProofFile,
                },
                {
                  label: "Address Proof",
                  file: addressProofFile,
                  setter: setAddressProofFile,
                },
              ].map(({ label, file, setter }) => (
                <div
                  key={label}
                  className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4"
                >
                  <label className={labelClass}>{label}</label>
                  <Input
                    type="file"
                    onChange={(e) => setter(e.target.files?.[0] || null)}
                    className={fileInputClass}
                    accept=".pdf,.png,.jpg,.jpeg"
                  />
                  {file ? (
                    <p className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                      Selected: {(file as File).name}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        )}

        {currentStep === 6 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className={`${sectionHeadingClass} flex items-center gap-2`}>
                <Globe className="text-(--frappe-primary) size-5" /> Vendor Portal Access
              </h2>
            </div>

            <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                    Enable Vendor Portal
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Keep the vendor onboarding workflow aligned with customer
                    master. This toggle is currently informational and is not yet
                    persisted for vendor records.
                  </p>
                </div>
                <label className="relative inline-flex cursor-pointer select-none items-center">
                  <Input
                    type="checkbox"
                    checked={isPortalEnabled}
                    onChange={(e) => setIsPortalEnabled(e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="peer h-6 w-11 rounded-full bg-slate-200 dark:bg-slate-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-slate-200 dark:after:border-slate-700 after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full peer-checked:bg-(--frappe-primary)" />
                </label>
              </div>
            </div>
          </div>
        )}

        {currentStep === 7 && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
              <h2 className={`${sectionHeadingClass} flex items-center gap-2`}>
                <Check className="text-(--frappe-primary) size-5" /> Review and Confirm
              </h2>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4">
                <h3 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                  Primary Profile
                </h3>
                <div className="space-y-1.5 text-sm text-slate-800 dark:text-slate-100">
                  <p>
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Type:</span>{" "}
                    {vendorSubType}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Name:</span>{" "}
                    {displayName || companyName || "—"}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-500 dark:text-slate-400">
                      Services:
                    </span>{" "}
                    {serviceCategory}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-500 dark:text-slate-400">GSTIN:</span>{" "}
                    {gstin || "—"}
                  </p>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4">
                <h3 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                  Contact Info
                </h3>
                <div className="space-y-1.5 text-sm text-slate-800 dark:text-slate-100">
                  <p>
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Contact:</span>{" "}
                    {contactPerson || "—"}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Email:</span>{" "}
                    {email || "—"}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Phone:</span>{" "}
                    {phone || "—"}
                  </p>
                  <p>
                    <span className="font-semibold text-slate-500 dark:text-slate-400">Portal:</span>{" "}
                    {isPortalEnabled ? "Enabled (informational)" : "Disabled"}
                  </p>
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4 md:col-span-2">
                <h3 className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                  Selected KYC Documents
                </h3>
                <div className="space-y-1.5 text-xs font-mono">
                  {[
                    { label: "GST", file: gstFile },
                    { label: "PAN", file: panFile },
                    { label: "MSME", file: msmeFile },
                    { label: "Bank", file: bankProofFile },
                    { label: "Address", file: addressProofFile },
                  ].map(({ label, file }) => (
                    <p key={label}>
                      <span className="font-semibold uppercase font-sans text-slate-500 dark:text-slate-400">
                        {label}:
                      </span>{" "}
                      {file ? (
                        (file as File).name
                      ) : (
                        <span className="text-slate-500 dark:text-slate-400">No document uploaded</span>
                      )}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 dark:border-slate-800 pt-4">
          {currentStep > 1 ? (
            <Button type="button" variant="outline" onClick={handleBack}>
              <ArrowLeft size={16} /> Back
            </Button>
          ) : (
            <div />
          )}

          {currentStep < 7 ? (
            <Button type="button" onClick={handleNext} className="ml-auto">
              Next <ChevronRight size={16} />
            </Button>
          ) : (
            <Button type="submit" disabled={isSubmitting} className="ml-auto">
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Saving...
                </>
              ) : (
                "Save Vendor"
              )}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
