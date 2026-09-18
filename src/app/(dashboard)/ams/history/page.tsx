import {
  PerformanceSection,
  PerformanceSectionHeader,
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components/performance-workspace";
import { Badge } from "@/components/ui/badge";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { HistoryFilters } from "./history-filters";

const STAGE_COLORS: Record<string, string> = {
  DUE_NOTIFIED:
    "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
  REVIEWERS_ASSIGNED:
    "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong) dark:bg-(--frappe-primary-soft)/30 dark:text-(--frappe-primary-strong)",
  SELF_ASSESSMENT_OPEN:
    "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong) dark:bg-(--frappe-primary-soft)/40 dark:text-(--frappe-primary-strong)",
  REVIEWER_RATING:
    "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 dark:bg-amber-950/40 dark:text-amber-300",
  MANAGEMENT_REVIEW:
    "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong) dark:bg-(--frappe-primary-soft)/30 dark:text-(--frappe-primary-strong)",
  DATE_VOTING:
    "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong) dark:bg-(--frappe-primary-soft)/30 dark:text-(--frappe-primary-strong)",
  MEETING_PENDING:
    "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 dark:bg-amber-950/40 dark:text-amber-300",
  MEETING_LIVE:
    "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong) dark:bg-(--frappe-primary-soft)/30 dark:text-(--frappe-primary-strong)",
  HIKE_FINALISATION:
    "bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong) dark:bg-(--frappe-primary-soft)/30 dark:text-(--frappe-primary-strong)",
  CLOSED:
    "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300",
};

function toTitleCase(str?: string | null): string {
  if (!str) return "";
  return str.replace(
    /\w\S*/g,
    (txt) => txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase(),
  );
}

function getAverageReviewerRating(reviewerRatings: unknown[]) {
  if (!reviewerRatings || reviewerRatings.length === 0) return null;

  let totalScore = 0;
  let count = 0;

  for (const reviewerRating of reviewerRatings) {
    const ratingsObj = reviewerRating as {
      ratings?: { categoryPoints?: Record<string, unknown> };
    };
    const categoryPoints = ratingsObj.ratings?.categoryPoints ?? {};
    const values = Object.values(categoryPoints)
      .map(Number)
      .filter((value) => !Number.isNaN(value));

    if (values.length > 0) {
      totalScore += values.reduce((sum, value) => sum + value, 0) / values.length;
      count++;
    }
  }

  return count > 0 ? totalScore / count : null;
}

export const metadata = {
  title: "Appraisal History | AMS | Adarsh Shipping",
};

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    month?: string;
    year?: string;
    q?: string;
    stage?: string;
  }>;
}) {
  const sp = await searchParams;
  const session = await getSession();
  if (!session) redirect("/login");

  const currentUser = await db.user.findUnique({
    where: { id: session.user.id },
    include: { roles: { include: { role: true } } },
  });
  if (!currentUser) redirect("/login");

  const orgId = currentUser.orgId;
  if (!orgId) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center gap-1">
        <ShieldAlert size={22} className="text-rose-500 mb-1" aria-hidden="true" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          Configuration error
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
          Organisation configuration is missing.
        </p>
      </div>
    );
  }

  const userRoleNames = currentUser.roles.map((role) => role.role.name);
  const isAdmin = userRoleNames.includes("Admin");
  const isManagement =
    userRoleNames.includes("Management") || userRoleNames.includes("Director");
  const isReviewer = userRoleNames.some((role) =>
    ["HR", "TL", "Manager"].includes(role),
  );

  const where: Record<string, unknown> = {};

  if (isAdmin || isManagement) {
    where.cycle = { orgId };
  } else if (isReviewer) {
    where.cycle = { orgId };
    where.OR = [
      { employeeId: session.user.id },
      { reviewers: { some: { userId: session.user.id } } },
    ];
  } else {
    where.employeeId = session.user.id;
  }

  if (sp.q) {
    where.employee = {
      OR: [
        { name: { contains: sp.q, mode: "insensitive" } },
        { employeeNumber: { equals: Number(sp.q) || undefined } },
      ],
    };
  }

  if (sp.stage) {
    where.stage = sp.stage;
  }

  if (sp.year) {
    where.cycle = { ...(where.cycle as object), year: Number(sp.year) };
  }

  if (sp.month && sp.year) {
    const yearValue = Number(sp.year);
    const monthValue = Number(sp.month);
    const startDate = new Date(Date.UTC(yearValue, monthValue - 1, 1));
    const endDate = new Date(Date.UTC(yearValue, monthValue, 0, 23, 59, 59));

    where.dueDate = {
      gte: startDate,
      lte: endDate,
    };
  }

  const appraisals = await db.appraisal.findMany({
    where,
    include: {
      cycle: true,
      employee: {
        select: {
          id: true,
          name: true,
          employeeNumber: true,
          department: { select: { name: true } },
        },
      },
      hikeDecision: {
        include: {
          slab: true,
        },
      },
      reviewerRatings: true,
      reviewers: {
        include: {
          user: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: { dueDate: "desc" },
    take: 100,
  });

  const canViewEmployeeDetail = isAdmin || isManagement;
  const canViewCycleDetail = true;

  return (
    <div className="space-y-6">
      <PerformanceSection>
        <PerformanceSectionHeader
          eyebrow="Performance reporting"
          title="Appraisal history"
          description="Review history and status logs of employee appraisal cycles."
          actions={
            <Badge className="bg-(--frappe-primary-soft)/10 text-(--frappe-primary-strong)">
              {appraisals.length} record{appraisals.length !== 1 ? "s" : ""}
            </Badge>
          }
        />

        <div className="px-5 pb-5">
          <HistoryFilters
            defaultQ={sp.q}
            defaultMonth={sp.month}
            defaultYear={sp.year}
            defaultStage={sp.stage}
            showSearch={isAdmin || isManagement || isReviewer}
          />
        </div>

        <div className="px-5 pb-5">
          <div className="overflow-x-auto">
            <PerformanceTable className="min-w-[800px] w-full text-left text-sm">
              <PerformanceTableHeader>
                <PerformanceTableRow className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs font-bold text-slate-500 dark:text-slate-400">
                  <PerformanceTableHead className="px-5 py-3.5 font-semibold">
                    Employee
                  </PerformanceTableHead>
                  {(isAdmin || isManagement) && (
                    <PerformanceTableHead className="px-5 py-3.5 font-semibold">
                      Emp #
                    </PerformanceTableHead>
                  )}
                  <PerformanceTableHead className="px-5 py-3.5 font-semibold">
                    Appraisal cycle
                  </PerformanceTableHead>
                  <PerformanceTableHead className="px-5 py-3.5 font-semibold">
                    Due date
                  </PerformanceTableHead>
                  <PerformanceTableHead className="px-5 py-3.5 font-semibold">
                    Stage
                  </PerformanceTableHead>
                  <PerformanceTableHead className="px-5 py-3.5 font-semibold">
                    Avg rating
                  </PerformanceTableHead>
                  <PerformanceTableHead className="px-5 py-3.5 font-semibold">
                    Grade
                  </PerformanceTableHead>
                  <PerformanceTableHead className="px-5 py-3.5 font-semibold">
                    Slab
                  </PerformanceTableHead>
                  <PerformanceTableHead className="px-5 py-3.5 font-semibold">
                    Final hike
                  </PerformanceTableHead>
                  {canViewCycleDetail && (
                    <PerformanceTableHead className="px-5 py-3.5 text-right font-semibold">
                      Actions
                    </PerformanceTableHead>
                  )}
                </PerformanceTableRow>
              </PerformanceTableHeader>
              <PerformanceTableBody className="divide-y divide-outline-variant/60 font-medium text-slate-500 dark:text-slate-400 dark:text-slate-100">
                {appraisals.length === 0 && (
                  <PerformanceTableRow>
                    <PerformanceTableCell
                      colSpan={10}
                      className="py-16 text-center text-sm font-medium text-slate-500 dark:text-slate-400"
                    >
                      No appraisal records found.
                    </PerformanceTableCell>
                  </PerformanceTableRow>
                )}

                {appraisals.map((appraisal) => {
                  const avg = getAverageReviewerRating(appraisal.reviewerRatings);
                  const decision = appraisal.hikeDecision;
                  const hikeFinal = appraisal.hikeFinal as
                    | { percent?: number; amount?: number }
                    | null;
                  const hikePercent = decision?.percent ?? hikeFinal?.percent;
                  const hikeAmount = decision?.amount ?? hikeFinal?.amount;

                  return (
                    <PerformanceTableRow
                      key={appraisal.id}
                      className="transition duration-150 hover:bg-slate-50 dark:hover:bg-slate-900/40"
                    >
                      <PerformanceTableCell className="px-5 py-3.5 font-bold text-slate-900 dark:text-slate-100">
                        {canViewEmployeeDetail ? (
                          <Link
                            href={`/hrms/employees/${appraisal.employee.id}`}
                            className="text-(--frappe-primary-strong) hover:underline"
                          >
                            {toTitleCase(appraisal.employee.name)}
                          </Link>
                        ) : (
                          toTitleCase(appraisal.employee.name)
                        )}
                      </PerformanceTableCell>
                      {(isAdmin || isManagement) && (
                        <PerformanceTableCell className="px-5 py-3.5 font-semibold text-slate-500 dark:text-slate-400">
                          {appraisal.employee.employeeNumber ?? "-"}
                        </PerformanceTableCell>
                      )}
                      <PerformanceTableCell className="px-5 py-3.5 text-slate-500 dark:text-slate-400">
                        {appraisal.cycle.name} ({appraisal.cycle.year})
                      </PerformanceTableCell>
                      <PerformanceTableCell className="px-5 py-3.5 font-semibold text-slate-500 dark:text-slate-400">
                        {new Date(appraisal.dueDate).toLocaleDateString("en-IN")}
                      </PerformanceTableCell>
                      <PerformanceTableCell className="px-5 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${STAGE_COLORS[appraisal.stage] ?? "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}
                        >
                          {appraisal.stage.replace(/_/g, " ")}
                        </span>
                      </PerformanceTableCell>
                      <PerformanceTableCell className="px-5 py-3.5 font-bold text-slate-900 dark:text-slate-100">
                        {avg !== null ? avg.toFixed(2) : "-"}
                      </PerformanceTableCell>
                      <PerformanceTableCell className="px-5 py-3.5">
                        {decision?.slab?.grade ? (
                          <span className="text-xs font-bold text-(--frappe-primary-strong) dark:text-(--frappe-primary-strong)">
                            {decision.slab.grade}
                          </span>
                        ) : (
                          "-"
                        )}
                      </PerformanceTableCell>
                      <PerformanceTableCell className="max-w-xs truncate px-5 py-3.5 text-slate-500 dark:text-slate-400">
                        {decision?.slab?.label ?? "-"}
                      </PerformanceTableCell>
                      <PerformanceTableCell className="px-5 py-3.5">
                        {hikeAmount !== undefined &&
                        hikePercent !== undefined ? (
                          <span className="whitespace-nowrap font-bold text-emerald-700 dark:text-emerald-300">
                            +Rs. {Number(hikeAmount).toLocaleString("en-IN")} (
                            {hikePercent}%)
                          </span>
                        ) : (
                          "-"
                        )}
                      </PerformanceTableCell>
                      {canViewCycleDetail && (
                        <PerformanceTableCell className="px-5 py-3.5 text-right">
                          <Link
                            href={`/ams/appraisals/${appraisal.id}`}
                            className="text-xs font-bold text-(--frappe-primary-strong) hover:underline"
                          >
                            {"View details ->"}
                          </Link>
                        </PerformanceTableCell>
                      )}
                    </PerformanceTableRow>
                  );
                })}
              </PerformanceTableBody>
            </PerformanceTable>
          </div>
        </div>
      </PerformanceSection>
    </div>
  );
}
