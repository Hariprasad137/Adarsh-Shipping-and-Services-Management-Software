"use client";

import { Building2, LayoutDashboard, Sparkles, Users2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  WorkspaceErrorState,
  WorkspaceLoadingState,
} from "@/components/feedback/workspace-states";
import type {
  DashboardCommandCenterSnapshot,
  DashboardModuleSnapshot,
} from "@/modules/dashboard/types";
import type { DashboardWidgetsData, UserProfile } from "@/modules/hrms/types";
import { AttendanceCommand } from "./_components/attendance-command";
import { DashboardOrganization } from "./_components/dashboard-organization";
import { DashboardOverview } from "./_components/dashboard-overview";
import { DashboardTeam } from "./_components/dashboard-team";
import type {
  DashboardTab,
  PunchAction,
  ReporteeSummary,
} from "./_components/dashboard-types";

interface HrmsPortalClientProps {
  sessionUser: { id: string; name: string; email: string };
  initialProfile: UserProfile;
  initialWidgetsData: DashboardWidgetsData;
  initialModuleSnapshot: DashboardModuleSnapshot;
  initialCommandCenterSnapshot: DashboardCommandCenterSnapshot;
}

type ProfilePayload = {
  user: Pick<
    UserProfile,
    "id" | "employeeNo" | "name" | "email" | "designation" | "department" | "branch" | "manager" | "photo"
  >;
  widgets: UserProfile["widgets"];
  attendanceStatus: UserProfile["attendanceStatus"];
  totalInTime: UserProfile["totalInTime"];
  pendingCounts?: UserProfile["pendingCounts"];
  shiftSchedule?: UserProfile["shiftSchedule"];
  reporteeCount?: UserProfile["reporteeCount"];
};

type OrganizationPayload = {
  departments: unknown[];
  branches: unknown[];
  employees: unknown[];
};

type ApiEnvelope<T> = {
  ok?: boolean;
  data?: T;
  error?: {
    message?: string;
  } | string;
};

const tabs: {
  id: DashboardTab;
  label: string;
  detail: string;
  icon: typeof Sparkles;
}[] = [
  {
    id: "myspace",
    label: "My space",
    detail: "Your day, tasks, and next signals",
    icon: Sparkles,
  },
  {
    id: "team",
    label: "Team",
    detail: "Reportees and live attendance",
    icon: Users2,
  },
  {
    id: "organization",
    label: "Organization",
    detail: "People, policies, and company news",
    icon: Building2,
  },
];

function toUserProfile(raw: ProfilePayload): UserProfile {
  return {
    id: raw.user.id,
    employeeNo: raw.user.employeeNo,
    name: raw.user.name,
    email: raw.user.email,
    designation: raw.user.designation,
    department: raw.user.department,
    branch: raw.user.branch,
    manager: raw.user.manager,
    photo: raw.user.photo,
    attendanceStatus: raw.attendanceStatus,
    totalInTime: raw.totalInTime,
    widgets: raw.widgets,
    pendingCounts: raw.pendingCounts,
    shiftSchedule: raw.shiftSchedule,
    reporteeCount: raw.reporteeCount,
  };
}

async function readApiResponse<T>(response: Response) {
  const payload = (await response.json().catch(() => null)) as
    | ApiEnvelope<T>
    | T
    | null;

  if (!response.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      payload.error
        ? typeof payload.error === "string"
          ? payload.error
          : payload.error.message
        : undefined;
    throw new Error(message || "The dashboard could not be updated.");
  }

  if (payload && typeof payload === "object" && "ok" in payload) {
    if (!payload.ok) {
      const message =
        typeof payload.error === "string"
          ? payload.error
          : payload.error?.message;
      throw new Error(message || "The dashboard could not be updated.");
    }

    if (!("data" in payload)) {
      throw new Error("The dashboard response did not include data.");
    }

    return payload.data as T;
  }

  return payload as T;
}

