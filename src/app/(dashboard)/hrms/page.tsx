import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getNow } from "@/lib/clock";
import { loadCaps } from "@/lib/rbac";
import { isRecruitEnabled } from "@/lib/recruit-flag";
import { getOrg, getRoles } from "@/modules/core/organisation/service";
import { listUsersForDashboard } from "@/modules/core/user/service";
import { getAttendanceTrend, getTodayAttendancePulse } from "@/modules/attendance/service";
import { db } from "@/lib/db";
import { RECRUIT_APP_STAGES_TERMINAL } from "@/modules/recruit/types";
import { getEmployerDashboardCounts } from "@/modules/recruit/employer-service";
import { HrmsActiveHeadcountValue } from "@/modules/hrms/components/hrms-active-headcount-value";
import { getHrmsLiveMetricsAction, type HrmsLiveMetrics } from "@/modules/hrms/live-actions";
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  Clock3,
  FolderKanban,
  HelpCircle,
  IdCard,
  Mail,
  ReceiptIndianRupee,
  ShieldCheck,
  UserCheck2,
  UserPlus,
  Users,
} from "lucide-react";

function formatMonth(value: Date) {
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(value);
}

function formatCurrency(value: number) {
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  return `₹${value.toFixed(0)}`;
}

/** Smooth quadratic-bezier path through real data points (midpoint technique) — avoids jagged straight-line zigzags on sparse series without inventing intermediate values. */
function buildSmoothPath(points: [number, number][]): string {
  if (points.length === 0) return "";
  if (points.length < 3) {
    return `M${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L")}`;
  }
  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const midX = (x0 + x1) / 2;
    const midY = (y0 + y1) / 2;
    d += ` Q${x0.toFixed(1)},${y0.toFixed(1)} ${midX.toFixed(1)},${midY.toFixed(1)}`;
  }
  const [lastX, lastY] = points[points.length - 1];
  d += ` L${lastX.toFixed(1)},${lastY.toFixed(1)}`;
  return d;
}

