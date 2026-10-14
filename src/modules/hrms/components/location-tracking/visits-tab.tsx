"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "@/modules/notifications/client";
import { Input } from "@/components/ui/input";
import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";
import { LocationBadge, type LocationBadgeTone } from "./location-badge";
import { fetchJson } from "./shared";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";
const textareaClass =
  "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

type CrmAccountOption = { id: string; name: string };
type EmployeeOption = { id: string; name: string; designation?: string | null };

type Visit = {
  id: string;
  status: string;
  visitType: string;
  arrivalAt: string | null;
  startAt: string | null;
  endAt: string | null;
  durationMinutes: number | null;
  locationConfidence: string;
  account: { id: string; name: string } | null;
  employee: { id: string; name: string } | null;
};

const STATUS_VARIANT: Record<string, LocationBadgeTone> = {
  DETECTED: "warning",
  CONFIRMED: "accent",
  IN_PROGRESS: "accent",
  COMPLETED: "success",
  DISMISSED: "neutral",
};

function Field({ label, htmlFor, hint, required, children }: { label: string; htmlFor: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-700 dark:text-slate-300">
        {label}
        {required ? <span className="text-rose-500"> *</span> : null}
      </label>
      {children}
      {hint ? <p className="text-xs text-slate-500 dark:text-slate-400">{hint}</p> : null}
    </div>
  );
}

