"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type Duplicate = {
  id: string;
  fullName: string;
  email: string | null;
  candidateNumber: string;
};

const cardClass =
  "space-y-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
      {children}
    </label>
  );
}

export default function NewCandidatePage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [duplicates, setDuplicates] = useState<Duplicate[]>([]);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    currentTitle: "",
    currentCompany: "",
    linkedinUrl: "",
    source: "DIRECT",
    sourceMeta: "",
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setDuplicates([]);
    const res = await fetch("/api/recruit/candidates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.ok && data.data?.duplicates?.length) {
      setDuplicates(data.data.duplicates);
      setSaving(false);
      return;
    }
    if (res.status === 201) {
      router.push(`/hrms/recruit/employer/candidates/${data.data?.id ?? ""}`);
    } else {
      setError(data.error ?? "Failed to create candidate");
      setSaving(false);
    }
  };

  const proceedAnyway = async () => {
    setSaving(true);
    setDuplicates([]);
    const res = await fetch("/api/recruit/candidates?force=true", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (res.status === 201) {
      router.push(`/hrms/recruit/employer/candidates/${data.data?.id}`);
    } else {
      setError(data.error ?? "Failed");
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Add Candidate
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Create a new candidate profile in the talent pool
        </p>
      </div>

      {duplicates.length > 0 && (
        <div className="space-y-3 rounded-xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/20 p-4">
          <p className="text-sm font-bold text-amber-700 dark:text-amber-400">
            Possible duplicate candidates found:
          </p>
          <ul className="space-y-1">
            {duplicates.map((d) => (
              <li
                key={d.id}
                className="flex items-center justify-between text-sm"
              >
                <span className="text-slate-700 dark:text-slate-200">
                  {d.fullName} {d.email ? `· ${d.email}` : ""}{" "}
                  <span className="ml-1 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {d.candidateNumber}
                  </span>
                </span>
                <Link
                  href={`/hrms/recruit/employer/candidates/${d.id}`}
                  className="text-(--frappe-primary) hover:underline"
                >
                  View
                </Link>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={proceedAnyway}
            disabled={saving}
            className="py-2.5 px-4 bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm rounded-xl shadow-lg shadow-amber-500/25 transition-all active:scale-[0.99] disabled:opacity-60"
          >
            Create Anyway
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Personal Information</h3>
          <div className="space-y-3">
            <div>
              <FieldLabel>Full Name *</FieldLabel>
              <input
                required
                value={form.fullName}
                onChange={(e) => set("fullName", e.target.value)}
                placeholder="Jane Smith"
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Email</FieldLabel>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                  placeholder="jane@example.com"
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel>Phone</FieldLabel>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                  placeholder="+91 9999999999"
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <FieldLabel>LinkedIn URL</FieldLabel>
              <input
                type="url"
                value={form.linkedinUrl}
                onChange={(e) => set("linkedinUrl", e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Professional Details</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Current Title</FieldLabel>
              <input
                value={form.currentTitle}
                onChange={(e) => set("currentTitle", e.target.value)}
                placeholder="Senior Engineer"
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Current Company</FieldLabel>
              <input
                value={form.currentCompany}
                onChange={(e) => set("currentCompany", e.target.value)}
                placeholder="Acme Corp"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Source</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Source</FieldLabel>
              <select
                value={form.source}
                onChange={(e) => set("source", e.target.value)}
                className={selectClass}
              >
                <option value="DIRECT">Direct Application</option>
                <option value="REFERRAL">Referral</option>
                <option value="JOB_BOARD">Job Board</option>
                <option value="AGENCY">Agency</option>
                <option value="LINKEDIN">LinkedIn</option>
                <option value="CAMPUS">Campus Hire</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
            <div>
              <FieldLabel>Source Details</FieldLabel>
              <input
                value={form.sourceMeta}
                onChange={(e) => set("sourceMeta", e.target.value)}
                placeholder="Referral name, job board, etc."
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
          <button
            type="submit"
            disabled={saving}
            className="py-2.5 px-5 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Add Candidate"}
          </button>
          <Link
            href="/hrms/recruit/employer/candidates"
            className="py-2.5 px-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