export function HrmsPortalClient({
  sessionUser,
  initialProfile,
  initialWidgetsData,
  initialModuleSnapshot,
  initialCommandCenterSnapshot,
}: HrmsPortalClientProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("myspace");
  const [profile, setProfile] = useState(initialProfile);
  const [attendanceLoading, setAttendanceLoading] = useState(false);
  const [reportees, setReportees] = useState<ReporteeSummary[] | null>(null);
  const [teamError, setTeamError] = useState<string | null>(null);
  const [widgets, setWidgets] = useState(initialWidgetsData);
  const [moduleSnapshot, setModuleSnapshot] = useState(initialModuleSnapshot);
  const [commandCenterSnapshot] = useState(initialCommandCenterSnapshot);
  const [organization, setOrganization] = useState<OrganizationPayload | null>(null);
  const [organizationError, setOrganizationError] = useState<string | null>(null);
  const organizationRequestRef = useRef(false);
  const teamRequestRef = useRef(false);

  useEffect(() => {
    if (activeTab !== "team" || reportees || teamRequestRef.current) return;
    let active = true;
    teamRequestRef.current = true;
    setTeamError(null);
    void fetch("/api/hrms/team/reportees")
      .then((response) => readApiResponse<ReporteeSummary[]>(response))
      .then((payload) => {
        if (active) setReportees(payload);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setTeamError(
          error instanceof Error
            ? error.message
            : "The team workspace could not be loaded.",
        );
      })
      .finally(() => {
        teamRequestRef.current = false;
      });
    return () => {
      active = false;
    };
  }, [activeTab, reportees]);

  useEffect(() => {
    if (activeTab !== "organization" || organization || organizationRequestRef.current) return;
    let active = true;
    organizationRequestRef.current = true;
    setOrganizationError(null);
    void fetch("/api/dashboard/organization")
      .then((response) => readApiResponse<OrganizationPayload>(response))
      .then((payload) => {
        if (active) setOrganization(payload);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setOrganizationError(
          error instanceof Error
            ? error.message
            : "The organization workspace could not be loaded.",
        );
      })
      .finally(() => {
        organizationRequestRef.current = false;
      });
    return () => {
      active = false;
    };
  }, [activeTab, organization]);

  async function refreshDashboard() {
    const [profileResponse, widgetsResponse] = await Promise.all([
      fetch("/api/hrms/me"),
      fetch("/api/hrms/dashboard"),
    ]);

    const [profilePayload, widgetsPayload] = await Promise.all([
      readApiResponse<ProfilePayload>(profileResponse),
      readApiResponse<DashboardWidgetsData>(widgetsResponse),
    ]);

    const nextProfile = toUserProfile(profilePayload);
    setProfile(nextProfile);
    setWidgets(widgetsPayload);
    setModuleSnapshot((current) => ({
      ...current,
      modules: current.modules.map((module) =>
        module.id === "attendance"
          ? {
              ...module,
              primaryMetric: {
                ...module.primaryMetric,
                value: nextProfile.attendanceStatus === "YET_TO_CHECK_IN" ? 0 : 1,
              },
            }
          : module,
      ),
    }));
  }

  async function handlePunchAction(action: PunchAction) {
    setAttendanceLoading(true);

    try {
      const response = await fetch("/api/hrms/attendance/punch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      await readApiResponse(response);
      await refreshDashboard();
    } catch (error) {
      throw error;
    } finally {
      setAttendanceLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 rounded-xl bg-(--frappe-primary-soft) border border-(--frappe-primary-soft-border) flex items-center justify-center text-(--frappe-primary) shrink-0">
          <LayoutDashboard aria-hidden size={22} />
        </div>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary-strong) bg-(--frappe-primary-soft) px-2 py-0.5 rounded-md border border-(--frappe-primary-soft-border)">
            Command centre
          </span>
          <h1 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Your workspace, attendance, and organization-wide signals in one place.
          </p>
        </div>
      </div>

      <AttendanceCommand
        profile={profile}
        moduleSnapshot={moduleSnapshot}
        loading={attendanceLoading}
        onPunchAction={handlePunchAction}
      />

      <nav
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-2 shadow-xs"
        aria-label="Dashboard workspaces"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const teamCount =
              tab.id === "team" ? reportees?.length ?? profile.reporteeCount : undefined;
            return (
              // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                aria-current={isActive ? "page" : undefined}
                className={`flex items-center space-x-3.5 p-3.5 rounded-xl text-left transition-all border ${
                  isActive
                    ? ""
                    : "border-transparent hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-slate-200 dark:hover:border-slate-700"
                }`}
                style={
                  isActive
                    ? { backgroundColor: "var(--frappe-primary-soft)", borderColor: "var(--frappe-primary-soft-border)" }
                    : undefined
                }
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                    isActive ? "text-white shadow-sm" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                  }`}
                  style={isActive ? { backgroundColor: "var(--frappe-primary)" } : undefined}
                >
                  <Icon size={18} />
                </div>
                <div>
                  <div
                    className={`text-sm font-bold flex items-center space-x-1.5 ${
                      isActive ? "" : "text-slate-800 dark:text-slate-200"
                    }`}
                    style={isActive ? { color: "var(--frappe-primary-strong)" } : undefined}
                  >
                    <span>{tab.label}</span>
                    {isActive ? <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--frappe-primary)" }} /> : null}
                    {teamCount ? (
                      <span className="text-sm font-medium bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-400 px-1.5 py-0.5 rounded-full">
                        {teamCount} active
                      </span>
                    ) : null}
                  </div>
                  <div className="text-sm text-slate-500 dark:text-slate-400 font-normal">{tab.detail}</div>
                </div>
              </button>
            );
          })}
        </div>
      </nav>

      <div>
        {activeTab === "myspace" ? (
          <DashboardOverview
            profile={profile}
            sessionUser={sessionUser}
            data={widgets}
            moduleSnapshot={moduleSnapshot}
            commandCenterSnapshot={commandCenterSnapshot}
          />
        ) : null}
        {activeTab === "team" && reportees ? <DashboardTeam reportees={reportees} /> : null}
        {activeTab === "team" && !reportees && !teamError ? (
          <WorkspaceLoadingState
            title="Loading team"
            description="Preparing reportees and live attendance."
          />
        ) : null}
        {activeTab === "team" && teamError ? (
          <WorkspaceErrorState
            title="Team workspace unavailable"
            description={teamError}
          />
        ) : null}
        {activeTab === "organization" && organization ? (
          <DashboardOrganization
            data={widgets}
            employees={organization.employees}
            departments={organization.departments}
            branches={organization.branches}
          />
        ) : null}
        {activeTab === "organization" && !organization && !organizationError ? (
          <WorkspaceLoadingState
            title="Loading organization"
            description="Preparing the employee directory and organization structure."
          />
        ) : null}
        {activeTab === "organization" && organizationError ? (
          <WorkspaceErrorState
            title="Organization workspace unavailable"
            description={organizationError}
          />
        ) : null}
      </div>
    </div>
  );
}
