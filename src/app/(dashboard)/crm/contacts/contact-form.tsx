"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import {
  createContactAction,
  updateContactAction,
} from "@/modules/crm/actions";
import { Save, User, Mail, Tag } from "lucide-react";

interface Option {
  id: string;
  name: string;
}

interface ContactFormProps {
  initialData?: any;
  accounts: Option[];
  employees: Option[];
}

const inputClass =
  "w-full px-3.5 py-2 bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-lg text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)";
const labelClass =
  "block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1.5";
const sectionHeadingClass =
  "text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 border-b border-slate-200/90 dark:border-slate-800 pb-2";

export function ContactForm({
  initialData,
  accounts,
  employees,
}: ContactFormProps) {
  const router = useRouter();
  const isEdit = !!initialData;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastName, setLastName] = useState(initialData?.lastName || "");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!lastName.trim()) {
      toast.error("Last Name is required");
      return;
    }

    setIsSubmitting(true);
    const fd = new FormData(e.currentTarget);

    const res = isEdit
      ? await updateContactAction(initialData.id, fd)
      : await createContactAction(fd);

    setIsSubmitting(false);

    if (res.ok) {
      toast.success(
        isEdit
          ? "Contact updated successfully"
          : "Contact created successfully",
      );
      router.push(isEdit ? `/crm/contacts/${initialData.id}` : "/crm/contacts");
    } else {
      toast.error(res.error);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-8 max-w-5xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-6 shadow-xs"
    >
      {/* ─── SECTION: BASIC INFO ────────────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <User className="size-4 text-(--frappe-primary)" />
          <span>Contact Identity</span>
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
            <label className={labelClass}>Last Name *</label>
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
            <label className={labelClass}>Linked Account (Company) *</label>
            <select
              name="accountId"
              defaultValue={initialData?.accountId || ""}
              className={inputClass}
              required
            >
              <option value="">Select Account</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Designation</label>
            <input
              type="text"
              name="designation"
              defaultValue={initialData?.designation || ""}
              placeholder="e.g. Purchase Manager"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Department</label>
            <input
              type="text"
              name="department"
              defaultValue={initialData?.department || ""}
              placeholder="e.g. Procurement / Import"
              className={inputClass}
            />
          </div>
          <div className="flex items-center gap-2.5 pt-6">
            <input
              type="checkbox"
              name="isDecisionMaker"
              value="true"
              defaultChecked={initialData?.isDecisionMaker}
              id="is-decision-maker"
              className="size-4 rounded border-slate-300 dark:border-slate-700 text-(--frappe-primary) focus:ring-0 focus:ring-offset-0 cursor-pointer"
            />
            <label
              htmlFor="is-decision-maker"
              className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide cursor-pointer select-none"
            >
              Key Decision Maker / CHA Liaison
            </label>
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
              placeholder="e.g. contact@domain.com"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Phone (Direct)</label>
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
        </div>
      </div>

      {/* ─── SECTION: ASSIGNMENT ────────────────────────────────────────── */}
      <div className="space-y-4">
        <h3 className={sectionHeadingClass}>
          <Tag className="size-4 text-(--frappe-primary)" />
          <span>Assignment &amp; Ownership</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Contact Owner *</label>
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
            <label className={labelClass}>Street Address</label>
            <input
              type="text"
              name="address"
              defaultValue={initialData?.address || ""}
              placeholder="e.g. Chennai Office details"
              className={inputClass}
            />
          </div>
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
            {isSubmitting
              ? "Saving..."
              : isEdit
                ? "Update Contact"
                : "Save Contact"}
          </span>
        </button>
      </div>
    </form>
  );
}
