"use client";

import {
  PerformanceControlButton,
  PerformanceTableRow,
} from "@/modules/performance/components/performance-workspace";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useNotifications } from "@/modules/notifications/components/notification-provider";
import { Badge } from "@/components/ui/badge";
import {
  OperationalDataTableWrap,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";

type ReviewEntry = {
  id: string;
  stage: string;
  dueDate: string;
  availabilityDeadline: string | null;
  reviewerRatingDeadline: string | null;
  myRole: string;
  myStatus: string;
  detailHref: string;
  employee: { id: string; name: string; designation: string | null };
  cycle: { name: string; year: number };
};

const STAGE_COLOR: Record<string, string> = {
  DUE_NOTIFIED: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300",
  REVIEWERS_ASSIGNED: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  SELF_ASSESSMENT_OPEN: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  REVIEWER_RATING: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  MANAGEMENT_REVIEW: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300",
  DATE_VOTING: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  MEETING_PENDING: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  MEETING_LIVE: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300",
  HIKE_FINALISATION: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
  CLOSED: "bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400",
};

const STATUS_COLOR: Record<string, string> = {
  PENDING: "bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400",
  AVAILABLE: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300",
  UNAVAILABLE: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300",
  FORCED: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300",
  CLAIMABLE: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300",
  CLAIMED: "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)",
};

const KIND_LABEL: Record<string, string> = {
  HR: "HR",
  TL: "Team Lead",
  MANAGER: "Manager",
  MANAGEMENT: "Management",
};

function getDeadlineLabel(appraisal: ReviewEntry): string {
  if (appraisal.stage === "REVIEWERS_ASSIGNED") {
    return appraisal.availabilityDeadline
      ? new Date(appraisal.availabilityDeadline).toLocaleDateString("en-IN")
      : "-";
  }

  if (appraisal.stage === "REVIEWER_RATING") {
    return appraisal.reviewerRatingDeadline
      ? new Date(appraisal.reviewerRatingDeadline).toLocaleDateString("en-IN")
      : "-";
  }

  return "-";
}

function getActionLabel(stage: string): string {
  if (stage === "REVIEWER_RATING") return "Review";
  if (stage === "REVIEWERS_ASSIGNED") return "Open";
  if (stage === "MANAGEMENT_REVIEW") return "Open";
  if (stage === "DATE_VOTING") return "Vote";
  return "View";
}

export function MyReviewsClient({ appraisals }: { appraisals: ReviewEntry[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);
  const { success, error } = useNotifications();

  async function setAvailability(appraisalId: string, available: boolean) {
    setLoading(appraisalId + (available ? "_yes" : "_no"));
    const res = await fetch(`/api/ams/appraisals/${appraisalId}/availability`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ available }),
    });
    setLoading(null);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      error(d.error ?? "Action failed");
      return;
    }
    success(available ? "Availability confirmed" : "Marked unavailable");
    router.refresh();
  }

  return (
    <OperationalDataTableWrap>
      <OperationalTable>
        <thead>
          <PerformanceTableRow>
            {[
              "Employee",
              "Cycle",
              "Stage",
              "Your Role",
              "Your Status",
              "Deadline",
              "",
            ].map((h) => (
              <OperationalTableHead key={h}>{h}</OperationalTableHead>
            ))}
          </PerformanceTableRow>
        </thead>
        <tbody>
          {appraisals.length === 0 ? (
            <OperationalTableEmpty colSpan={7} className="py-12 text-sm">
              No review assignments or management reviews are waiting for you.
            </OperationalTableEmpty>
          ) : (
            appraisals.map((a) => {
              const canSetAvailability =
                a.stage === "REVIEWERS_ASSIGNED" && a.myStatus === "PENDING";

              return (
                <tr key={a.id}>
                  <OperationalTableCell>
                    <span className="flex min-w-0 items-center gap-3">
                      <span className="min-w-0">
                        <strong className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {a.employee.name}
                        </strong>
                        {a.employee.designation ? (
                          <small className="block truncate text-xs text-slate-500 dark:text-slate-400">
                            {a.employee.designation}
                          </small>
                        ) : null}
                      </span>
                    </span>
                  </OperationalTableCell>
                  <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                    {a.cycle.name} {a.cycle.year}
                  </OperationalTableCell>
                  <OperationalTableCell>
                    <Badge
                      className={
                        STAGE_COLOR[a.stage] ?? "bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400"
                      }
                    >
                      {a.stage.replace(/_/g, " ")}
                    </Badge>
                  </OperationalTableCell>
                  <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                    {KIND_LABEL[a.myRole] ?? a.myRole}
                  </OperationalTableCell>
                  <OperationalTableCell>
                    <Badge
                      className={
                        STATUS_COLOR[a.myStatus] ?? "bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400"
                      }
                    >
                      {a.myStatus}
                    </Badge>
                  </OperationalTableCell>
                  <OperationalTableCell className="text-xs text-slate-500 dark:text-slate-400">
                    {getDeadlineLabel(a)}
                  </OperationalTableCell>
                  <OperationalTableCell>
                    {canSetAvailability ? (
                      <div className="flex gap-2">
                        <PerformanceControlButton
                          onClick={() => setAvailability(a.id, true)}
                          disabled={loading !== null}
                          className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-emerald-50 disabled:opacity-50"
                        >
                          {loading === a.id + "_yes" ? "..." : "Available"}
                        </PerformanceControlButton>
                        <PerformanceControlButton
                          onClick={() => setAvailability(a.id, false)}
                          disabled={loading !== null}
                          className="rounded-lg bg-rose-50 dark:bg-rose-950/40 px-3 py-1 text-xs font-medium text-slate-900 dark:text-slate-100 hover:bg-rose-50 disabled:opacity-50"
                        >
                          {loading === a.id + "_no" ? "..." : "Unavailable"}
                        </PerformanceControlButton>
                      </div>
                    ) : (
                      <Link
                        href={a.detailHref}
                        className="text-xs text-(--frappe-primary-strong) hover:underline"
                      >
                        {getActionLabel(a.stage)} →
                      </Link>
                    )}
                  </OperationalTableCell>
                </tr>
              );
            })
          )}
        </tbody>
      </OperationalTable>
    </OperationalDataTableWrap>
  );
}
