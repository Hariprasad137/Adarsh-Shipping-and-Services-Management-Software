"use client";

import * as React from "react";
import { toast } from "@/modules/notifications/client";
import { useRouter } from "next/navigation";
import { PeopleControlInput } from "@/modules/people/components";
import { PeopleTableCell, PeopleTableRow } from "@/modules/people/components";
import { markForm16GeneratedAction, markForm16FiledAction } from "@/modules/payroll/form16-filing-actions";

const btnSecondarySm =
  "py-1.5 px-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-lg transition-all disabled:opacity-60";
const btnPrimarySm =
  "py-1.5 px-3 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-600 hover:from-indigo-700 hover:to-indigo-800 text-white font-semibold text-xs rounded-lg shadow-xs transition-all active:scale-[0.99] disabled:opacity-60";

function Badge({
  children,
  variant = "neutral",
}: {
  children: React.ReactNode;
  variant?: "neutral" | "accent" | "success";
}) {
  const tone =
    variant === "success"
      ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900/60"
      : variant === "accent"
        ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)"
        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700";
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${tone}`}>
      {children}
    </span>
  );
}

export function Form16EmployeeRow({
  employeeId,
  employeeName,
  employeeNumber,
  fiscalYear,
  status,
}: {
  employeeId: string;
  employeeName: string;
  employeeNumber: string;
  fiscalYear: string;
  status: "NOT_FILED" | "GENERATED" | "FILED";
}) {
  const router = useRouter();
  const [ackNumber, setAckNumber] = React.useState("");
  const [showAckInput, setShowAckInput] = React.useState(false);
  const [isBusy, setIsBusy] = React.useState(false);

  const handleDownload = async () => {
    setIsBusy(true);
    try {
      window.open(`/api/payroll/employees/${employeeId}/form16?fy=${fiscalYear}`, "_blank");
      if (status === "NOT_FILED") {
        const response = await markForm16GeneratedAction(employeeId, fiscalYear);
        if (response.ok) router.refresh();
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleMarkFiled = async () => {
    if (!ackNumber.trim()) {
      toast.error("Enter the acknowledgement number from the govt. e-filing portal");
      return;
    }
    setIsBusy(true);
    try {
      const response = await markForm16FiledAction({ employeeId, fiscalYear, acknowledgementNumber: ackNumber });
      if (!response.ok) toast.error(response.error);
      else {
        toast.success("Filing recorded");
        setShowAckInput(false);
        router.refresh();
      }
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <PeopleTableRow>
      <PeopleTableCell>{employeeName} (#{employeeNumber})</PeopleTableCell>
      <PeopleTableCell>
        <Badge variant={status === "FILED" ? "success" : status === "GENERATED" ? "accent" : "neutral"}>
          {status === "FILED" ? "Filed" : status === "GENERATED" ? "Generated" : "Not Filed"}
        </Badge>
      </PeopleTableCell>
      <PeopleTableCell>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={isBusy} onClick={() => void handleDownload()} className={btnSecondarySm}>
            Download PDF
          </button>
          {status !== "FILED" ? (
            showAckInput ? (
              <>
                <PeopleControlInput
                  className="w-40"
                  placeholder="Ack. number"
                  value={ackNumber}
                  onChange={(e) => setAckNumber(e.target.value)}
                />
                <button type="button" disabled={isBusy} onClick={() => void handleMarkFiled()} className={btnPrimarySm}>
                  Save
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setShowAckInput(true)} className={btnSecondarySm}>
                Mark Filed
              </button>
            )
          ) : null}
        </div>
      </PeopleTableCell>
    </PeopleTableRow>
  );
}
