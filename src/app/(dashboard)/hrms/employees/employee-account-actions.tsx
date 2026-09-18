"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "@/modules/notifications/client";
import { useCan } from "@/lib/caps-context";

export function EmployeeAccountActions({
  active,
  employeeId,
  employeeName,
  invitationPending,
  isCurrentUser,
}: {
  active: boolean;
  employeeId: string;
  employeeName: string;
  invitationPending: boolean;
  isCurrentUser: boolean;
}) {
  const router = useRouter();
  const canManageLogin =
    useCan("hrms.employee.deactivate") &&
    !isCurrentUser &&
    !invitationPending;
  const [updating, setUpdating] = useState(false);

  async function toggleLogin() {
    const nextActive = !active;
    setUpdating(true);
    try {
      const response = await fetch("/api/hrms/employees", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userIds: [employeeId],
          status: nextActive ? "LOGIN_ENABLED" : "LOGIN_DISABLED",
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.ok) {
        throw new Error(
          result.error?.message ?? "Unable to update login access",
        );
      }
      toast.success(
        `${employeeName} login ${nextActive ? "enabled" : "disabled"}.`,
      );
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update login access",
      );
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="flex items-center justify-end gap-3">
      {canManageLogin ? (
        <button
          type="button"
          role="switch"
          aria-checked={active}
          aria-label={`${active ? "Disable" : "Enable"} login for ${employeeName}`}
          title={`${active ? "Disable" : "Enable"} login`}
          disabled={updating}
          onClick={toggleLogin}
          className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors disabled:opacity-60 ${
            active ? "bg-(--frappe-primary)" : "bg-slate-200 dark:bg-slate-700"
          }`}
        >
          <span
            className={`absolute top-0.5 left-0.5 h-3 w-3 rounded-full bg-white border border-slate-300 dark:border-slate-500 transition-transform ${
              active ? "translate-x-full border-white" : ""
            }`}
          />
        </button>
      ) : null}

      <Link
        aria-label={`Open ${employeeName} profile`}
        className="inline-flex size-7 items-center justify-center rounded-lg text-slate-400 dark:text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-300"
        href={`/hrms/employees/${employeeId}`}
        title="Open employee profile"
      >
        <ChevronRight className="size-4" />
      </Link>
    </div>
  );
}
