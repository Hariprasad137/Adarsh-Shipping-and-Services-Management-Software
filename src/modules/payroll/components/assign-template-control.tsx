"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { assignSalaryTemplateToEmployeeAction } from "@/modules/payroll/salary-template-actions";

export function AssignTemplateControl({
  employeeId,
  templates,
}: {
  employeeId: string;
  templates: { id: string; name: string }[];
}) {
  const router = useRouter();
  const [templateId, setTemplateId] = React.useState(templates[0]?.id ?? "");
  const [isAssigning, setIsAssigning] = React.useState(false);

  if (templates.length === 0) return null;

  const handleAssign = async () => {
    if (!templateId) return;
    setIsAssigning(true);
    try {
      const response = await assignSalaryTemplateToEmployeeAction(templateId, employeeId);
      if (!response.ok) {
        toast.error(response.error);
        return;
      }
      toast.success("Salary template assigned");
      router.refresh();
    } finally {
      setIsAssigning(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        value={templateId}
        onChange={(e) => setTemplateId(e.target.value)}
        className="w-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-500/20"
      >
        {templates.map((t) => (
          <option key={t.id} value={t.id}>{t.name}</option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => void handleAssign()}
        disabled={isAssigning}
        className="py-2 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all disabled:opacity-60"
      >
        {isAssigning ? "Assigning…" : "Assign Template"}
      </button>
    </div>
  );
}
