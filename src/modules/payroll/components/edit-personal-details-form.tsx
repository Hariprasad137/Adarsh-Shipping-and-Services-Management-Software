"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { PeopleControlInput } from "@/modules/people/components";
import { updatePayrollEmployeePersonalDetailsAction } from "@/modules/payroll/employee-personal-statutory-actions";

// Zoho reference page 00138: standard disability categories under the
// Rights of Persons with Disabilities Act, 2016 — the same list Zoho
// Payroll's "Differently Abled Type" dropdown offers.
const DIFFERENTLY_ABLED_TYPES = [
  "Blindness",
  "Low Vision",
  "Leprosy Cured Persons",
  "Hearing Impairment",
  "Locomotor Disability",
  "Dwarfism",
  "Intellectual Disability",
  "Mental Illness",
  "Autism Spectrum Disorder",
  "Cerebral Palsy",
  "Muscular Dystrophy",
  "Chronic Neurological Conditions",
  "Specific Learning Disabilities",
  "Multiple Sclerosis",
  "Speech and Language Disability",
  "Thalassemia",
  "Hemophilia",
  "Sickle Cell Disease",
  "Multiple Disabilities",
  "Acid Attack Victim",
  "Parkinson's Disease",
];

const selectClass =
  "w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20";
const btnSecondary =
  "py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";

export type PersonalDetailsFormInitial = {
  employeeId: string;
  dob: string | null;
  pan: string | null;
  fatherName: string;
  differentlyAbledType: string;
  personalEmail: string;
  presentAddress: string;
  presentStateCode: string;
};

export function EditPersonalDetailsForm({ initial }: { initial: PersonalDetailsFormInitial }) {
  const router = useRouter();
  const [form, setForm] = React.useState({
    fatherName: initial.fatherName,
    differentlyAbledType: initial.differentlyAbledType,
    personalEmail: initial.personalEmail,
    presentAddress: initial.presentAddress,
    presentStateCode: initial.presentStateCode,
  });
  const [isSaving, setIsSaving] = React.useState(false);

  const backHref = `/payroll/employees/${initial.employeeId}`;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const response = await updatePayrollEmployeePersonalDetailsAction({
        employeeId: initial.employeeId,
        ...form,
      });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Personal details saved");
      router.push(backHref);
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">Date of Birth</span>
          <PeopleControlInput value={initial.dob ?? ""} disabled placeholder="dd/mm/yyyy" />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Synced from the HRMS employee profile — edit there to change it.
          </span>
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">PAN</span>
          <PeopleControlInput value={initial.pan ?? ""} disabled placeholder="AAAAA0000A" />
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Synced from the HRMS employee profile — edit there to change it.
          </span>
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">Father&apos;s Name *</span>
          <PeopleControlInput
            value={form.fatherName}
            onChange={(e) => setForm((f) => ({ ...f, fatherName: e.target.value }))}
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">Differently Abled Type</span>
          <select
            value={form.differentlyAbledType}
            onChange={(e) => setForm((f) => ({ ...f, differentlyAbledType: e.target.value }))}
            className={selectClass}
          >
            <option value="">None</option>
            {DIFFERENTLY_ABLED_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
      </div>

      <label className="block space-y-1 text-sm">
        <span className="font-medium text-slate-900 dark:text-slate-100">Personal Email Address</span>
        <PeopleControlInput
          type="email"
          value={form.personalEmail}
          onChange={(e) => setForm((f) => ({ ...f, personalEmail: e.target.value }))}
          placeholder="abc@xyz.com"
        />
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block space-y-1 text-sm sm:col-span-2">
          <span className="font-medium text-slate-900 dark:text-slate-100">Residential Address</span>
          <PeopleControlInput
            value={form.presentAddress}
            onChange={(e) => setForm((f) => ({ ...f, presentAddress: e.target.value }))}
            placeholder="Address line"
          />
        </label>
        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-900 dark:text-slate-100">State</span>
          <PeopleControlInput
            value={form.presentStateCode}
            onChange={(e) => setForm((f) => ({ ...f, presentStateCode: e.target.value }))}
          />
        </label>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={() => router.push(backHref)} className={btnSecondary}>
          Cancel
        </button>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={isSaving || !form.fatherName.trim()}
          className={btnPrimary}
        >
          {isSaving ? "Saving…" : "Save"}
        </button>
      </div>
    </div>
  );
}
