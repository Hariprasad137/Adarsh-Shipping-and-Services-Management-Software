"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import {
  createAutomationRuleAction,
  toggleAutomationRuleAction,
  deleteAutomationRuleAction,
} from "@/modules/payroll/automation-actions";

const tableHeadClass =
  "text-left text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 px-3 py-2 bg-slate-50 dark:bg-slate-800/40";
const tableCellClass =
  "px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 border-t border-slate-200/90 dark:border-slate-800 align-top";

const selectClass =
  "w-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20";
const btnPrimary =
  "py-2 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.99] disabled:opacity-60";
const btnSecondarySm =
  "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60";
const btnDestructiveSm =
  "py-1.5 px-3 bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs rounded-lg transition-all disabled:opacity-60 active:scale-[0.99]";

const TRIGGER_LABELS: Record<string, string> = {
  LOAN_FULLY_REPAID: "Loan fully repaid",
  SALARY_REVISION_APPROVED: "Salary revision approved",
};
const ACTION_LABELS: Record<string, string> = {
  NOTIFY_MANAGER: "Notify manager",
  NOTIFY_HR: "Notify HR",
  CREATE_TODO: "Create to-do for HR",
};

export type AutomationRule = {
  id: string;
  trigger: string;
  actionType: string;
  enabled: boolean;
};
export type AutomationLog = {
  id: string;
  triggeredAt: string;
  subjectType: string;
  outcome: string;
  detail: string | null;
};

function StatusPill({ enabled }: { enabled: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
        enabled
          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400"
          : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
      }`}
    >
      {enabled ? "Enabled" : "Disabled"}
    </span>
  );
}

export function AutomationRulesClient({ rules, logs }: { rules: AutomationRule[]; logs: AutomationLog[] }) {
  const router = useRouter();
  const [trigger, setTrigger] = React.useState("LOAN_FULLY_REPAID");
  const [actionType, setActionType] = React.useState("NOTIFY_MANAGER");
  const [isSaving, setIsSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const handleCreate = async () => {
    setIsSaving(true);
    try {
      const response = await createAutomationRuleAction({ trigger, actionType });
      if (!response.ok) toast.error(response.error);
      else {
        toast.success("Rule created");
        router.refresh();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (id: string, enabled: boolean) => {
    setBusyId(id);
    try {
      const response = await toggleAutomationRuleAction(id, enabled);
      if (!response.ok) toast.error(response.error);
      else router.refresh();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      const response = await deleteAutomationRuleAction(id);
      if (!response.ok) toast.error(response.error);
      else {
        toast.success("Rule removed");
        router.refresh();
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 p-4">
        <p className="mb-3 text-sm font-medium text-slate-900 dark:text-slate-100">Add rule</p>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block space-y-1 text-sm">
            <span className="text-slate-500 dark:text-slate-400">When</span>
            <select value={trigger} onChange={(e) => setTrigger(e.target.value)} className={selectClass}>
              {Object.entries(TRIGGER_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span className="text-slate-500 dark:text-slate-400">Then</span>
            <select value={actionType} onChange={(e) => setActionType(e.target.value)} className={selectClass}>
              {Object.entries(ACTION_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => void handleCreate()} disabled={isSaving} className={btnPrimary}>
            {isSaving ? "Adding…" : "Add Rule"}
          </button>
        </div>
      </div>

      {rules.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">No automation rules yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr>
                <th className={tableHeadClass}>When</th>
                <th className={tableHeadClass}>Then</th>
                <th className={tableHeadClass}>Status</th>
                <th className={tableHeadClass}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((rule) => (
                <tr key={rule.id}>
                  <td className={tableCellClass}>{TRIGGER_LABELS[rule.trigger] ?? rule.trigger}</td>
                  <td className={tableCellClass}>{ACTION_LABELS[rule.actionType] ?? rule.actionType}</td>
                  <td className={tableCellClass}>
                    <StatusPill enabled={rule.enabled} />
                  </td>
                  <td className={tableCellClass}>
                    <div className="flex gap-2">
                      <button type="button" disabled={busyId === rule.id} onClick={() => void handleToggle(rule.id, !rule.enabled)} className={btnSecondarySm}>
                        {rule.enabled ? "Disable" : "Enable"}
                      </button>
                      <button type="button" disabled={busyId === rule.id} onClick={() => void handleDelete(rule.id)} className={btnDestructiveSm}>
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div>
        <p className="mb-2 text-sm font-medium text-slate-900 dark:text-slate-100">Recent activity</p>
        {logs.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">No automation activity yet.</p>
        ) : (
          <ul className="space-y-1 text-xs text-slate-500 dark:text-slate-400">
            {logs.map((log) => (
              <li key={log.id}>
                {new Date(log.triggeredAt).toLocaleString("en-IN")} — {log.subjectType} — {log.outcome}
                {log.detail ? ` (${log.detail})` : ""}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
