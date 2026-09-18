"use client";

import { Button, ButtonLink } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/native-select";
import { DateInput } from "@/components/ui/date-input";
import { useState } from "react";
import { useRouter } from "next/navigation";

const cardClass =
  "space-y-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const textareaClass =
  "w-full resize-y rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
      {children}
    </label>
  );
}

export default function NewJobPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    department: "",
    location: "",
    workplaceType: "ONSITE",
    employmentType: "FULL_TIME",
    headcount: 1,
    descriptionMd: "",
    requirementsMd: "",
    salaryMin: "",
    salaryMax: "",
    salaryCcy: "INR",
    targetFillDate: "",
  });

  const set = (k: string, v: string | number) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/recruit/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        headcount: Number(form.headcount),
        salaryMin: form.salaryMin ? Number(form.salaryMin) : undefined,
        salaryMax: form.salaryMax ? Number(form.salaryMax) : undefined,
        targetFillDate: form.targetFillDate || undefined,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      router.push(`/hrms/recruit/employer/jobs/${data.data?.id ?? ""}`);
    } else {
      const d = await res.json();
      setError(d.error ?? "Failed to create job");
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Post a Job
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Create a new job opening and start the hiring pipeline
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Role Details</h3>
          <div className="space-y-3">
            <div>
              <FieldLabel>Job Title *</FieldLabel>
              <input
                required
                value={form.title}
                onChange={(e) => set("title", e.target.value)}
                placeholder="e.g. Senior Customs Officer"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Department</FieldLabel>
                <input
                  value={form.department}
                  onChange={(e) => set("department", e.target.value)}
                  placeholder="e.g. Operations"
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel>Location</FieldLabel>
                <input
                  value={form.location}
                  onChange={(e) => set("location", e.target.value)}
                  placeholder="e.g. Mumbai"
                  className={inputClass}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Workplace Type</FieldLabel>
                <NativeSelect
                  value={form.workplaceType}
                  onChange={(e) => set("workplaceType", e.target.value)}
                  className={selectClass}
                >
                  <option value="ONSITE">On-site</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="REMOTE">Remote</option>
                </NativeSelect>
              </div>
              <div>
                <FieldLabel>Employment Type</FieldLabel>
                <NativeSelect
                  value={form.employmentType}
                  onChange={(e) => set("employmentType", e.target.value)}
                  className={selectClass}
                >
                  <option value="FULL_TIME">Full Time</option>
                  <option value="PART_TIME">Part Time</option>
                  <option value="CONTRACT">Contract</option>
                  <option value="INTERNSHIP">Internship</option>
                </NativeSelect>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Headcount</FieldLabel>
                <input
                  type="number"
                  min={1}
                  value={form.headcount}
                  onChange={(e) => set("headcount", e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel>Target Fill Date</FieldLabel>
                <DateInput
                  value={form.targetFillDate}
                  onChange={(e) => set("targetFillDate", e.target.value)}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Job Description</h3>
          <div className="space-y-3">
            <div>
              <FieldLabel>Description (Markdown)</FieldLabel>
              <textarea
                rows={6}
                value={form.descriptionMd}
                onChange={(e) => set("descriptionMd", e.target.value)}
                placeholder="Describe the role, responsibilities, and team..."
                className={textareaClass}
              />
            </div>
            <div>
              <FieldLabel>Requirements (Markdown)</FieldLabel>
              <textarea
                rows={4}
                value={form.requirementsMd}
                onChange={(e) => set("requirementsMd", e.target.value)}
                placeholder="List qualifications, skills, and experience..."
                className={textareaClass}
              />
            </div>
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Compensation</h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel>Currency</FieldLabel>
              <NativeSelect
                value={form.salaryCcy}
                onChange={(e) => set("salaryCcy", e.target.value)}
                className={selectClass}
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="AED">AED</option>
                <option value="EUR">EUR</option>
              </NativeSelect>
            </div>
            <div>
              <FieldLabel>Min (annual)</FieldLabel>
              <input
                type="number"
                min={0}
                value={form.salaryMin}
                onChange={(e) => set("salaryMin", e.target.value)}
                placeholder="0"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Max (annual)</FieldLabel>
              <input
                type="number"
                min={0}
                value={form.salaryMax}
                onChange={(e) => set("salaryMax", e.target.value)}
                placeholder="0"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-300/60 bg-rose-50 dark:bg-rose-950/20 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <Button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Post Job"}
          </Button>
          <ButtonLink href="/hrms/recruit/employer/jobs" variant="outline">
            Cancel
          </ButtonLink>
        </div>
      </form>
    </div>
  );
}
