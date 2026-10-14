"use client";

import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { convertLeadAction } from "@/modules/crm/actions";
import { Landmark, AlertCircle, X } from "lucide-react";

interface ConvertModalProps {
  leadId: string;
  leadName: string;
  companyName: string;
  onClose: () => void;
}

export function ConvertModal({ leadId, leadName, companyName, onClose }: ConvertModalProps) {
  const router = useRouter();
  const [createDeal, setCreateDeal] = useState(false);
  const [dealAmount, setDealAmount] = useState("");
  const [dealCloseDate, setDealCloseDate] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConvert = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const amount = createDeal ? parseFloat(dealAmount) || 0 : undefined;
    const closeDate = createDeal ? dealCloseDate : undefined;

    const res = await convertLeadAction(leadId, createDeal, amount, closeDate);
    setIsSubmitting(false);

    if (res.ok) {
      toast.success("Lead converted successfully!");
      router.push(`/crm/customers/${res.data.accountId}`);
    } else {
      toast.error(res.error);
    }
  };

  return (
    <WorkspaceDialogLayer open onClose={onClose} size="default" labelledBy="convert-lead-title">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col">
        <div className="flex items-start justify-between p-4 border-b border-slate-200/90 dark:border-slate-800">
          <div>
            <span
              id="convert-lead-title"
              className="font-bold text-xs text-slate-800 dark:text-slate-100 uppercase tracking-wider"
            >
              Convert lead
            </span>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Create the customer, contact, and optional commercial opportunity.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
          >
            <X className="size-4" />
          </button>
        </div>

        <form id="convert-lead-form" onSubmit={handleConvert} className="space-y-5 p-5">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-lg flex items-start gap-3">
            <AlertCircle className="size-5 text-indigo-600 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Converting lead <strong className="text-slate-800 dark:text-slate-100">{leadName}</strong> will establish:
              <ul className="list-disc pl-4 mt-1.5 space-y-1">
                <li>A new Customer Account named <strong className="text-slate-800 dark:text-slate-100">{companyName}</strong></li>
                <li>A Contact Profile for <strong className="text-slate-800 dark:text-slate-100">{leadName}</strong></li>
                <li>Transfer of all notes, file attachments, and pending follow-up activities</li>
              </ul>
            </div>
          </div>

          {/* Deal Toggle */}
          <div className="flex items-center gap-2.5 py-1">
            <input
              type="checkbox"
              id="create-deal-checkbox"
              checked={createDeal}
              onChange={(e) => setCreateDeal(e.target.checked)}
              className="size-4 rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
            />
            <label htmlFor="create-deal-checkbox" className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide cursor-pointer select-none">
              Create a new Deal for this account
            </label>
          </div>

          {/* Deal fields if checked */}
          {createDeal && (
            <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 rounded-lg space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200/70 dark:border-slate-700/60 pb-2 mb-1">
                <Landmark className="size-4 text-emerald-600" />
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">Deal Information</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Amount (INR)</label>
                  <input
                    type="number"
                    placeholder="e.g. 50000"
                    value={dealAmount}
                    onChange={(e) => setDealAmount(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                    required={createDeal}
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-1">Close Date</label>
                  <input
                    type="date"
                    value={dealCloseDate}
                    onChange={(e) => setDealCloseDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                    required={createDeal}
                  />
                </div>
              </div>
            </div>
          )}
        </form>

        <div className="flex justify-end gap-3 p-4 border-t border-slate-200/90 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="convert-lead-form"
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60"
          >
            {isSubmitting ? "Converting..." : "Convert lead"}
          </button>
        </div>
      </div>
    </WorkspaceDialogLayer>
  );
}
