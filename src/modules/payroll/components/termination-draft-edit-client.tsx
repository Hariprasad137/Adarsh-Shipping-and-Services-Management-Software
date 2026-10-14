"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, Plus, Trash2 } from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { PeopleControlInput } from "@/modules/people/components";

const btnSecondary =
  "py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60";
const btnSecondarySm =
  "inline-flex items-center gap-1 py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";
const btnIcon =
  "inline-flex items-center justify-center size-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-all disabled:opacity-60";
import {
  updateTerminationDraftAction,
  finalizeTerminationDraftAction,
  discardTerminationDraftAction,
} from "@/modules/hrms/termination-actions";
import type { TerminationDraftEntry } from "@/modules/hrms/termination-payroll";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" }).format(new Date(value));
}
function toDateInput(value: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

function Panel({ className = "", ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${className}`}
      {...props}
    />
  );
}

function SectionHeading({
  index,
  title,
  description,
}: {
  index?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <header>
      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {index ? <span className="mr-2 text-(--frappe-primary)">{index}</span> : null}
        {title}
      </h2>
      {description ? (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
      ) : null}
    </header>
  );
}

function InfoAlert({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50 dark:bg-sky-500/10 px-4 py-3 text-sm text-sky-800 dark:text-sky-300"
    >
      {children}
    </div>
  );
}

const EARNING_FIELDS: Array<{ key: keyof TerminationDraftEntry; label: string }> = [
  { key: "bonus", label: "Bonus" },
  { key: "stipend", label: "Stipend" },
  { key: "overtime", label: "Overtime" },
  { key: "leaveEncashment", label: "Leave Encashment" },
  { key: "incentives", label: "Incentives" },
  { key: "gratuity", label: "Gratuity" },
];

// Phase 34: Zoho reference page 00068 — termination pre-finalize Edit screen.
// Renders one card per selected employee (Pay Period/Base Days/Payable
// Days/+Add LOP/+Adjust Past LOP/Additional Earnings/Deductions/Notice Pay),
// plus a shared Pay Date and Notes for the whole draft. Reset restores the
// last-saved values; Save Draft persists without posting; Save and Continue
// finalizes into a real, GL-posted PayrollBatch.
export function TerminationDraftEditClient({
  draftId,
  payDate: initialPayDate,
  notes: initialNotes,
  entries: initialEntries,
}: {
  draftId: string;
  payDate: string | null;
  notes: string | null;
  entries: TerminationDraftEntry[];
}) {
  const router = useRouter();
  const [payDate, setPayDate] = React.useState(toDateInput(initialPayDate));
  const [notes, setNotes] = React.useState(initialNotes ?? "");
  const [entries, setEntries] = React.useState<TerminationDraftEntry[]>(initialEntries);
  const [lopOpen, setLopOpen] = React.useState<Record<string, boolean>>({});
  const [isSavingDraft, setIsSavingDraft] = React.useState(false);
  const [isFinalizing, setIsFinalizing] = React.useState(false);
  const [isDiscarding, setIsDiscarding] = React.useState(false);

  function updateEntry(employeeId: string, patch: Partial<TerminationDraftEntry>) {
    setEntries((prev) => prev.map((e) => (e.employeeId === employeeId ? { ...e, ...patch } : e)));
  }

  function handleReset() {
    setPayDate(toDateInput(initialPayDate));
    setNotes(initialNotes ?? "");
    setEntries(initialEntries);
    toast.info("Reverted to the last saved draft.");
  }

  async function handleSaveDraft() {
    setIsSavingDraft(true);
    try {
      const response = await updateTerminationDraftAction(draftId, { payDate: payDate || undefined, notes, entries });
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Draft saved.");
      router.refresh();
    } finally {
      setIsSavingDraft(false);
    }
  }

  async function handleSaveAndContinue() {
    setIsFinalizing(true);
    try {
      const saveResponse = await updateTerminationDraftAction(draftId, { payDate: payDate || undefined, notes, entries });
      if (!saveResponse.ok) {
        toast.error(saveResponse.error);
        return;
      }
      await finalizeTerminationDraftAction(draftId);
      // finalizeTerminationDraftAction calls redirect() on success, which
      // Next.js implements by throwing a special error (digest starting
      // "NEXT_REDIRECT") that the framework intercepts to perform the
      // navigation — it must be rethrown, not swallowed as a real error.
    } catch (error) {
      const digest = (error as { digest?: string } | null)?.digest;
      if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw error;
      toast.error(error instanceof Error ? error.message : "Failed to finalize settlement");
    } finally {
      setIsFinalizing(false);
    }
  }

  async function handleDiscard() {
    setIsDiscarding(true);
    try {
      const response = await discardTerminationDraftAction(draftId);
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Draft discarded.");
      router.push("/payroll/pay-runs");
    } finally {
      setIsDiscarding(false);
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/payroll/pay-runs"
        className="inline-flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to Pay Runs
      </Link>

      <Panel className="space-y-4 p-5">
        <SectionHeading
          index="01"
          title={entries.length > 1 ? "Edit Bulk Termination Payroll" : "Edit Final Settlement Payroll"}
          description="Review Pay Date, days, earnings, deductions and notice pay before finalizing."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Pay Date</span>
            <PeopleControlInput type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-900 dark:text-slate-100">Notes</span>
            <PeopleControlInput value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes for this settlement" />
          </label>
        </div>
      </Panel>

      {entries.map((entry) => (
        <Panel key={entry.employeeId} className="space-y-4 p-5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {entry.employeeName} <span className="text-xs font-normal text-slate-500 dark:text-slate-400">#{entry.employeeNumber}</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Last Day of Work: {formatDate(entry.lastWorkingDay)} | Pay Period: {formatDate(entry.lastWorkingDay)}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">Base Days</span>
              <PeopleControlInput
                type="number"
                value={String(entry.baseDays)}
                onChange={(e) => updateEntry(entry.employeeId, { baseDays: Number(e.target.value) || 0 })}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-900 dark:text-slate-100">Payable Days</span>
              <PeopleControlInput
                type="number"
                value={String(entry.payableDays)}
                onChange={(e) => updateEntry(entry.employeeId, { payableDays: Number(e.target.value) || 0 })}
              />
            </label>
            <div className="space-y-1 text-sm">
              {/* eslint-disable-next-line no-restricted-syntax -- inline expand toggle, not a standard action button */}
              <button
                type="button"
                onClick={() => setLopOpen((prev) => ({ ...prev, [entry.employeeId]: !prev[entry.employeeId] }))}
                className="flex items-center gap-1 font-medium text-(--frappe-primary-strong)"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Add LOP
                <ChevronDown
                  className={`size-3.5 transition-transform ${lopOpen[entry.employeeId] ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
              {lopOpen[entry.employeeId] ? (
                <PeopleControlInput
                  type="number"
                  value={String(entry.lopDays)}
                  onChange={(e) => updateEntry(entry.employeeId, { lopDays: Number(e.target.value) || 0 })}
                  placeholder="LOP days"
                />
              ) : null}
              <p className="pt-1 text-xs text-slate-500 dark:text-slate-400" title="No separate past-period LOP register exists for exited employees in this system yet.">
                + Adjust Past LOP — not supported yet
              </p>
            </div>
          </div>

          <section>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Additional Earnings</p>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {EARNING_FIELDS.map((field) => (
                <label key={String(field.key)} className="block space-y-1 text-sm">
                  <span className="text-slate-900 dark:text-slate-100">{field.label}</span>
                  <PeopleControlInput
                    type="number"
                    value={String(entry[field.key] as number)}
                    onChange={(e) => updateEntry(entry.employeeId, { [field.key]: Number(e.target.value) || 0 } as Partial<TerminationDraftEntry>)}
                  />
                </label>
              ))}
            </div>
          </section>

          <section>
            <p className="text-xs font-semibold uppercase tracking-wide text-rose-600 dark:text-rose-400">Deductions</p>
            <div className="mt-2 space-y-2">
              {entry.deductions.map((d, index) => (
                <div key={index} className="flex items-center gap-2">
                  <PeopleControlInput
                    value={d.label}
                    placeholder="Label"
                    onChange={(e) => {
                      const next = entry.deductions.map((row, i) => (i === index ? { ...row, label: e.target.value } : row));
                      updateEntry(entry.employeeId, { deductions: next });
                    }}
                    className="flex-1"
                  />
                  <PeopleControlInput
                    type="number"
                    value={String(d.amount)}
                    placeholder="Amount"
                    onChange={(e) => {
                      const next = entry.deductions.map((row, i) => (i === index ? { ...row, amount: Number(e.target.value) || 0 } : row));
                      updateEntry(entry.employeeId, { deductions: next });
                    }}
                    className="w-32"
                  />
                  <button
                    type="button"
                    onClick={() => updateEntry(entry.employeeId, { deductions: entry.deductions.filter((_, i) => i !== index) })}
                    aria-label="Remove deduction"
                    className={btnIcon}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => updateEntry(entry.employeeId, { deductions: [...entry.deductions, { label: "", amount: 0 }] })}
                className={btnSecondarySm}
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Add Deduction
              </button>
            </div>
          </section>

          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Notice Pay</legend>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              {(["NONE", "PAY", "RECOVER"] as const).map((mode) => (
                <label key={mode} className="flex items-center gap-2">
                  {/* eslint-disable-next-line no-restricted-syntax -- native radio group, not a text field */}
                  <input
                    type="radio"
                    checked={(entry.noticePay?.mode ?? "NONE") === mode}
                    onChange={() =>
                      updateEntry(entry.employeeId, {
                        noticePay: mode === "NONE" ? null : { mode, amount: entry.noticePay?.amount ?? 0 },
                      })
                    }
                  />
                  {mode === "NONE" ? "None" : mode === "PAY" ? "Pay in lieu" : "Recover from employee"}
                </label>
              ))}
              {entry.noticePay ? (
                <PeopleControlInput
                  type="number"
                  value={String(entry.noticePay.amount)}
                  onChange={(e) =>
                    updateEntry(entry.employeeId, {
                      noticePay: { mode: entry.noticePay!.mode, amount: Number(e.target.value) || 0 },
                    })
                  }
                  placeholder="Amount"
                  className="w-32"
                />
              ) : null}
            </div>
          </fieldset>
        </Panel>
      ))}

      <InfoAlert>
        Statutory deduction recompute on the prorated amount is not applied here — additional
        earnings/deductions post as entered (Phase 26 work). &quot;Save Draft&quot; keeps this on the
        draft table only; nothing is posted to Accounting until &quot;Save and Continue&quot;.
      </InfoAlert>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={handleDiscard} disabled={isDiscarding} className={btnSecondary}>
          {isDiscarding ? "Discarding…" : "Discard Draft"}
        </button>
        <div className="flex items-center gap-2">
          <button type="button" onClick={handleReset} className={btnSecondary}>
            Reset
          </button>
          <button type="button" onClick={() => void handleSaveDraft()} disabled={isSavingDraft} className={btnSecondary}>
            {isSavingDraft ? "Saving…" : "Save Draft"}
          </button>
          <button type="button" onClick={() => void handleSaveAndContinue()} disabled={isFinalizing} className={btnPrimary}>
            {isFinalizing ? "Finalizing…" : "Save and Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}
