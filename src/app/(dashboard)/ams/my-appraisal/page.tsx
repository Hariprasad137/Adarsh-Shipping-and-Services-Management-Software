import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { CycleProgressCard } from "@/modules/ams/components/cycle-progress-card";
import { listMyAppraisals } from "@/modules/ams/service";
import { getNow } from "@/lib/clock";
import {
  PerformanceActionLink,
  PerformanceSection,
  PerformanceSectionHeader,
} from "@/modules/performance/components/performance-workspace";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, ClipboardCheck } from "lucide-react";

const STATUS_BADGE: Record<string, string> = {
  PENDING: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
  AVAILABLE: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300",
  UNAVAILABLE: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300",
  FORCED: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300",
};

const STAGE_LABEL: Record<string, string> = {
  DUE_NOTIFIED: "Appraisal Started",
  REVIEWERS_ASSIGNED: "Reviewers Assigned",
  SELF_ASSESSMENT_OPEN: "Self-Assessment Open",
  REVIEWER_RATING: "Under Review",
  MANAGEMENT_REVIEW: "Management Review",
  DATE_VOTING: "Meeting Date Voting",
  MEETING_PENDING: "Meeting Pending",
  MEETING_LIVE: "Meeting in Progress",
  HIKE_FINALISATION: "Hike Finalisation",
  CLOSED: "Closed",
};

export default async function MyAppraisalPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const [appraisals, now, params] = await Promise.all([
    listMyAppraisals(session.user.id),
    getNow(),
    searchParams,
  ]);

  const justSubmitted = params.submitted === "1";

  return (
    <div className="space-y-6">
      {justSubmitted && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-5 shrink-0" />
          <span>
            Self-assessment submitted successfully. Your responses were saved,
            and you can still edit them until the deadline.
          </span>
        </div>
      )}
      {appraisals.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center gap-1">
          <ClipboardCheck size={22} className="text-slate-400 mb-1" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No appraisal records
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
            No appraisals were found for your account.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {appraisals.map((appraisal) => {
            const availabilityDeadlinePassed = appraisal.availabilityDeadline
              ? now >= new Date(appraisal.availabilityDeadline)
              : false;
            const selfDeadlinePassed = appraisal.selfAssessmentDeadline
              ? now >= new Date(appraisal.selfAssessmentDeadline)
              : false;
            const nonMgmtReviewers = appraisal.reviewers.filter(
              (reviewer) => reviewer.kind !== "MANAGEMENT",
            );

            return (
              <PerformanceSection key={appraisal.id}>
                <PerformanceSectionHeader
                  eyebrow="Personal performance"
                  title={appraisal.cycle.name}
                  description={`Due ${new Date(appraisal.dueDate).toLocaleDateString("en-IN")}`}
                  actions={
                    <Badge className="bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)">
                      {STAGE_LABEL[appraisal.stage] ??
                        appraisal.stage.replace(/_/g, " ")}
                    </Badge>
                  }
                />

                <div className="space-y-5 px-5 pb-5">

                  <CycleProgressCard
                    stage={appraisal.stage}
                    cycleName={appraisal.cycle.name}
                    cycleYear={appraisal.cycle.year}
                    reviewers={appraisal.reviewers.map((reviewer) => ({
                      kind: reviewer.kind,
                      name: reviewer.user.name,
                      availabilityStatus: reviewer.availabilityStatus,
                    }))}
                    selfAssessment={
                      appraisal.selfAssessment
                        ? {
                            editCount:
                              (appraisal.selfAssessment as { editCount?: number })
                                .editCount ?? 0,
                          }
                        : null
                    }
                  />

                {nonMgmtReviewers.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Your Reviewers
                    </p>
                    <div className="overflow-hidden rounded-lg border border-slate-200/40 dark:border-slate-800/40">
                      <div className="divide-y divide-slate-200 dark:divide-slate-800">
                        {nonMgmtReviewers.map((reviewer) => (
                          <div
                            key={reviewer.id}
                            className="flex items-center justify-between px-4 py-3 text-sm"
                          >
                            <div>
                              <span className="font-medium text-slate-900 dark:text-slate-100">
                                {reviewer.user.name}
                              </span>
                              <span className="ml-2 text-xs uppercase text-slate-500/60 dark:text-slate-400/60">
                                {reviewer.kind}
                              </span>
                            </div>
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE[reviewer.availabilityStatus] ?? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}
                            >
                              {reviewer.availabilityStatus}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {appraisal.availabilityDeadline &&
                      appraisal.stage === "REVIEWERS_ASSIGNED" && (
                        <p className="text-xs text-slate-500/60 dark:text-slate-400/60">
                          {availabilityDeadlinePassed
                            ? "Availability deadline has passed."
                            : `Reviewers have until ${new Date(appraisal.availabilityDeadline).toLocaleDateString("en-IN")} to confirm availability.`}
                        </p>
                      )}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500/60 dark:text-slate-400/60">
                    Reviewers not yet assigned.
                  </p>
                )}

                {appraisal.stage === "REVIEWERS_ASSIGNED" &&
                  appraisal.availabilityDeadline && (
                    <div
                      className={`rounded-lg border px-4 py-3 text-sm ${
                        availabilityDeadlinePassed
                          ? "border-slate-200 dark:border-slate-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300"
                          : "border-slate-200 dark:border-slate-800 bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)"
                      }`}
                    >
                      {availabilityDeadlinePassed ? (
                        "Your self-assessment window is pending - awaiting reviewer confirmation from admin."
                      ) : (
                        <>
                          Your self-assessment will open on{" "}
                          <strong>
                            {new Date(
                              appraisal.availabilityDeadline,
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                          </strong>
                          .
                        </>
                      )}
                    </div>
                  )}

                {appraisal.stage === "SELF_ASSESSMENT_OPEN" && (
                  <div className="space-y-2 pt-2">
                    {appraisal.selfAssessmentDeadline && (
                      <p className="text-xs text-amber-700 dark:text-amber-300">
                        {selfDeadlinePassed
                          ? "Self-assessment deadline has passed. The form is now view-only until workflow advance."
                          : `Complete by ${new Date(appraisal.selfAssessmentDeadline).toLocaleDateString("en-IN")}`}
                      </p>
                    )}
                    {appraisal.selfAssessment && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-300">
                        Draft saved - edited{" "}
                        {(appraisal.selfAssessment as { editCount?: number })
                          .editCount ?? 0}{" "}
                        time
                        {((appraisal.selfAssessment as { editCount?: number })
                          .editCount ?? 0) !== 1
                          ? "s"
                          : ""}
                      </p>
                    )}
                    <PerformanceActionLink
                      href={`/ams/my-appraisal/${appraisal.id}/self-assessment`}
                    >
                      {selfDeadlinePassed
                        ? "View Self-Assessment ->"
                        : appraisal.selfAssessment
                          ? "Edit Self-Assessment ->"
                          : "Complete Self-Assessment ->"}
                    </PerformanceActionLink>
                  </div>
                )}

                {appraisal.stage !== "SELF_ASSESSMENT_OPEN" &&
                  appraisal.selfAssessment && (
                    <div className="pt-2">
                      <PerformanceActionLink
                        href={`/ams/my-appraisal/${appraisal.id}/self-assessment`}
                      >
                        {"View Self-Assessment ->"}
                      </PerformanceActionLink>
                    </div>
                  )}
                </div>
              </PerformanceSection>
            );
          })}
        </div>
      )}
    </div>
  );
}
