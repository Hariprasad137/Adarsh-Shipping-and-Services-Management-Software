"use client";

import { useState, useEffect } from "react";

type Settings = {
  candidateNumberFormat?: string;
  applicationNumberFormat?: string;
  retentionDays?: number;
  consentText?: string | null;
  maxResumeSizeBytes?: number;
  duplicateCheckEmail?: boolean;
  duplicateCheckPhone?: boolean;
  duplicateCheckResumeHash?: boolean;
  aiProvider?: string;
  aiModel?: string;
  automationBatchSize?: number;
  jobSeekerEnabled?: boolean;
  shareExpiryDays?: number;
};

const DEFAULT: Settings = {
  candidateNumberFormat: "CAND-{YYYY}-{SEQ}",
  applicationNumberFormat: "APP-{YYYY}-{SEQ}",
  retentionDays: 365,
  consentText: null,
  maxResumeSizeBytes: 10485760,
  duplicateCheckEmail: true,
  duplicateCheckPhone: false,
  duplicateCheckResumeHash: false,
  aiProvider: "",
  aiModel: "",
  automationBatchSize: 50,
  jobSeekerEnabled: true,
  shareExpiryDays: 7,
};

const cardClass =
  "space-y-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const textareaClass =
  "w-full resize-y rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
      {children}
    </label>
  );
}

export default function RecruitSettingsPage() {
  const [settings, setSettings] = useState<Settings>(DEFAULT);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      try {
        const res = await fetch("/api/recruit/settings");
        const text = await res.text();
        const payload = text ? JSON.parse(text) : null;

        if (!res.ok) {
          const message =
            payload?.error?.message ??
            payload?.error ??
            "Failed to load settings";
          throw new Error(message);
        }

        const data =
          payload?.data && typeof payload.data === "object"
            ? payload.data
            : payload && typeof payload === "object"
              ? payload
              : null;

        if (!cancelled && data) {
          setSettings({ ...DEFAULT, ...data });
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load settings",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadSettings();

    return () => {
      cancelled = true;
    };
  }, []);

  const set = <K extends keyof Settings>(k: K, v: Settings[K]) =>
    setSettings((s) => ({ ...s, [k]: v }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/recruit/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } else {
      const text = await res.text();
      const payload = text ? JSON.parse(text) : null;
      setError(payload?.error?.message ?? payload?.error ?? "Failed to save");
    }
    setSaving(false);
  };

  if (loading)
    return <p className="text-sm text-slate-500 dark:text-slate-400">Loading settings...</p>;

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">
          Recruit Settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Organisation-wide configuration for the Recruit module
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Number Formats</h3>
          <div className="space-y-3">
            <div>
              <FieldLabel>Candidate Number Format</FieldLabel>
              <input
                value={settings.candidateNumberFormat ?? ""}
                onChange={(e) => set("candidateNumberFormat", e.target.value)}
                className={`${inputClass} font-mono`}
                placeholder="CAND-{YYYY}-{SEQ}"
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Use {"{YYYY}"} for year, {"{SEQ}"} for padded sequence
              </p>
            </div>
            <div>
              <FieldLabel>Application Number Format</FieldLabel>
              <input
                value={settings.applicationNumberFormat ?? ""}
                onChange={(e) => set("applicationNumberFormat", e.target.value)}
                className={`${inputClass} font-mono`}
                placeholder="APP-{YYYY}-{SEQ}"
              />
            </div>
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Data Retention &amp; Privacy</h3>
          <div className="space-y-3">
            <div>
              <FieldLabel>Candidate Data Retention (days)</FieldLabel>
              <input
                type="number"
                min={1}
                max={3650}
                value={settings.retentionDays ?? 365}
                onChange={(e) => set("retentionDays", Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel>Max Resume File Size (bytes)</FieldLabel>
              <input
                type="number"
                min={1048576}
                max={52428800}
                value={settings.maxResumeSizeBytes ?? 10485760}
                onChange={(e) =>
                  set("maxResumeSizeBytes", Number(e.target.value))
                }
                className={inputClass}
              />
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Current:{" "}
                {Math.round(
                  (settings.maxResumeSizeBytes ?? 10485760) / 1048576,
                )}{" "}
                MB
              </p>
            </div>
            <div>
              <FieldLabel>Private Share Expiry (days)</FieldLabel>
              <input
                type="number"
                min={1}
                max={90}
                value={settings.shareExpiryDays ?? 7}
                onChange={(e) => set("shareExpiryDays", Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div>
              <label className="mb-2 block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Candidate Consent Text
              </label>
              <textarea
                rows={4}
                value={settings.consentText ?? ""}
                onChange={(e) => set("consentText", e.target.value || null)}
                className={textareaClass}
                placeholder="By submitting, you agree that your information may be retained and processed for recruitment purposes..."
              />
            </div>
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Duplicate Detection</h3>
          <div className="space-y-2">
            {(
              [
                "duplicateCheckEmail",
                "duplicateCheckPhone",
                "duplicateCheckResumeHash",
              ] as const
            ).map((key) => (
              <label
                key={key}
                className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200"
              >
                <input
                  type="checkbox"
                  checked={settings[key] ?? false}
                  onChange={(e) => set(key, e.target.checked)}
                  className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                />
                {key === "duplicateCheckEmail" && "Check by email address"}
                {key === "duplicateCheckPhone" && "Check by phone number"}
                {key === "duplicateCheckResumeHash" &&
                  "Check by resume content hash"}
              </label>
            ))}
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">AI &amp; Automation</h3>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>AI Provider</FieldLabel>
                <input
                  value={settings.aiProvider ?? ""}
                  onChange={(e) => set("aiProvider", e.target.value)}
                  className={inputClass}
                  placeholder="anthropic"
                />
              </div>
              <div>
                <FieldLabel>AI Model</FieldLabel>
                <input
                  value={settings.aiModel ?? ""}
                  onChange={(e) => set("aiModel", e.target.value)}
                  className={inputClass}
                  placeholder="claude-sonnet-4-6"
                />
              </div>
            </div>
            <div>
              <FieldLabel>Automation Batch Size</FieldLabel>
              <input
                type="number"
                min={1}
                max={500}
                value={settings.automationBatchSize ?? 50}
                onChange={(e) =>
                  set("automationBatchSize", Number(e.target.value))
                }
                className={inputClass}
              />
            </div>
          </div>
        </div>

        <div className={cardClass}>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">Feature Flags</h3>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={settings.jobSeekerEnabled ?? true}
              onChange={(e) => set("jobSeekerEnabled", e.target.checked)}
              className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
            />
            Enable Job Seeker (Career) Workspace for employees
          </label>
        </div>

        {error && (
          <p className="rounded-xl border border-rose-300/60 bg-rose-50 dark:bg-rose-950/20 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </p>
        )}

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving}
            className="py-2.5 px-5 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
          {saved && (
            <span className="text-sm text-emerald-600 dark:text-emerald-400">Saved!</span>
          )}
        </div>
      </form>
    </div>
  );
}