export function VisitsTab() {
  const [visits, setVisits] = useState<Visit[] | null>(null);
  const [readyForConfirmation, setReadyForConfirmation] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [accounts, setAccounts] = useState<CrmAccountOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [form, setForm] = useState({ userId: "", crmAccountId: "", purpose: "", contactPerson: "", notes: "", scheduledAt: "" });
  const [completingVisit, setCompletingVisit] = useState<Visit | null>(null);
  const [completeForm, setCompleteForm] = useState({ outcome: "", notes: "", followUpAt: "" });
  const [completing, setCompleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchJson<{ visits: Visit[]; readyForConfirmation: string[] }>("/api/hrms/location-tracking/visits");
      setVisits(data.visits);
      setReadyForConfirmation(data.readyForConfirmation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load visits");
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(load, 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  useEffect(() => {
    if (!modalOpen) return;
    fetchJson<CrmAccountOption[]>("/api/hrms/location-tracking/crm-accounts").then(setAccounts).catch(() => setAccounts([]));
    fetchJson<EmployeeOption[]>("/api/hrms/employees?active=true").then(setEmployees).catch(() => setEmployees([]));
  }, [modalOpen]);

  async function submit() {
    if (!form.userId || !form.crmAccountId) {
      toast.error("Employee and customer are required.");
      return;
    }
    setSaving(true);
    try {
      await fetchJson("/api/hrms/location-tracking/visits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: form.userId,
          crmAccountId: form.crmAccountId,
          purpose: form.purpose || undefined,
          contactPerson: form.contactPerson || undefined,
          notes: form.notes || undefined,
          scheduledAt: form.scheduledAt || undefined,
        }),
      });
      toast.success("Visit planned");
      setModalOpen(false);
      setForm({ userId: "", crmAccountId: "", purpose: "", contactPerson: "", notes: "", scheduledAt: "" });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create visit");
    } finally {
      setSaving(false);
    }
  }

  async function act(id: string, action: "confirm" | "dismiss") {
    try {
      await fetchJson(`/api/hrms/location-tracking/visits/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      toast.success(action === "confirm" ? "Visit confirmed" : "Visit dismissed");
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Action failed");
    }
  }

  async function submitCompletion() {
    if (!completingVisit) return;
    setCompleting(true);
    try {
      await fetchJson(`/api/hrms/location-tracking/visits/${completingVisit.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete",
          outcome: completeForm.outcome || undefined,
          notes: completeForm.notes || undefined,
          followUpAt: completeForm.followUpAt || undefined,
        }),
      });
      toast.success("Visit completed");
      setCompletingVisit(null);
      setCompleteForm({ outcome: "", notes: "", followUpAt: "" });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to complete visit");
    } finally {
      setCompleting(false);
    }
  }

  if (error && !visits) {
    return (
      <div className={`${cardClass} p-10 flex flex-col items-center text-center gap-3`}>
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <button onClick={load} className="py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all">
          Try again
        </button>
      </div>
    );
  }
  if (!visits) {
    return (
      <div className={`${cardClass} p-10 text-center text-sm text-slate-500 dark:text-slate-400`}>
        Loading customer visits.
      </div>
    );
  }

  return (
    <div className={cardClass}>
      <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Customer Visits</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Auto-detected from customer geofence dwell time (never silently promoted to a verified meeting) plus manager-planned visits.
          </p>
        </div>
        <button onClick={() => setModalOpen(true)} className="py-1.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs rounded-lg shadow-sm transition-all active:scale-[0.99]">
          New visit
        </button>
      </div>

      {readyForConfirmation.length > 0 ? (
        <div className="px-6 pt-4">
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 px-3 py-2 text-xs">
            {readyForConfirmation.length} possible visit{readyForConfirmation.length === 1 ? "" : "s"} detected from GPS dwell time and awaiting confirmation below.
          </div>
        </div>
      ) : null}

      <div className="overflow-x-auto p-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200/90 dark:border-slate-800">
              <th className="px-4 py-2.5">Employee</th>
              <th className="px-4 py-2.5">Customer</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Arrival</th>
              <th className="px-4 py-2.5">Duration</th>
              <th className="px-4 py-2.5">Confidence</th>
              <th className="px-4 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {visits.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-xs italic text-slate-500 dark:text-slate-400">
                  No customer visits yet. Visits appear here once a field employee enters a customer geofence, or a manager logs a planned visit.
                </td>
              </tr>
            ) : (
              visits.map((v) => (
                <tr key={v.id}>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{v.employee?.name ?? "—"}</td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{v.account?.name ?? "—"}</td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{v.visitType}</td>
                  <td className="px-4 py-2.5">
                    <LocationBadge tone={STATUS_VARIANT[v.status] ?? "neutral"}>{v.status.replace(/_/g, " ")}</LocationBadge>
                  </td>
                  <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">{v.arrivalAt ? new Date(v.arrivalAt).toLocaleString() : "—"}</td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{v.durationMinutes != null ? `${v.durationMinutes} min` : "—"}</td>
                  <td className="px-4 py-2.5 text-slate-700 dark:text-slate-300">{v.locationConfidence}</td>
                  <td className="px-4 py-2.5 min-w-36">
                    <div className="flex flex-col items-start gap-1.5">
                      {v.status === "DETECTED" ? (
                        <>
                          <button onClick={() => act(v.id, "confirm")} className="whitespace-nowrap py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all">
                            Create Visit
                          </button>
                          <button onClick={() => act(v.id, "dismiss")} className="whitespace-nowrap py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all">
                            Not a Visit
                          </button>
                        </>
                      ) : null}
                      {v.status === "IN_PROGRESS" || v.status === "CONFIRMED" ? (
                        <button onClick={() => setCompletingVisit(v)} className="whitespace-nowrap py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all">
                          Complete
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <WorkspaceDialogLayer open={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="p-6 space-y-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Location & Field Tracking</p>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mt-0.5">New customer visit</h2>
          </div>
          <Field label="Employee" htmlFor="visit-employee" required>
            <select id="visit-employee" value={form.userId} onChange={(e) => setForm((f) => ({ ...f, userId: e.target.value }))} className={selectClass}>
              <option value="">— select employee —</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                  {e.designation ? ` (${e.designation})` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Customer" htmlFor="visit-account" required>
            <select id="visit-account" value={form.crmAccountId} onChange={(e) => setForm((f) => ({ ...f, crmAccountId: e.target.value }))} className={selectClass}>
              <option value="">— select customer —</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Scheduled at" htmlFor="visit-scheduled" hint="Optional — leave blank for an unscheduled plan.">
            <Input id="visit-scheduled" type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))} />
          </Field>
          <Field label="Purpose" htmlFor="visit-purpose">
            <Input id="visit-purpose" placeholder="e.g. Contract renewal discussion" value={form.purpose} onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))} />
          </Field>
          <Field label="Contact person" htmlFor="visit-contact">
            <Input id="visit-contact" value={form.contactPerson} onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))} />
          </Field>
          <Field label="Notes" htmlFor="visit-notes">
            <textarea id="visit-notes" rows={3} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} className={textareaClass} />
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-200/90 dark:border-slate-800 pt-4">
            <button onClick={() => setModalOpen(false)} disabled={saving} className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60">
              Cancel
            </button>
            <button onClick={submit} disabled={saving} className="py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60">
              {saving ? "Saving…" : "Create visit"}
            </button>
          </div>
        </div>
      </WorkspaceDialogLayer>

      <WorkspaceDialogLayer open={completingVisit != null} onClose={() => setCompletingVisit(null)}>
        <div className="p-6 space-y-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Location & Field Tracking</p>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mt-0.5">
              Complete visit{completingVisit?.account ? ` — ${completingVisit.account.name}` : ""}
            </h2>
          </div>
          <Field label="Outcome" htmlFor="visit-outcome">
            <Input id="visit-outcome" placeholder="e.g. Renewed for 12 months" value={completeForm.outcome} onChange={(e) => setCompleteForm((f) => ({ ...f, outcome: e.target.value }))} />
          </Field>
          <Field label="Notes" htmlFor="visit-complete-notes">
            <textarea id="visit-complete-notes" rows={3} value={completeForm.notes} onChange={(e) => setCompleteForm((f) => ({ ...f, notes: e.target.value }))} className={textareaClass} />
          </Field>
          <Field label="Follow-up date" htmlFor="visit-followup" hint="Optional.">
            <Input id="visit-followup" type="datetime-local" value={completeForm.followUpAt} onChange={(e) => setCompleteForm((f) => ({ ...f, followUpAt: e.target.value }))} />
          </Field>
          <div className="flex justify-end gap-2 border-t border-slate-200/90 dark:border-slate-800 pt-4">
            <button onClick={() => setCompletingVisit(null)} disabled={completing} className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60">
              Cancel
            </button>
            <button onClick={submitCompletion} disabled={completing} className="py-2.5 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60">
              {completing ? "Saving…" : "Mark completed"}
            </button>
          </div>
        </div>
      </WorkspaceDialogLayer>
    </div>
  );
}
