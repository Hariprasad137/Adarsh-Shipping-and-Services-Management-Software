"use client";

import { useState, useEffect } from "react";

type Profile = {
  preferredRoles: string[];
  preferredLocations: string[];
  workplacePreference: string;
  employmentTypes: string[];
  seniority: string | null;
  totalExpYears: number | null;
  skills: string[];
  noticePeriodDays: number | null;
  compensationMin: number | null;
  compensationMax: number | null;
  compensationCcy: string;
  relocationOpen: boolean;
  alertsEnabled: boolean;
  alertFrequency: string;
};

const DEFAULT: Profile = {
  preferredRoles: [],
  preferredLocations: [],
  workplacePreference: "ANY",
  employmentTypes: [],
  seniority: null,
  totalExpYears: null,
  skills: [],
  noticePeriodDays: null,
  compensationMin: null,
  compensationMax: null,
  compensationCcy: "INR",
  relocationOpen: false,
  alertsEnabled: true,
  alertFrequency: "WEEKLY",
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

function TagInput({
  label,
  values,
  onChange,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
  placeholder: string;
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <div className="flex min-h-10 flex-wrap gap-1 rounded-lg border border-(--frappe-primary-soft-border) bg-slate-50 dark:bg-slate-800/40 p-2">
        {values.map((v) => (
          <span
            key={v}
            className="flex items-center gap-1 rounded-lg bg-(--frappe-primary-soft) px-2 py-0.5 text-xs text-(--frappe-primary-strong)"
          >
            {v}
            <button
              type="button"
              onClick={() => onChange(values.filter((x) => x !== v))}
              className="text-(--frappe-primary) opacity-60 hover:opacity-100"
            >
              ×
            </button>
          </span>
        ))}
        <input
          type="text"
          placeholder={placeholder}
          className="min-w-24 flex-1 border-none bg-transparent px-1 text-xs text-slate-700 dark:text-slate-200 focus:outline-none"
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              const val = (e.target as HTMLInputElement).value.trim();
              if (val && !values.includes(val)) onChange([...values, val]);
              (e.target as HTMLInputElement).value = "";
            }
          }}
        />
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Press Enter or comma to add
      </p>
    </div>
  );
}

export default function CareerProfilePage() {
  const [profile, setProfile] = useState<Profile>(DEFAULT);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/recruit/jobseeker/profile")
      .then((r) => r.json())
      .then((d) => {
        if (d.data) setProfile({ ...DEFAULT, ...d.data });
        setLoading(false);
      });
  }, []);

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) =>
    setProfile((p) => ({ ...p, [k]: v }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/recruit/jobseeker/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  if (loading)
    return <p className="text-sm text-slate-500 dark:text-slate-400">Loading profile...</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Career Profile
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Private job search preferences — not visible to your employer
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Job Preferences</h3>
          <div className="space-y-4">
            <TagInput
              label="Preferred Roles"
              values={profile.preferredRoles}
              onChange={(v) => set("preferredRoles", v)}
              placeholder="e.g. Product Manager"
            />
            <TagInput
              label="Preferred Locations"
              values={profile.preferredLocations}
              onChange={(v) => set("preferredLocations", v)}
              placeholder="e.g. Mumbai, Remote"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Workplace Preference</FieldLabel>
                <select
                  value={profile.workplacePreference}
                  onChange={(e) => set("workplacePreference", e.target.value)}
                  className={selectClass}
                >
                  <option value="ANY">Any</option>
                  <option value="REMOTE">Remote</option>
                  <option value="HYBRID">Hybrid</option>
                  <option value="ONSITE">On-site</option>
                </select>
              </div>
              <div>
                <FieldLabel>Seniority</FieldLabel>
                <select
                  value={profile.seniority ?? ""}
                  onChange={(e) => set("seniority", e.target.value || null)}
                  className={selectClass}
                >
                  <option value="">Any</option>
                  <option value="ENTRY">Entry Level</option>
                  <option value="MID">Mid Level</option>
                  <option value="SENIOR">Senior</option>
                  <option value="LEAD">Lead / Manager</option>
                  <option value="EXECUTIVE">Executive</option>
                </select>
              </div>
            </div>
            <div>
              <FieldLabel>Total Experience (years)</FieldLabel>
              <input
                type="number"
                min={0}
                max={60}
                value={profile.totalExpYears ?? ""}
                onChange={(e) =>
                  set(
                    "totalExpYears",
                    e.target.value ? Number(e.target.value) : null,
                  )
                }
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Skills</h3>
          <TagInput
            label="Skills"
            values={profile.skills}
            onChange={(v) => set("skills", v)}
            placeholder="e.g. Python, Project Management"
          />
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Compensation</h3>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel>Currency</FieldLabel>
              <select
                value={profile.compensationCcy}
                onChange={(e) => set("compensationCcy", e.target.value)}
                className={selectClass}
              >
                <option value="INR">INR</option>
                <option value="USD">USD</option>
                <option value="AED">AED</option>
              </select>
            </div>
            <div>
              <FieldLabel>Min (annual)</FieldLabel>
              <input
                type="number"
                min={0}
                value={profile.compensationMin ?? ""}
                onChange={(e) =>
                  set(
                    "compensationMin",
                    e.target.value ? Number(e.target.value) : null,
                  )
                }
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Max (annual)</FieldLabel>
              <input
                type="number"
                min={0}
                value={profile.compensationMax ?? ""}
                onChange={(e) =>
                  set(
                    "compensationMax",
                    e.target.value ? Number(e.target.value) : null,
                  )
                }
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <FieldLabel>Notice Period (days)</FieldLabel>
            <input
              type="number"
              min={0}
              max={365}
              value={profile.noticePeriodDays ?? ""}
              onChange={(e) =>
                set(
                  "noticePeriodDays",
                  e.target.value ? Number(e.target.value) : null,
                )
              }
              className={inputClass}
              placeholder="0 = immediate joiner"
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={profile.relocationOpen}
              onChange={(e) => set("relocationOpen", e.target.checked)}
              className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
            />
            Open to relocation
          </label>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Job Alerts</h3>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={profile.alertsEnabled}
              onChange={(e) => set("alertsEnabled", e.target.checked)}
              className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
            />
            Enable job alerts
          </label>
          {profile.alertsEnabled && (
            <div>
              <FieldLabel>Frequency</FieldLabel>
              <select
                value={profile.alertFrequency}
                onChange={(e) => set("alertFrequency", e.target.value)}
                className={selectClass}
              >
                <option value="INSTANT">Instant</option>
                <option value="DAILY">Daily digest</option>
                <option value="WEEKLY">Weekly digest</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="py-2.5 px-5 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
          {saved && (
            <span className="text-sm text-emerald-600 dark:text-emerald-400">Saved!</span>
          )}
        </div>
      </form>
    </div>
  );
}
