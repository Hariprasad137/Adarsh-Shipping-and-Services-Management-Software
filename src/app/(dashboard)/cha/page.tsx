import { ClickableRow } from "@/components/navigation/clickable-row";
import { getSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { can, requirePermission } from "@/lib/rbac";
import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import {
  AlertTriangle,
  ArrowRight,
  CheckSquare,
  FileCog,
  Gauge,
  Landmark,
  MoreHorizontal,
  Plane,
  Settings,
  Ship,
} from "lucide-react";
import { listChaDueDateWarnings, listFilingQueryEscalationWarnings, listJobTypesForSelection, listSection49ValidityWarnings } from "@/modules/cha/service";
import { DashboardCreateJob } from "@/modules/cha/components/dashboard-create-job";
import { getChaDashboardMetrics, listChaRecentActivity } from "@/modules/cha/dashboard/queries";
import { ChaActiveJobsTile } from "@/modules/cha/components/dashboard/cha-active-jobs-tile";
import { getChaLiveMetricsAction, type ChaLiveMetrics } from "@/modules/cha/dashboard/live-actions";
import { ButtonLink } from "@/components/ui/button";
import { JobFilingQueryWarningIndicator } from "@/modules/cha/components/warnings/job-filing-query-warning-indicator";
import { JobSection49ValidityWarningIndicator } from "@/modules/cha/components/warnings/job-section49-validity-warning-indicator";
import {
  OperationalDataTable,
  OperationalDataTableFooter,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalMode,
  OperationalPrimaryCell,
  OperationalRowAction,
  OperationalStatus,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
  OperationalVisibleRecords,
} from "@/components/data-display/operational-data-table";
import {
  formatChaBadgeLabel,
} from "@/lib/cha-badges";
import {
  ActivityTimeline,
  ActivityTimelineItem,
  ExpiryRow,
  OperationsEmptyState,
  OperationsOverview,
  OperationsOverviewGrid,
  OperationsOverviewHeader,
  OperationsPanel,
  PendingActionRow,
} from "@/components/data-display/operations-overview/operations-overview";
import { ChaDashboardFilterAction } from "@/modules/cha/components/dashboard/cha-dashboard-filter-action";
import { ChaDashboardSearchAction } from "@/modules/cha/components/dashboard/cha-dashboard-search-action";

function formatRelativeTime(date: Date) {
  const diffMs = Date.now() - date.getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diffMs < minute) return "Just now";
  if (diffMs < hour) return `${Math.max(1, Math.floor(diffMs / minute))} min ago`;
  if (diffMs < day) return `${Math.floor(diffMs / hour)} hr ago`;
  if (diffMs < 2 * day) return "Yesterday";
  if (diffMs < 7 * day) return `${Math.floor(diffMs / day)} days ago`;

  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function formatExpiryRemaining(message: string, tone: "destructive" | "warning") {
  const daysMatch = message.match(/in (\d+) day/);

  if (tone === "destructive") return "Expired";
  if (daysMatch?.[1] === "0") return "Expires today";
  if (daysMatch?.[1]) return `${daysMatch[1]} days remaining`;

  return "Review deadline";
}

function formatActivityTitle(event: string) {
  return event
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function activityPresentation(event: string) {
  const normalized = event.toLowerCase();

  if (normalized.includes("draft")) return { icon: "draft" as const, tone: "accent" as const };
  if (normalized.includes("approval")) return { icon: "approval" as const, tone: "warning" as const };
  if (normalized.includes("document") || normalized.includes("upload")) {
    return { icon: "document" as const, tone: "accent" as const };
  }
  if (normalized.includes("query")) return { icon: "clock" as const, tone: "warning" as const };
  if (normalized.includes("expense")) return { icon: "calendar" as const, tone: "danger" as const };
  if (normalized.includes("complete") || normalized.includes("filed")) {
    return { icon: "check" as const, tone: "success" as const };
  }
  if (normalized.includes("job")) return { icon: "document" as const, tone: "neutral" as const };

  return { icon: "activity" as const, tone: "neutral" as const };
}

type ChaDashboardProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

function getParamList(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value.map((item) => item.trim()).filter(Boolean);
  }

  return typeof value === "string" && value.trim() ? [value.trim()] : [];
}

export default async function ChaDashboard({ searchParams }: ChaDashboardProps) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) redirect("/setup");

  await requirePermission(session.user.id, "cha.access");
  const canCreateJob = await can(session.user.id, "cha.job.create");
  const params = searchParams ? await searchParams : {};
  const assignedSearch =
    typeof params.assignedSearch === "string" ? params.assignedSearch.trim() : "";
  const selectedJobTypes = getParamList(params.jobType);
  const selectedStages = getParamList(params.stage);
  const selectedCategories = getParamList(params.category);
  const assignedSearchFilter: Prisma.ChaJobWhereInput = assignedSearch
    ? {
        OR: [
          { jobNumber: { contains: assignedSearch, mode: "insensitive" as const } },
          { title: { contains: assignedSearch, mode: "insensitive" as const } },
          { customer: { name: { contains: assignedSearch, mode: "insensitive" as const } } },
          { jobType: { name: { contains: assignedSearch, mode: "insensitive" as const } } },
          {
            filing: {
              is: {
                billOfEntryNumber: { contains: assignedSearch, mode: "insensitive" as const },
              },
            },
          },
          {
            filing: {
              is: {
                shippingBillNumber: { contains: assignedSearch, mode: "insensitive" as const },
              },
            },
          },
        ],
      }
    : {};
  const assignedFilterConditions: Prisma.ChaJobWhereInput[] = [];

  if (selectedJobTypes.length > 0) {
    assignedFilterConditions.push({
      jobType: { name: { in: selectedJobTypes, mode: "insensitive" as const } },
    });
  }

  if (selectedStages.length > 0) {
    assignedFilterConditions.push({ stage: { in: selectedStages } });
  }

  if (selectedCategories.includes("high-priority")) {
    assignedFilterConditions.push({ priority: { in: ["HIGH", "URGENT"] } });
  }

  if (selectedCategories.includes("pending-filing")) {
    assignedFilterConditions.push({ stage: "FILING" });
  }

  const assignedDashboardFilters: Prisma.ChaJobWhereInput = {
    ...assignedSearchFilter,
    ...(assignedFilterConditions.length > 0 ? { AND: assignedFilterConditions } : {}),
  };

  const [
    dashboardMetrics,
    myJobs,
    jobTypes,
    pendingChecklistItems,
    pendingFilingItems,
    recentActivity,
  ] = await Promise.all([
    getChaDashboardMetrics(orgId),
    db.chaJob.findMany({
      where: {
        orgId,
        status: "ACTIVE",
        assignments: { some: { userId: session.user.id } },
        ...assignedDashboardFilters,
      },
      include: {
        customer: { select: { name: true } },
        jobType: { select: { name: true, movementDirection: true } },
        filing: {
          select: {
            billOfEntryNumber: true,
            shippingBillNumber: true,
          },
        },
        assignments: { select: { userId: true } },
        primaryOwner: { select: { id: true, name: true } },
        deletionRequests: {
          where: { status: { in: ["PENDING", "APPROVED"] } },
          select: { id: true },
          take: 1,
        },
      },
      take: 5,
      orderBy: { updatedAt: "desc" },
    }),
    listJobTypesForSelection(orgId),
    db.chaChecklistImport.findMany({
      where: { status: "PENDING_APPROVAL", job: { orgId, deletedAt: null } },
      select: {
        id: true,
        job: { select: { id: true, jobNumber: true, title: true } },
        uploadedAt: true,
      },
      orderBy: { uploadedAt: "asc" },
      take: 4,
    }),
    db.chaFiling.findMany({
      where: { status: "PENDING", job: { orgId, deletedAt: null } },
      include: {
        job: { select: { id: true, jobNumber: true, title: true } },
      },
      orderBy: [{ estimatedFilingDate: "asc" }, { id: "asc" }],
      take: 4,
    }),
    listChaRecentActivity(orgId),
  ]);

  const visibleJobIds = myJobs.map((job) => job.id);
  const [dueDateWarnings, section49Warnings, filingQueryWarnings] = await Promise.all([
    listChaDueDateWarnings(session.user.id, orgId, {
      jobIds: visibleJobIds,
      createNotifications: false,
    }),
    listSection49ValidityWarnings(session.user.id, orgId, visibleJobIds),
    listFilingQueryEscalationWarnings(session.user.id, orgId, visibleJobIds),
  ]);

  const filingQueryWarningMap = new Map(
    filingQueryWarnings.map((warning) => [
      warning.jobId,
      {
        queryTitle: warning.queryTitle,
        overdueQueryCount: warning.overdueQueryCount,
        reminderTriggeredAt: warning.reminderTriggeredAt.toISOString(),
        warningTriggeredAt: warning.warningTriggeredAt.toISOString(),
        staleMinutes: warning.staleMinutes,
      },
    ]),
  );

  const section49WarningMap = new Map(
    section49Warnings.map((warning) => [
      warning.jobId,
      {
        severity: warning.severity as "expired" | "expiring",
        daysUntilExpiry: warning.daysUntilExpiry,
        validityDate: warning.validityDate.toISOString(),
        message:
          warning.severity === "expired"
            ? `Section 49 validity expired on ${warning.validityDate.toLocaleDateString("en-IN")}.`
            : `Section 49 validity is expiring in ${warning.daysUntilExpiry} day(s) on ${warning.validityDate.toLocaleDateString("en-IN")}.`,
      },
    ]),
  );

  const metrics = [
    {
      title: "Checklists Pending",
      value: dashboardMetrics.pendingChecklists,
      note: "Awaiting manager review decision",
      accent: "orange" as const,
      icon: CheckSquare,
    },
    {
      title: "Pending Filings",
      value: dashboardMetrics.pendingFilings,
      note: "Awaiting customs BOE/SB submissions",
      accent: "blue" as const,
      icon: FileCog,
    },
    {
      title: "Urgent Expenses",
      value: dashboardMetrics.urgentExpenses,
      note: "Immediate payouts required",
      accent: "orange" as const,
      icon: AlertTriangle,
    },
    {
      title: "Outstanding Advances",
      value: `\u20B9${dashboardMetrics.outstandingAdvance.toLocaleString("en-IN")}`,
      note: "Expected follow-up collections",
      accent: "orange" as const,
      icon: Landmark,
    },
  ];

  const pendingActions = [
    ...pendingChecklistItems.map((item) => ({
      id: `checklist-${item.id}`,
      actionLabel: "Review",
      jobNumber: item.job.jobNumber,
      meta: `${item.job.title || "Checklist"} - Assigned to you`,
      status: "Due soon",
      title: "Checklist approval pending",
      href: `/cha/jobs/${item.job.id}?tab=checklist`,
      tone: "warning" as const,
    })),
    ...pendingFilingItems.map((item) => ({
      id: `filing-${item.id}`,
      actionLabel: "Continue",
      jobNumber: item.job.jobNumber,
      meta: "Filing workspace - Assigned to you",
      status: "High priority",
      title: "Filing submission required",
      href: `/cha/jobs/${item.job.id}?tab=filing`,
      tone: "accent" as const,
    })),
    ...filingQueryWarnings.slice(0, 3).map((warning) => ({
      id: `query-${warning.jobId}`,
      actionLabel: "Open",
      jobNumber: warning.jobNumber,
      meta: `${warning.queryTitle} - Customs query`,
      status: "Attention",
      title: "Open customs query",
      href: `/cha/jobs/${warning.jobId}?tab=filing`,
      tone: "warning" as const,
    })),
  ].slice(0, 4);

  const expiringItems = dueDateWarnings
    .slice(0, 4)
    .map((warning) => ({
      id: warning.notificationId,
      label: warning.type.replace(/_/g, " "),
      jobNumber: warning.jobNumber,
      message: warning.message,
      remaining: formatExpiryRemaining(
        warning.message,
        warning.severity === "expired" ? "destructive" : "warning",
      ),
      href: warning.link,
      tone: warning.severity === "expired" ? "danger" as const : "warning" as const,
    }));

  const metricToneClass: Record<"blue" | "orange", string> = {
    blue: "bg-(--frappe-primary-soft) text-(--frappe-primary)",
    orange: "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  };

  const liveMetricsResult = await getChaLiveMetricsAction();
  const liveMetricsInitial: ChaLiveMetrics = liveMetricsResult.ok
    ? (liveMetricsResult.data as ChaLiveMetrics)
    : {
        activeJobs: dashboardMetrics.activeJobs,
        pendingChecklists: dashboardMetrics.pendingChecklists,
        pendingFilings: dashboardMetrics.pendingFilings,
        urgentExpenses: dashboardMetrics.urgentExpenses,
        trend: [],
      };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
          <Gauge aria-hidden size={22} />
        </div>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
            Customs operations
          </span>
          <h1 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            CHA
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Track customs jobs, filings, and approvals.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
        <ChaActiveJobsTile initial={liveMetricsInitial} />
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.title} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{metric.title}</span>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${metricToneClass[metric.accent]}`}>
                  <Icon aria-hidden size={15} />
                </span>
              </div>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-2">{metric.value}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{metric.note}</p>
            </div>
          );
        })}
      </div>

      <section className="space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">My Assigned Jobs</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Open or manage the jobs currently assigned to you.</p>
        </div>
        <OperationalDataTable>
          <OperationalDataTableHeader
            hideIdentity
            actions={
              <>
                <ChaDashboardSearchAction value={assignedSearch} />
                <DashboardCreateJob
                  canCreateJob={canCreateJob}
                />
                <ChaDashboardFilterAction
                  jobTypes={jobTypes.map((jobType) => jobType.name)}
                  selectedCategories={selectedCategories}
                  selectedJobTypes={selectedJobTypes}
                  selectedStages={selectedStages}
                  stages={["DOCUMENT_COLLECTION", "CHECKLIST_PREPARATION", "CHECKLIST_APPROVAL", "FILING", "FILED"]}
                />
                <ButtonLink href="/cha/jobs" variant="outline" size="sm">
                  View All
                  <ArrowRight size={14} aria-hidden="true" />
                </ButtonLink>
                <ButtonLink href="/cha/settings" variant="outline" size="sm">
                  <Settings size={14} aria-hidden="true" />
                  Settings
                </ButtonLink>
                <OperationalVisibleRecords visible={myJobs.length} total={myJobs.length} />
              </>
            }
          />
          <OperationalDataTableWrap>
            <OperationalTable>
              <thead>
                <tr>
                  <OperationalTableHead>
                    <input
                      type="checkbox"
                      aria-label="Select all assigned jobs"
                      className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                    />
                  </OperationalTableHead>
                  <OperationalTableHead>Job Number</OperationalTableHead>
                  <OperationalTableHead>Customer</OperationalTableHead>
                  <OperationalTableHead>Mode</OperationalTableHead>
                  <OperationalTableHead>Current Stage</OperationalTableHead>
                  <OperationalTableHead>Priority</OperationalTableHead>
                  <OperationalTableHead />
                </tr>
              </thead>
              <tbody>
                {myJobs.length === 0 ? (
                  <OperationalTableEmpty colSpan={7}>
                    <div className="flex flex-col items-center justify-center p-14 text-center">
                      <p className="text-sm text-slate-800 dark:text-slate-100">You don&apos;t have any active job assignments yet.</p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">New work will appear here automatically.</p>
                    </div>
                  </OperationalTableEmpty>
                ) : (
                  myJobs.map((job) => {
                    const filingReference =
                      job.jobType.movementDirection === "IMPORT"
                        ? job.filing?.billOfEntryNumber
                        : job.jobType.movementDirection === "EXPORT"
                          ? job.filing?.shippingBillNumber
                          : job.filing?.billOfEntryNumber || job.filing?.shippingBillNumber;
                    const isAir = job.jobType.name.toLowerCase().includes("air");

                    return (
                      <ClickableRow key={job.id} href={`/cha/jobs/${job.id}`}>
                        <OperationalTableCell>
                          <input
                            type="checkbox"
                            aria-label={`Select ${job.jobNumber}`}
                            className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                          />
                        </OperationalTableCell>
                        <OperationalPrimaryCell
                          primary={
                            <span className="flex items-center gap-2">
                              <Link href={`/cha/jobs/${job.id}`} className="transition-colors hover:text-(--frappe-primary)">
                                {job.jobNumber}
                              </Link>
                              {section49WarningMap.get(job.id) ? (
                                <JobSection49ValidityWarningIndicator
                                  jobId={job.id}
                                  warning={section49WarningMap.get(job.id)!}
                                />
                              ) : null}
                              {filingQueryWarningMap.get(job.id) ? (
                                <JobFilingQueryWarningIndicator
                                  jobId={job.id}
                                  warning={filingQueryWarningMap.get(job.id)!}
                                />
                              ) : null}
                            </span>
                          }
                          secondary={filingReference || "Reference pending"}
                        />
                        <OperationalTableCell>{job.customer.name}</OperationalTableCell>
                        <OperationalTableCell>
                          <OperationalMode icon={isAir ? <Plane size={13} /> : <Ship size={13} />}>
                            {job.jobType.name}
                          </OperationalMode>
                        </OperationalTableCell>
                        <OperationalTableCell>{formatChaBadgeLabel(job.stage)}</OperationalTableCell>
                        <OperationalTableCell>
                          <OperationalStatus
                            tone={
                              job.priority === "HIGH" || job.priority === "URGENT"
                                ? "warning"
                                : job.stage === "FILED"
                                  ? "success"
                                  : "info"
                            }
                          >
                            {job.priority}
                          </OperationalStatus>
                        </OperationalTableCell>
                        <OperationalTableCell>
                          <OperationalRowAction>
                            <MoreHorizontal size={16} aria-hidden="true" />
                          </OperationalRowAction>
                        </OperationalTableCell>
                      </ClickableRow>
                    );
                  })
                )}
              </tbody>
            </OperationalTable>
          </OperationalDataTableWrap>
          <OperationalDataTableFooter
            summary={`Showing ${myJobs.length === 0 ? "0" : `1-${myJobs.length}`} of ${myJobs.length} assigned jobs`}
          />
        </OperationalDataTable>
      </section>

      <OperationsOverview>
        <OperationsOverviewHeader refreshHref="/cha" />
        <OperationsOverviewGrid>
          <OperationsPanel
            count={pendingActions.length}
            label="Work queue"
            title="Pending Actions"
          >
            {pendingActions.length === 0 ? (
              <OperationsEmptyState
                icon="check"
                text="No immediate CHA action is required from your workspace."
                title="You're all caught up"
              />
            ) : (
              <div>
                {pendingActions.map((item) => (
                  <PendingActionRow
                    key={item.id}
                    actionLabel={item.actionLabel}
                    href={item.href}
                    jobNumber={item.jobNumber}
                    meta={item.meta}
                    status={item.status}
                    title={item.title}
                    tone={item.tone}
                  />
                ))}
              </div>
            )}
          </OperationsPanel>

          <OperationsPanel
            count={expiringItems.length}
            label="Validity monitor"
            title="Expiring Soon"
          >
            {expiringItems.length === 0 ? (
              <OperationsEmptyState
                icon="shield"
                label="Checked just now"
                text="No document validity or workflow deadlines require attention right now."
                title="No upcoming expiries"
              />
            ) : (
              <div>
                {expiringItems.map((item) => (
                  <ExpiryRow
                    key={item.id}
                    href={item.href}
                    jobNumber={item.jobNumber}
                    label={formatChaBadgeLabel(item.label)}
                    message={item.message}
                    remaining={item.remaining}
                    tone={item.tone}
                  />
                ))}
              </div>
            )}
          </OperationsPanel>

          <OperationsPanel
            className="lg:col-span-2"
            count={Math.min(recentActivity.length, 6)}
            label="Operational feed"
            title="Recent Activity"
          >
            {recentActivity.length === 0 ? (
              <OperationsEmptyState
                icon="activity"
                text="System and job updates will appear here as work moves forward."
                title="No recent activity"
              />
            ) : (
              <ActivityTimeline>
                {recentActivity.slice(0, 6).map((log) => {
                  const presentation = activityPresentation(log.event);
                  const jobHref = log.jobId ? `/cha/jobs/${log.jobId}` : undefined;

                  return (
                    <ActivityTimelineItem
                      key={log.id}
                      actor={log.actorName || "System"}
                      description={log.remarks || "Operational event logged."}
                      exactTime={log.timestamp.toISOString()}
                      href={jobHref}
                      icon={presentation.icon}
                      jobHref={jobHref}
                      jobNumber={log.jobNumber ?? undefined}
                      relativeTime={formatRelativeTime(log.timestamp)}
                      title={formatActivityTitle(log.event)}
                      tone={presentation.tone}
                    />
                  );
                })}
              </ActivityTimeline>
            )}
          </OperationsPanel>
        </OperationsOverviewGrid>
      </OperationsOverview>
    </div>
  );
}