function buildSparkline(values: number[], width = 80, height = 32) {
  const max = Math.max(1, ...values);
  const stepX = values.length > 1 ? width / (values.length - 1) : width;
  const points: [number, number][] = values.map((v, i) => [i * stepX, height - (v / max) * height]);
  const linePath = buildSmoothPath(points);
  const areaPath = points.length > 0 ? `${linePath} L${width},${height} L0,${height} Z` : "";
  return { linePath, areaPath, width, height };
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

const AVATAR_TONES = [
  "bg-violet-100 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300",
  "bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300",
  "bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300",
  "bg-emerald-100 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300",
  "bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300",
];

const DONUT_COLORS = ["#4f46e5", "#3b82f6", "#059669", "#d97706", "#9333ea", "#94a3b8"];

export default async function HrmsDashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const orgId = session.user.orgId!;
  const now = await getNow();
  await loadCaps(session.user.id);
  const recruitEnabled = isRecruitEnabled();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [
    org,
    recentEmployees,
    roles,
    totalActiveCount,
    joinedThisMonthCount,
    pendingLeaveRequests,
    openCases,
    pendingTasks,
    pendingTravelRequests,
    pendingWorkReports,
    activeInvitations,
    letterActions,
    payrollRunsInMotion,
    payrollHistory,
    recruitJobsOpen,
    recruitApplicationsOpen,
    recruitCounts,
    attendancePulse,
    attendanceTrend,
    departmentHeadcount,
    branchHeadcount,
  ] = await Promise.all([
    getOrg(orgId),
    listUsersForDashboard(orgId, { active: true, take: 6 }),
    getRoles(orgId),
    db.user.count({ where: { orgId, active: true } }),
    db.user.count({ where: { orgId, active: true, createdAt: { gte: startOfMonth } } }),
    db.leaveRequest.count({ where: { user: { orgId }, status: "pending" } }),
    db.hRCase.count({ where: { orgId, status: { in: ["OPEN", "ASSIGNED", "IN_PROGRESS"] } } }),
    db.hrmsTask.count({ where: { orgId, status: "PENDING" } }),
    db.travelRequest.count({ where: { orgId, status: "PENDING" } }),
    db.workReport.count({ where: { orgId, status: "PENDING" } }),
    db.employeeInvitation.count({
      where: { orgId, consumedAt: null, revokedAt: null, expiresAt: { gt: now } },
    }),
    db.hRLetterRequest.count({
      where: { orgId, status: { in: ["HR_REVIEW", "LEGAL_REVIEW", "MGMT_APPROVAL", "READY_TO_ISSUE"] } },
    }),
    db.payrollBatch.count({ where: { orgId, status: { in: ["DRAFT", "FINALIZED"] } } }),
    db.payrollBatch.findMany({
      where: { orgId },
      orderBy: [{ month: "desc" }, { createdAt: "desc" }],
      take: 4,
      select: { month: true, status: true, type: true, totalAmount: true },
    }),
    recruitEnabled
      ? db.recruitJobOpening.count({ where: { orgId, deletedAt: null, status: { in: ["APPROVED", "PUBLISHED"] } } })
      : Promise.resolve(0),
    recruitEnabled
      ? db.recruitApplication.count({ where: { orgId, deletedAt: null, stage: { notIn: [...RECRUIT_APP_STAGES_TERMINAL] } } })
      : Promise.resolve(0),
    recruitEnabled ? getEmployerDashboardCounts(orgId) : Promise.resolve(null),
    getTodayAttendancePulse(orgId),
    getAttendanceTrend(orgId, 14),
    db.user.groupBy({ by: ["departmentId"], where: { orgId, active: true }, _count: { id: true } }),
    db.user.groupBy({ by: ["branchId"], where: { orgId, active: true }, _count: { id: true } }),
  ]);

  const latestPayrollBatch = payrollHistory[0] ?? null;
  const pendingApprovalsCount = pendingLeaveRequests + pendingTravelRequests + pendingWorkReports;
  const serviceLoad = openCases + pendingTasks + letterActions;

  const departmentNameById = new Map(org?.departments.map((d) => [d.id, d.name]) ?? []);
  const branchNameById = new Map(org?.branches.map((b) => [b.id, b.name]) ?? []);

  const departmentBreakdown = departmentHeadcount
    .map((row) => ({
      id: row.departmentId,
      name: row.departmentId ? departmentNameById.get(row.departmentId) ?? "Unassigned" : "Unassigned",
      count: row._count.id,
    }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);

  const topDepartments = departmentBreakdown.slice(0, 5);
  const otherDeptCount = departmentBreakdown.slice(5).reduce((sum, d) => sum + d.count, 0);
  const donutSlices = otherDeptCount > 0
    ? [...topDepartments, { id: "other", name: "Other", count: otherDeptCount }]
    : topDepartments;
  const donutTotal = donutSlices.reduce((sum, d) => sum + d.count, 0) || 1;

  const CIRC = 2 * Math.PI * 38;
  let offsetAcc = 0;
  const donutArcs = donutSlices.map((slice, index) => {
    const length = (slice.count / donutTotal) * CIRC;
    const arc = { ...slice, color: DONUT_COLORS[index % DONUT_COLORS.length], length, offset: -offsetAcc };
    offsetAcc += length;
    return arc;
  });

  const topBranches = branchHeadcount
    .map((row) => ({
      id: row.branchId,
      name: row.branchId ? branchNameById.get(row.branchId) ?? "Unassigned" : "Unassigned",
      count: row._count.id,
    }))
    .filter((row) => row.id && row.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 3);

  const branchPresence = await Promise.all(
    topBranches.map(async (branch) => {
      const present = await db.attendancePunch.count({
        where: { date: todayStart, status: "PRESENT", user: { orgId, branchId: branch.id! } },
      });
      return { ...branch, present, percent: branch.count > 0 ? Math.round((present / branch.count) * 100) : 0 };
    }),
  );

  const recruitStageGroups = recruitCounts
    ? {
        screening:
          (recruitCounts.applicationsByStage.RESUME_REVIEW ?? 0)
          + (recruitCounts.applicationsByStage.SCREENING ?? 0)
          + (recruitCounts.applicationsByStage.SHORTLISTED ?? 0)
          + (recruitCounts.applicationsByStage.ASSESSMENT ?? 0),
        interview:
          (recruitCounts.applicationsByStage.INTERVIEW ?? 0)
          + (recruitCounts.applicationsByStage.HIRING_MANAGER_REVIEW ?? 0),
        offer:
          (recruitCounts.applicationsByStage.OFFER_APPROVAL ?? 0)
          + (recruitCounts.applicationsByStage.OFFER_SENT ?? 0)
          + (recruitCounts.applicationsByStage.OFFER_ACCEPTED ?? 0),
        onboarding: recruitCounts.applicationsByStage.HIRED ?? 0,
      }
    : null;
  const recruitPipelineTotal = recruitStageGroups
    ? recruitStageGroups.screening + recruitStageGroups.interview + recruitStageGroups.offer + recruitStageGroups.onboarding
    : 0;

  // Sparkline series — every one derived from a real aggregate already computed above, no invented points.
  const dailyTotalPunches = attendanceTrend.map((d) => d.onTime + d.late);
  const dailyOnTimePunches = attendanceTrend.map((d) => d.onTime);
  const queueLoadSeries = [openCases, pendingTasks, letterActions, serviceLoad];
  const payrollTrendSeries = [...payrollHistory].reverse().map((b) => Number(b.totalAmount));

  const summaryStats = [
    {
      label: "Active workforce",
      value: totalActiveCount,
      detail: `${org?.departments.length ?? 0} depts · ${org?.branches.length ?? 0} branches · ${roles.length} roles`,
      badge: joinedThisMonthCount > 0 ? `+${joinedThisMonthCount} this month` : null,
      icon: Users,
      accent: "blue",
      sparkline: dailyTotalPunches,
    },
    {
      label: "Avg Check-in",
      value: attendancePulse.averageCheckIn ?? "—",
      detail: `${attendancePulse.checkedInCount} checked in today`,
      badge: attendancePulse.checkedInCount > 0 ? `${attendancePulse.onTimePercent}% on-time` : null,
      icon: Clock3,
      accent: "indigo",
      sparkline: dailyOnTimePunches,
    },
    {
      label: "Queue & SLA",
      value: serviceLoad,
      detail: `${openCases} cases · ${pendingTasks} tasks · ${letterActions} letters`,
      badge: serviceLoad === 0 ? "All clear" : `${serviceLoad} review`,
      icon: HelpCircle,
      accent: "emerald",
      sparkline: queueLoadSeries,
    },
    {
      label: latestPayrollBatch ? "Latest Payroll" : "Payroll",
      value: latestPayrollBatch ? formatCurrency(Number(latestPayrollBatch.totalAmount)) : "—",
      detail: latestPayrollBatch ? `${formatMonth(latestPayrollBatch.month)}` : "No active payroll run",
      badge: latestPayrollBatch ? latestPayrollBatch.status : null,
      icon: ReceiptIndianRupee,
      accent: "amber",
      sparkline: payrollTrendSeries,
    },
  ] as const;

  const accentChip: Record<string, string> = {
    blue: "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400",
    indigo: "bg-(--frappe-primary-soft) text-(--frappe-primary)",
    emerald: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400",
    amber: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400",
  };

  const hrWorkspaces = [
    { href: "/hrms/employees", label: "Employee directory", detail: `${totalActiveCount} active records`, icon: IdCard, tone: "indigo" },
    { href: "/hrms/approvals", label: "Approvals central", detail: `${pendingApprovalsCount} awaiting decision`, icon: UserCheck2, tone: "emerald" },
    { href: "/hrms/payroll", label: "Payroll operations", detail: latestPayrollBatch ? latestPayrollBatch.status.toLowerCase() : "Configure runs", icon: ReceiptIndianRupee, tone: "blue" },
    { href: "/hrms/onboarding", label: "Onboarding & Hiring", detail: recruitEnabled ? `${recruitJobsOpen} open positions` : "Checklists & new joiners", icon: UserPlus, tone: "amber" },
    { href: "/hrms/files", label: "Document drive", detail: `${letterActions} letter requests`, icon: FolderKanban, tone: "purple" },
    { href: "/hrms/helpdesk", label: "HR Helpdesk", detail: `${openCases} open support tickets`, icon: HelpCircle, tone: "rose" },
    { href: "/hrms/org-structure", label: "Organisation structure", detail: `${org?.departments.length ?? 0} departments`, icon: Building2, tone: "teal" },
    { href: "/hrms/settings", label: "HRMS Settings", detail: "Permissions & configuration", icon: ShieldCheck, tone: "slate" },
  ] as const;

  const workspaceTone: Record<string, string> = {
    indigo: "bg-(--frappe-primary-soft) text-(--frappe-primary) group-hover:bg-(--frappe-primary) group-hover:text-white",
    emerald: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 group-hover:bg-emerald-600 group-hover:text-white",
    blue: "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 group-hover:bg-blue-600 group-hover:text-white",
    amber: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 group-hover:bg-amber-600 group-hover:text-white",
    purple: "bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 group-hover:bg-purple-600 group-hover:text-white",
    rose: "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 group-hover:bg-rose-600 group-hover:text-white",
    teal: "bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 group-hover:bg-teal-600 group-hover:text-white",
    slate: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 group-hover:bg-slate-700 group-hover:text-white",
  };

  const actionQueueItems = [
    { label: "Leave requests", count: pendingLeaveRequests, href: "/attendance/leaves" },
    { label: "HR Cases", count: openCases, href: "/hrms/helpdesk" },
    { label: "Pending tasks", count: pendingTasks, href: "/hrms/tasks" },
    { label: "Travel requests", count: pendingTravelRequests, href: "/hrms/travel" },
    { label: "Work reports", count: pendingWorkReports, href: "/hrms/work-reports" },
    { label: "Letter approvals", count: letterActions, href: "/hrms/letters" },
  ] as const;

  // Attendance trend chart geometry (real series, scaled to its own range, smoothed through real points)
  const trendMax = Math.max(1, ...attendanceTrend.map((d) => d.onTime + d.late));
  const chartW = 540;
  const chartH = 140;
  const stepX = attendanceTrend.length > 1 ? chartW / (attendanceTrend.length - 1) : chartW;
  const onTimeGeomPoints: [number, number][] = attendanceTrend.map((d, i) => [
    i * stepX,
    chartH - (d.onTime / trendMax) * chartH,
  ]);
  const onTimePath = buildSmoothPath(onTimeGeomPoints);
  const onTimeAreaPath = `${onTimePath} L${chartW},${chartH} L0,${chartH} Z`;
  const lateGeomPoints: [number, number][] = attendanceTrend.map((d, i) => [
    i * stepX,
    chartH - (d.late / trendMax) * chartH,
  ]);
  const latePath = buildSmoothPath(lateGeomPoints);

  const hrmsLiveMetricsResult = await getHrmsLiveMetricsAction();
  const hrmsLiveMetricsInitial: HrmsLiveMetrics = hrmsLiveMetricsResult.ok
    ? (hrmsLiveMetricsResult.data as HrmsLiveMetrics)
    : {
        activeHeadcount: totalActiveCount,
        joinedThisMonth: joinedThisMonthCount,
        pendingApprovals: pendingApprovalsCount,
        openCases,
        trend: [],
      };

  return (
    <div className="space-y-6">
      {/* Page header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
            <Users aria-hidden size={22} />
          </div>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-(--frappe-primary-strong) uppercase bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) px-2.5 py-0.5 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-(--frappe-primary)" />
              People Operations
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">HRMS</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
              Employees, hiring, payroll, and people services across active branches and departments.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/hrms/approvals"
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs transition-colors"
          >
            <UserCheck2 size={14} className="mr-1.5 text-slate-500" aria-hidden="true" />
            Open approvals desk
          </Link>
          <Link
            href="/hrms/employees/new"
            className="inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) rounded-lg shadow-sm transition-colors"
          >
            <UserPlus size={14} className="mr-1.5" aria-hidden="true" />
            New employee
          </Link>
        </div>
      </section>

      {/* KPI cards — structure matches the main dashboard's kpi card (dashboard-overview.tsx) exactly */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {summaryStats.map((stat) => {
          const Icon = stat.icon;
          const sparklineValues: number[] = [...stat.sparkline];
          const spark = buildSparkline(sparklineValues);
          const hasSparkline = sparklineValues.some((v) => v > 0);
          return (
            <div
              key={stat.label}
              className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-xs hover:shadow-sm transition duration-200 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between">
                <h3 className="text-sm font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">
                  {stat.label}
                </h3>
                <span className={`p-1.5 rounded-md shrink-0 ${accentChip[stat.accent]}`}>
                  <Icon size={16} aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3 flex items-end justify-between gap-2">
                <div>
                  <span className="text-2xl font-bold text-slate-900 dark:text-white">
                    {stat.label === "Active workforce" ? (
                      <HrmsActiveHeadcountValue initial={hrmsLiveMetricsInitial} />
                    ) : (
                      stat.value
                    )}
                  </span>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 line-clamp-1">{stat.detail}</p>
                  {stat.badge ? (
                    <span className="mt-1 inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 rounded">
                      {stat.badge}
                    </span>
                  ) : null}
                </div>
                {hasSparkline ? (
                  <svg
                    className="w-16 h-7 shrink-0 overflow-visible"
                    viewBox={`0 0 ${spark.width} ${spark.height}`}
                    preserveAspectRatio="none"
                  >
                    <path d={spark.areaPath} fill="var(--frappe-primary)" opacity="0.12" />
                    <path d={spark.linePath} fill="none" stroke="var(--frappe-primary)" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                ) : null}
              </div>
            </div>
          );
        })}
      </section>

      {/* Analytics row: attendance trend + department donut */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <span className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                Workforce Attendance Trend
              </span>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                Daily check-ins, last {attendanceTrend.length} days
              </h3>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-(--frappe-primary)" />
                <span className="text-slate-600 dark:text-slate-300 font-medium">On-time</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span className="text-slate-600 dark:text-slate-300 font-medium">Late</span>
              </div>
            </div>
          </div>
          <div className="my-4 h-40 w-full">
            {attendanceTrend.some((d) => d.onTime + d.late > 0) ? (
              <svg className="w-full h-full" preserveAspectRatio="none" viewBox={`0 0 ${chartW} ${chartH}`}>
                <defs>
                  <linearGradient id="onTimeGradient" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--frappe-primary)" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="var(--frappe-primary)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={onTimeAreaPath} fill="url(#onTimeGradient)" />
                <path d={onTimePath} fill="none" stroke="var(--frappe-primary)" strokeWidth="2.5" />
                <path d={latePath} fill="none" stroke="#f59e0b" strokeWidth="2" />
              </svg>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400 dark:text-slate-500">
                No attendance data recorded in this window yet.
              </div>
            )}
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 font-mono pt-1 border-t border-slate-100 dark:border-slate-800">
            <span>{attendanceTrend[0]?.date}</span>
            <span className="text-(--frappe-primary-strong) font-semibold">
              Today ({attendanceTrend[attendanceTrend.length - 1]?.date})
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <span className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">
                Workforce Composition
              </span>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">Headcount by department</h3>
            </div>
            <span className="text-xs font-semibold text-(--frappe-primary) bg-(--frappe-primary-soft) px-2 py-0.5 rounded">
              {totalActiveCount} Active
            </span>
          </div>
          {donutSlices.length > 0 ? (
            <div className="my-3 flex flex-col sm:flex-row items-center justify-center gap-6">
              <div className="relative w-32 h-32 shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" fill="none" r="38" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="12" />
                  {donutArcs.map((arc) => (
                    <circle
                      key={arc.id ?? arc.name}
                      cx="50"
                      cy="50"
                      fill="none"
                      r="38"
                      stroke={arc.color}
                      strokeDasharray={`${arc.length.toFixed(2)} ${CIRC.toFixed(2)}`}
                      strokeDashoffset={arc.offset.toFixed(2)}
                      strokeWidth="12"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center select-none">
                  <span className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-none">{totalActiveCount}</span>
                  <span className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 mt-0.5 tracking-wider">Staff</span>
                </div>
              </div>
              <div className="flex-1 w-full space-y-1.5 text-xs">
                {donutArcs.map((arc) => (
                  <div key={arc.id ?? arc.name} className="flex items-center justify-between p-1 rounded hover:bg-slate-50 dark:hover:bg-slate-800/60">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: arc.color }} />
                      <span className="font-medium text-slate-700 dark:text-slate-300">{arc.name}</span>
                    </div>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {arc.count} ({Math.round((arc.count / donutTotal) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="my-3 flex items-center justify-center text-xs text-slate-400 dark:text-slate-500 py-10">
              No department assignments yet.
            </div>
          )}
          <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            <span>{org?.branches.length ?? 0} operating branches</span>
          </div>
        </div>
      </section>

      {/* Branch capacity row */}
      {branchPresence.length > 0 ? (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {branchPresence.map((branch) => (
            <div
              key={branch.id}
              className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs flex items-center justify-between"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${branch.percent >= 90 ? "bg-emerald-500" : branch.percent >= 75 ? "bg-blue-500" : "bg-amber-500"}`} />
                  <span className="text-[11px] font-bold uppercase text-slate-400 dark:text-slate-500 tracking-wider">Branch</span>
                </div>
                <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{branch.name}</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {branch.present} of {branch.count} present today
                </p>
              </div>
              <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" fill="none" r="14" stroke="currentColor" className="text-slate-100 dark:text-slate-800" strokeWidth="3.5" />
                  <circle
                    cx="18"
                    cy="18"
                    fill="none"
                    r="14"
                    stroke="var(--frappe-primary)"
                    strokeDasharray={`${Math.min(100, branch.percent) * 0.88} 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-[11px] font-bold text-slate-800 dark:text-slate-200">{branch.percent}%</span>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {/* Two-column main content */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Action queues */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">Action Queues</p>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Pending workforce requests</h2>
              </div>
            </div>
            <div className="space-y-2.5">
              {actionQueueItems.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`rounded-xl p-4 border shadow-xs flex items-center justify-between transition-colors ${
                    item.count > 0
                      ? "border-2 border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft)"
                      : "bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <div>
                    <span className={`text-[11px] font-bold tracking-wider uppercase ${item.count > 0 ? "text-(--frappe-primary-strong)" : "text-slate-400 dark:text-slate-500"}`}>
                      {item.label}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200 mt-0.5 flex items-center gap-2">
                      {item.count > 0 ? `${item.count} item${item.count === 1 ? "" : "s"} require review` : "Queue is clear"}
                      {item.count > 0 ? <span className="w-2 h-2 rounded-full bg-amber-500" /> : null}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.count > 0
                        ? `Click to inspect and process ${item.label.toLowerCase()}.`
                        : `No pending ${item.label.toLowerCase()} waiting.`}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold shrink-0 ml-3 ${
                      item.count > 0
                        ? "bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {item.count} PENDING
                  </span>
                </Link>
              ))}
            </div>
          </div>

          {/* Recent employees */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">Directory</p>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Recent employees</h2>
              </div>
              <Link href="/hrms/employees" className="text-xs font-semibold text-(--frappe-primary) hover:text-(--frappe-primary-hover) flex items-center group">
                View full directory
                <ArrowUpRight size={13} className="ml-1 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true" />
              </Link>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 shadow-xs overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-800 text-left">
                <thead className="bg-slate-50/80 dark:bg-slate-800/40 text-[11px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Employee</th>
                    <th className="py-3 px-3">Emp #</th>
                    <th className="py-3 px-3">Department</th>
                    <th className="py-3 px-3">Branch</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {recentEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 px-4 text-center text-slate-400 dark:text-slate-500">
                        No active employees found in directory.
                      </td>
                    </tr>
                  ) : (
                    recentEmployees.map((emp, index) => (
                      <tr key={emp.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-4">
                          <Link href={`/hrms/employees/${emp.id}`} className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-full font-bold flex items-center justify-center text-xs shrink-0 ${AVATAR_TONES[index % AVATAR_TONES.length]}`}>
                              {initials(emp.name)}
                            </div>
                            <div className="truncate">
                              <div className="font-semibold text-slate-900 dark:text-slate-100">{emp.name}</div>
                              <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate">{emp.email}</div>
                            </div>
                          </Link>
                        </td>
                        <td className="py-3 px-3 font-mono text-slate-600 dark:text-slate-400 text-[11px]">
                          {emp.employeeNumber ? `#${emp.employeeNumber}` : "—"}
                        </td>
                        <td className="py-3 px-3 text-slate-700 dark:text-slate-300 font-medium">{emp.department?.name ?? "—"}</td>
                        <td className="py-3 px-3 text-slate-500 dark:text-slate-400">{emp.branch?.name ?? "—"}</td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            Active
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right column */}
        <div className="lg:col-span-5 space-y-6">
          {/* HR workspaces navigator */}
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">Navigator</p>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">HR Workspaces</h2>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {hrWorkspaces.map((ws) => {
                const Icon = ws.icon;
                return (
                  <Link
                    key={ws.href}
                    href={ws.href}
                    className="p-3.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl hover:border-(--frappe-primary-soft-border) hover:shadow-md transition-all group flex flex-col justify-between"
                  >
                    <div className="flex items-start justify-between">
                      <div className={`p-1.5 rounded-lg transition-colors ${workspaceTone[ws.tone]}`}>
                        <Icon size={16} aria-hidden="true" />
                      </div>
                      <span className="text-slate-400 dark:text-slate-500 group-hover:text-(--frappe-primary) font-semibold text-xs">↗</span>
                    </div>
                    <div className="mt-3">
                      <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 group-hover:text-(--frappe-primary) transition-colors">
                        {ws.label}
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{ws.detail}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Payroll analytics */}
          <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
              <div>
                <p className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">Payroll Analytics</p>
                <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {latestPayrollBatch ? `PAYROLL · ${formatMonth(latestPayrollBatch.month)}` : "No payroll batch yet"}
                </h3>
              </div>
              {latestPayrollBatch ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  {latestPayrollBatch.status.toLowerCase()}
                </span>
              ) : null}
            </div>
            {payrollHistory.length > 0 ? (
              <div className="pt-1">
                <div className="flex items-end justify-between h-14 px-2 pt-2 gap-2">
                  {[...payrollHistory].reverse().map((batch, index, arr) => {
                    const maxAmount = Math.max(...arr.map((b) => Number(b.totalAmount)), 1);
                    const heightPercent = Math.max(8, (Number(batch.totalAmount) / maxAmount) * 100);
                    const isLatest = index === arr.length - 1;
                    return (
                      <div key={`${batch.month.toISOString()}-${batch.type}`} className="flex flex-col items-center gap-1 flex-1">
                        <div
                          className={`w-full rounded-t relative group ${isLatest ? "bg-(--frappe-primary)" : "bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600"}`}
                          style={{ height: `${heightPercent}%` }}
                        >
                          <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-(--frappe-primary-strong) opacity-0 group-hover:opacity-100 whitespace-nowrap">
                            {formatCurrency(Number(batch.totalAmount))}
                          </span>
                        </div>
                        <span className={`text-[10px] font-medium ${isLatest ? "text-(--frappe-primary-strong) font-bold" : "text-slate-400 dark:text-slate-500"}`}>
                          {formatMonth(batch.month).split(" ")[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              {payrollRunsInMotion > 0
                ? `${payrollRunsInMotion} run(s) in progress. Handed off to Accounting upon finalization.`
                : "Handed off to Accounting upon finalization."}
            </p>
            <Link href="/hrms/payroll" className="text-xs font-semibold text-(--frappe-primary) hover:text-(--frappe-primary-hover) flex items-center group pt-0.5">
              View payroll operations
              <ArrowUpRight size={12} className="ml-1 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true" />
            </Link>
          </div>

          {/* Recruitment pipeline or invitations */}
          {recruitEnabled && recruitStageGroups ? (
            <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">Talent Pipeline</p>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Recruitment & Lifecycle</h3>
                </div>
                <Link
                  href="/hrms/recruit"
                  className="text-xs font-semibold text-(--frappe-primary) hover:text-(--frappe-primary-hover) bg-(--frappe-primary-soft) px-2.5 py-1 rounded-md border border-(--frappe-primary-soft-border) transition-colors flex items-center gap-1"
                >
                  <Briefcase size={12} aria-hidden="true" />
                  {recruitJobsOpen} open roles
                </Link>
              </div>
              <div className="space-y-2 pt-1">
                <div className="grid grid-cols-4 gap-1.5 text-center">
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{recruitStageGroups.screening}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Screening</div>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{recruitStageGroups.interview}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Interview</div>
                  </div>
                  <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900">
                    <div className="text-xs font-bold text-amber-800 dark:text-amber-300">{recruitStageGroups.offer}</div>
                    <div className="text-[10px] text-amber-700 dark:text-amber-400 truncate">Offer</div>
                  </div>
                  <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900">
                    <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">{recruitStageGroups.onboarding}</div>
                    <div className="text-[10px] text-emerald-700 dark:text-emerald-400 truncate">Hired</div>
                  </div>
                </div>
                {recruitPipelineTotal > 0 ? (
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full flex overflow-hidden">
                    <div className="bg-(--frappe-primary)" style={{ width: `${(recruitStageGroups.screening / recruitPipelineTotal) * 100}%` }} />
                    <div className="bg-slate-400 dark:bg-slate-600" style={{ width: `${(recruitStageGroups.interview / recruitPipelineTotal) * 100}%` }} />
                    <div className="bg-amber-500" style={{ width: `${(recruitStageGroups.offer / recruitPipelineTotal) * 100}%` }} />
                    <div className="bg-emerald-500" style={{ width: `${(recruitStageGroups.onboarding / recruitPipelineTotal) * 100}%` }} />
                  </div>
                ) : null}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {recruitApplicationsOpen} application{recruitApplicationsOpen === 1 ? "" : "s"} active across open roles.
              </p>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                <div>
                  <p className="text-[11px] font-bold tracking-wider text-slate-400 dark:text-slate-500 uppercase">Onboarding</p>
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">Invitations</h3>
                </div>
                <div className="p-1.5 rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary)">
                  <Mail size={14} aria-hidden="true" />
                </div>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {activeInvitations} active invitation{activeInvitations === 1 ? "" : "s"}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Pending employee onboarding sign-in acceptances.</p>
              <Link href="/hrms/onboarding" className="text-xs font-semibold text-(--frappe-primary) hover:text-(--frappe-primary-hover) flex items-center group pt-0.5">
                Manage onboarding
                <ArrowUpRight size={12} className="ml-1 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
