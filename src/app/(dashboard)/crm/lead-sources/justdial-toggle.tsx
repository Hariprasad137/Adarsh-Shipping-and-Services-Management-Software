"use client";

import { useState, useTransition } from "react";
import { toast } from "@/modules/notifications/client";
import { Loader2 } from "lucide-react";
import { toggleJustdialActiveAction } from "@/modules/crm/actions";

interface JustdialToggleProps {
  initialActive: boolean;
}

export function JustdialToggle({ initialActive }: JustdialToggleProps) {
  const [isActive, setIsActive] = useState(initialActive);
  const [isPending, startTransition] = useTransition();

  const handleToggle = () => {
    const nextState = !isActive;
    startTransition(async () => {
      try {
        const res = await toggleJustdialActiveAction(nextState);
        if (res.ok) {
          setIsActive(nextState);
          toast.success(
            nextState
              ? "Justdial scheduler enabled successfully!"
              : "Justdial scheduler disabled."
          );
        } else {
          toast.error(res.error || "Failed to update scheduler status.");
        }
      } catch (err: any) {
        toast.error(err.message || "An error occurred.");
      }
    });
  };

  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 dark:border-slate-800 dark:bg-slate-900/40">
      <span className="text-xs font-bold uppercase tracking-wide text-slate-500 select-none dark:text-slate-400">
        Import Scheduler
      </span>

      <button
        type="button"
        role="switch"
        aria-checked={isActive}
        aria-label="Toggle Justdial Importer Scheduler"
        disabled={isPending}
        onClick={handleToggle}
        className={`relative inline-flex h-5.5 w-10 shrink-0 items-center rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
          isActive ? "bg-indigo-600" : "bg-slate-200 dark:bg-slate-700"
        }`}
      >
        <span
          className={`pointer-events-none flex h-4.5 w-4.5 translate-x-0.5 items-center justify-center rounded-full bg-white shadow transition-transform ${
            isActive ? "translate-x-5" : ""
          }`}
        >
          {isPending && <Loader2 className="size-2.5 animate-spin text-indigo-600" />}
        </span>
      </button>
    </div>
  );
}
