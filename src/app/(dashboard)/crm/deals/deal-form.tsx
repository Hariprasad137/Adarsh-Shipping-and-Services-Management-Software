"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { createDealAction, updateDealAction } from "@/modules/crm/actions";
import { Save, Landmark, Tag } from "lucide-react";

interface Option {
  id: string;
  name: string;
}

interface DealFormProps {
  initialData?: any;
  accounts: Option[];
  contacts: { id: string; name: string }[];
  employees: Option[];
}

const STAGE_PROBABILITIES: Record<string, number> = {
  PROSPECTING: 10,
  QUALIFICATION: 20,
  PROPOSAL: 40,
  NEGOTIATION: 70,
  WON: 100,
  LOST: 0,
};

const inputClass =
  "w-full px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)";
const labelClass =
  "block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const sectionHeadingClass =
  "text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-200/90 dark:border-slate-800 pb-2";

export function DealForm({
  initialData,
  accounts,
  contacts,
  employees,
}: DealFormProps) {
  const router = useRouter();
  const isEdit = !!initialData;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [name, setName] = useState(initialData?.name || "");
  const [stage, setStage] = useState(initialData?.stage || "PROSPECTING");
  const [probability, setProbability] = useState(
    initialData?.probability || 10,
  );

  // Auto-update probability when stage changes
  const handleStageChange = (newStage: string) => {
    setStage(newStage);
    if (STAGE_PROBABILITIES[newStage] !== undefined) {
      setProbability(STAGE_PROBABILITIES[newStage]);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Deal Name is required");
      return;
    }

    setIsSubmitting(true);
    const fd = new FormData(e.currentTarget);
    fd.append("probability", probability.toString());

    const res = isEdit
      ? await updateDealAction(initialData.id, fd)
      : await createDealAction(fd);

    setIsSubmitting(false);

    if (res.ok) {
      toast.success(
        isEdit ? "Deal updated successfully" : "Deal created successfully",
      );
      router.push(isEdit ? `/crm/deals/${initialData.id}` : "/crm/deals");
    } else {
      toast.error(res.error);
    }
  };

  const stagesList = [
    "PROSPECTING",
    "QUALIFICATION",
    "PROPOSAL",
    "NEGOTIATION",
    "WON",
    "LOST",
  ];
  const serviceTypes = [
    "Freight Forwarding",
    "Customs Clearance",
    "Transportation",
    "Warehousing",
    "CHA Service",
    "Project Cargo",
    "Documentation",
  ];
  const logisticsCategories = ["Import", "Export"];

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 max-w-5xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs"
    >
      {/* ─── SECTION: BASIC INFO ────────────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <Landmark className="size-4 text-(--frappe-primary)" />
          <span>Deal Information</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Deal Name *</label>
            <input
              type="text"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Adarsh Freight Deal"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>Owner *</label>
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
          <div>
            <label className={labelClass}>Account (Company) *</label>
            <select
              name="accountId"
              defaultValue={initialData?.accountId || ""}
              className={inputClass}
              required
            >
              <option value="">Link Account</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Primary Contact</label>
            <select
              name="contactId"
              defaultValue={initialData?.contactId || ""}
              className={inputClass}
            >
              <option value="">Link Contact</option>
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ─── SECTION: STAGING & METRICS ───────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <Tag className="size-4 text-(--frappe-primary)" />
          <span>Stage &amp; Valuation</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Deal Stage</label>
            <select
              name="stage"
              value={stage}
              onChange={(e) => handleStageChange(e.target.value)}
              className={inputClass}
            >
              {stagesList.map((st) => (
                <option key={st} value={st}>
                  {st.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Deal Value (INR)</label>
            <input
              type="number"
              name="amount"
              defaultValue={initialData?.amount || ""}
              placeholder="e.g. 150000"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Probability (%)</label>
            <input
              type="number"
              value={probability}
              onChange={(e) =>
                setProbability(
                  Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)),
                )
              }
              placeholder="e.g. 40"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Expected Close Date</label>
            <input
              type="date"
              name="expectedCloseDate"
              defaultValue={
                initialData?.expectedCloseDate
                  ? new Date(initialData.expectedCloseDate)
                      .toISOString()
                      .split("T")[0]
                  : ""
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Next Follow Up Date</label>
            <input
              type="date"
              name="nextFollowUpDate"
              defaultValue={
                initialData?.nextFollowUpDate
                  ? new Date(initialData.nextFollowUpDate)
                      .toISOString()
                      .split("T")[0]
                  : ""
              }
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* ─── SECTION: LOGISTICS & CATEGORIES ────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <Landmark className="size-4 text-(--frappe-primary)" />
          <span>Logistics &amp; Shipping Details</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Service Type</label>
            <select
              name="serviceType"
              defaultValue={initialData?.serviceType || "Freight Forwarding"}
              className={inputClass}
            >
              {serviceTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Logistics Category</label>
            <select
              name="logisticsCategory"
              defaultValue={initialData?.logisticsCategory || "Import"}
              className={inputClass}
            >
              {logisticsCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Competitor</label>
            <input
              type="text"
              name="competitor"
              defaultValue={initialData?.competitor || ""}
              placeholder="e.g. DHL, FedEx"
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Description / Lost Reason */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Description</label>
          <textarea
            name="description"
            defaultValue={initialData?.description || ""}
            placeholder="Log key specifications or client demands..."
            rows={3}
            className={`${inputClass} resize-y`}
          />
        </div>
        <div>
          <label className={labelClass}>Reason for Loss</label>
          <textarea
            name="lostReason"
            defaultValue={initialData?.lostReason || ""}
            placeholder="Specify reason if deal is lost..."
            rows={3}
            className={`${inputClass} resize-y`}
          />
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3.5 pt-4 border-t border-slate-200/90 dark:border-slate-800">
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
            {isSubmitting ? "Saving..." : isEdit ? "Update Deal" : "Save Deal"}
          </span>
        </button>
      </div>
    </form>
  );
}
