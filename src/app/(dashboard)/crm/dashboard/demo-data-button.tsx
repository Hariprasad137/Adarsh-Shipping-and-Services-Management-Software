"use client";

import React, { useState } from "react";
import { toast } from "@/modules/notifications/client";
import { Sparkles, Loader2 } from "lucide-react";
import { seedCrmDemoDataAction } from "@/modules/crm/actions";

export function DemoDataButton() {
  const [isPending, setIsPending] = useState(false);

  const handleSeed = async () => {
    setIsPending(true);
    try {
      const res = await seedCrmDemoDataAction();
      if (res.ok) {
        toast.success("CRM demo data generated successfully!");
      } else {
        toast.error(res.error);
      }
    } catch (err: any) {
      toast.error(err.message || "Failed to seed demo data");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleSeed}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shadow-sm disabled:opacity-50 transition-colors"
      title="Populate CRM with realistic shipping logistics mock data"
    >
      {isPending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Sparkles className="size-4 text-amber-500" />
      )}
      <span>{isPending ? "Generating..." : "Seed Demo Data"}</span>
    </button>
  );
}
