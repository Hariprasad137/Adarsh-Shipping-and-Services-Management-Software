"use client";

import React, {
  startTransition,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import {
  CheckCircle2,
  KeyRound,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  UserX2,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import { cn } from "@/lib/utils";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  OperationalDataTable,
  OperationalDataTableFooter,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalFilterGroup,
  OperationalFilterOption,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
  OperationalVisibleRecords,
} from "@/components/data-display/operational-data-table";

interface UsersTableProps {
  onFetchUsers: () => Promise<UserRecord[]>;
  onBulkAccountStatus: (
    userIds: string[],
    status: "LOGIN_ENABLED" | "LOGIN_DISABLED",
  ) => Promise<{ ok?: boolean; data?: { updated?: number }; error?: { message?: string } }>;
}

type UserRecord = {
  id: string;
  name: string;
  email: string;
  employeeNumber?: number | null;
  designation?: string | null;
  active: boolean;
  activatedAt?: string | Date | null;
  branch?: { id: string; name: string } | null;
  department?: { id: string; name: string } | null;
  division?: { id: string; name: string } | null;
  manager?: { id: string; name: string } | null;
  roles: { role: { name: string } }[];
  employmentRecord?: {
    joinDate?: string | Date | null;
    exitDate?: string | Date | null;
    ctc?: number | null;
    payrollMeta?: {
      employeeNumber?: string | null;
      rawSheets?: {
        employee?: {
          ["Employee Status"]?: string | null;
        } | null;
      } | null;
    } | null;
  } | null;
  employeeInvitations: {
    consumedAt: string | Date | null;
    revokedAt: string | Date | null;
    expiresAt: string | Date;
    deliveryStatus: string;
  }[];
};

type AccessSegment =
  | "all"
  | "enabled"
  | "invited"
  | "disabled"
  | "exceptions"
  | "privileged";

type EmploymentFilter = "all" | "active" | "exited";

type AccessStateKey =
  | "enabled"
  | "disabled"
  | "invited"
  | "invite-failed"
  | "invite-expired";

type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";

const BADGE_CLASS: Record<BadgeTone, string> = {
  success: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400",
  danger: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400",
  warning: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  accent: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  neutral: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300",
};

function Badge({ tone, className, children }: { tone: BadgeTone; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold", BADGE_CLASS[tone], className)}>
      {children}
    </span>
  );
}

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

function MetricTile({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: React.ReactNode; detail: string }) {
  return (
    <div className={`${cardClass} p-4`}>
      <div className="flex items-center gap-2 mb-1 text-(--frappe-primary-strong)">
        {icon}
        <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      </div>
      <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
    </div>
  );
}

const ACCESS_SEGMENTS: Array<{
  key: AccessSegment;
  label: string;
  description: string;
}> = [
  {
    key: "all",
    label: "All employees",
    description: "Full employee credential directory",
  },
  {
    key: "enabled",
    label: "Login enabled",
    description: "Employees with active sign-in capability",
  },
  {
    key: "invited",
    label: "Pending activation",
    description: "Invited employees waiting to activate access",
  },
  {
    key: "disabled",
    label: "Disabled",
    description: "Employees without login capability",
  },
  {
    key: "exceptions",
    label: "Needs attention",
    description: "Invite, access, or profile mismatches to review",
  },
  {
    key: "privileged",
    label: "Privileged access",
    description: "Admin, management, HR, and supervisory accounts",
  },
];

const PRIVILEGED_ROLES = new Set([
  "Admin",
  "Director",
  "Management",
  "Manager",
  "TL",
  "HR",
]);

function normalizeText(value: string | null | undefined) {
  return value?.trim().toLowerCase() ?? "";
}

function employeeNumberFor(user: UserRecord) {
  return (
    user.employeeNumber?.toString() ||
    user.employmentRecord?.payrollMeta?.employeeNumber?.trim() ||
    "Unassigned"
  );
}

function employmentStatusFor(user: UserRecord) {
  if (user.employmentRecord?.exitDate) return "Exited";

  return (
    user.employmentRecord?.payrollMeta?.rawSheets?.employee?.[
      "Employee Status"
    ]?.trim() || "Active"
  );
}

function formatDate(value: string | Date | null | undefined) {
  if (!value) return "Not recorded";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not recorded";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function latestInvitation(user: UserRecord) {
  return user.employeeInvitations[0] ?? null;
}

function roleNamesFor(user: UserRecord) {
  return user.roles.map((entry) => entry.role.name);
}

function hasPrivilegedAccess(user: UserRecord) {
  return roleNamesFor(user).some((role) => PRIVILEGED_ROLES.has(role));
}

function accessStateFor(user: UserRecord) {
  if (user.active) {
    return {
      key: "enabled" as AccessStateKey,
      label: "Login enabled",
      detail: "Employee can access Monolith now.",
      badgeVariant: "success" as const,
    };
  }

  const invitation = latestInvitation(user);

  if (!invitation) {
    return {
      key: "disabled" as AccessStateKey,
      label: "Login disabled",
      detail: "No active invitation is attached.",
      badgeVariant: "danger" as const,
    };
  }

  if (invitation.deliveryStatus === "FAILED") {
    return {
      key: "invite-failed" as AccessStateKey,
      label: "Invite delivery failed",
      detail: "Invitation exists but delivery did not complete.",
      badgeVariant: "danger" as const,
    };
  }

  if (
    invitation.revokedAt ||
    (!invitation.consumedAt &&
      new Date(invitation.expiresAt).getTime() <= Date.now())
  ) {
    return {
      key: "invite-expired" as AccessStateKey,
      label: "Invite expired",
      detail: "Activation link is no longer usable.",
      badgeVariant: "warning" as const,
    };
  }

  return {
    key: "invited" as AccessStateKey,
    label: "Pending activation",
    detail: `Invite valid until ${formatDate(invitation.expiresAt)}.`,
    badgeVariant: "accent" as const,
  };
}

function accessExceptionsFor(user: UserRecord) {
  const exceptions: string[] = [];
  const accessState = accessStateFor(user);

  if (accessState.key === "invite-failed") {
    exceptions.push("Invitation delivery failed");
  }
  if (accessState.key === "invite-expired") {
    exceptions.push("Invitation needs re-issue");
  }
  if (user.active && user.employmentRecord?.exitDate) {
    exceptions.push("Exited employee still has active login");
  }
  if (roleNamesFor(user).length === 0) {
    exceptions.push("No role assigned");
  }
  if (!user.department?.name) {
    exceptions.push("Department missing");
  }
  if (hasPrivilegedAccess(user) && !user.manager?.name) {
    exceptions.push("Manager chain missing");
  }

  return exceptions;
}

function matchesSegment(user: UserRecord, segment: AccessSegment) {
  const accessState = accessStateFor(user);
  const exceptions = accessExceptionsFor(user);

  switch (segment) {
    case "enabled":
      return accessState.key === "enabled";
    case "invited":
      return accessState.key === "invited";
    case "disabled":
      return accessState.key === "disabled";
    case "exceptions":
      return exceptions.length > 0;
    case "privileged":
      return hasPrivilegedAccess(user);
    case "all":
    default:
      return true;
  }
}

function statusToneForEmployment(user: UserRecord): BadgeTone {
  return employmentStatusFor(user).toLowerCase() === "active"
    ? "success"
    : "warning";
}

export function UsersTable({
  onFetchUsers,
  onBulkAccountStatus,
}: UsersTableProps) {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState<AccessSegment>("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [employmentFilter, setEmploymentFilter] =
    useState<EmploymentFilter>("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [actionLoading, setActionLoading] = useState(false);
  const [rowActionUserId, setRowActionUserId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    startTransition(() => {
      setLoading(true);
      setError(null);
    });

    try {
      const list = await onFetchUsers();
      startTransition(() => {
        setUsers(list);
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to load employee access data";
      startTransition(() => {
        setError(message);
      });
      toast.error("Failed to load employee access data");
    } finally {
      startTransition(() => {
        setLoading(false);
      });
    }
  }, [onFetchUsers]);

  useEffect(() => {
    let active = true;

    async function initialize() {
      startTransition(() => {
        setLoading(true);
        setError(null);
      });

      try {
        const list = await onFetchUsers();
        if (!active) return;
        startTransition(() => {
          setUsers(list);
          setLoading(false);
        });
      } catch (err) {
        if (!active) return;
        const message =
          err instanceof Error
            ? err.message
            : "Failed to load employee access data";
        startTransition(() => {
          setError(message);
          setLoading(false);
        });
        toast.error("Failed to load employee access data");
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, [onFetchUsers]);

  const departments = useMemo(() => {
    return Array.from(
      new Set(
        users
          .map((user) => user.department?.name?.trim())
          .filter((value): value is string => Boolean(value)),
      ),
    ).sort((left, right) => left.localeCompare(right));
  }, [users]);

  const roles = useMemo(() => {
    return Array.from(
      new Set(
        users.flatMap((user) =>
          roleNamesFor(user).filter((role) => role.trim().length > 0),
        ),
      ),
    ).sort((left, right) => left.localeCompare(right));
  }, [users]);

  const filteredUsers = useMemo(() => {
    const query = normalizeText(search);

    return users.filter((user) => {
      const searchMatches =
        query.length === 0 ||
        [
          user.name,
          user.email,
          user.designation,
          user.department?.name,
          user.branch?.name,
          user.manager?.name,
          employeeNumberFor(user),
          ...roleNamesFor(user),
        ].some((value) => normalizeText(value).includes(query));

      const segmentMatches = matchesSegment(user, segment);
      const departmentMatches =
        departmentFilter === "all" || user.department?.name === departmentFilter;
      const roleMatches =
        roleFilter === "all" || roleNamesFor(user).includes(roleFilter);
      const employmentMatches =
        employmentFilter === "all" ||
        (employmentFilter === "active" && !user.employmentRecord?.exitDate) ||
        (employmentFilter === "exited" && Boolean(user.employmentRecord?.exitDate));

      return (
        searchMatches &&
        segmentMatches &&
        departmentMatches &&
        roleMatches &&
        employmentMatches
      );
    });
  }, [
    departmentFilter,
    employmentFilter,
    roleFilter,
    search,
    segment,
    users,
  ]);

  const selectedVisibleUsers = filteredUsers.filter((user) =>
    selectedIds.includes(user.id),
  );

  const metrics = useMemo(() => {
    const enabled = users.filter((user) => accessStateFor(user).key === "enabled");
    const invited = users.filter((user) => accessStateFor(user).key === "invited");
    const exceptions = users.filter((user) => accessExceptionsFor(user).length > 0);
    const privileged = users.filter((user) => hasPrivilegedAccess(user));

    return {
      total: users.length,
      enabled: enabled.length,
      invited: invited.length,
      exceptions: exceptions.length,
      privileged: privileged.length,
    };
  }, [users]);

  const selectedAllVisible =
    filteredUsers.length > 0 &&
    filteredUsers.every((user) => selectedIds.includes(user.id));

  const activeSegmentMeta =
    ACCESS_SEGMENTS.find((entry) => entry.key === segment) ?? ACCESS_SEGMENTS[0];

  async function handleBulkAction(
    status: "LOGIN_ENABLED" | "LOGIN_DISABLED",
    userIds = selectedIds,
  ) {
    if (userIds.length === 0) {
      toast.error("Select at least one employee before running a bulk action.");
      return;
    }

    setActionLoading(true);

    try {
      const result = await onBulkAccountStatus(userIds, status);
      if (!result.ok) {
        throw new Error(result.error?.message ?? "Unable to update login access");
      }

      toast.success(
        `${result.data?.updated ?? userIds.length} employee account${userIds.length > 1 ? "s were" : " was"} updated.`,
      );
      setSelectedIds([]);
      await loadData();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update login access",
      );
    } finally {
      setActionLoading(false);
    }
  }

  async function handleSingleAction(
    user: UserRecord,
    status: "LOGIN_ENABLED" | "LOGIN_DISABLED",
  ) {
    setRowActionUserId(user.id);

    try {
      const result = await onBulkAccountStatus([user.id], status);
      if (!result.ok) {
        throw new Error(result.error?.message ?? "Unable to update login access");
      }

      toast.success(
        `${user.name} login ${status === "LOGIN_ENABLED" ? "enabled" : "disabled"}.`,
      );
      await loadData();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Unable to update login access",
      );
    } finally {
      setRowActionUserId(null);
    }
  }

  if (loading && users.length === 0) {
    return (
      <div className={`${cardClass} p-10 text-center text-sm text-slate-500 dark:text-slate-400`}>
        Loading employee credentials, invite posture, and access controls.
      </div>
    );
  }

  if (error && users.length === 0) {
    return (
      <div className={`${cardClass} p-10 flex flex-col items-center text-center gap-3`}>
        <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>
        <Button variant="outline" onClick={() => void loadData()}>Try again</Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className={`${cardClass} p-5 flex flex-wrap items-start justify-between gap-3`}>
        <div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Access posture</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
            Monitor who can sign in, which accounts are still pending activation, and where employee-access cleanup is required.
          </p>
        </div>
        {metrics.exceptions > 0 ? (
          <Badge tone="warning">{metrics.exceptions} attention item{metrics.exceptions === 1 ? "" : "s"}</Badge>
        ) : (
          <Badge tone="success">No active exceptions</Badge>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
        <MetricTile
          icon={<UserCog className="size-4" aria-hidden="true" />}
          label="Employee directory"
          value={metrics.total}
          detail="Employees with credential records in this workspace."
        />
        <MetricTile
          icon={<ShieldCheck className="size-4" aria-hidden="true" />}
          label="Login enabled"
          value={metrics.enabled}
          detail="Accounts able to sign in right now."
        />
        <MetricTile
          icon={<KeyRound className="size-4" aria-hidden="true" />}
          label="Pending activation"
          value={metrics.invited}
          detail="Invites sent but not yet accepted."
        />
        <MetricTile
          icon={<ShieldAlert className="size-4" aria-hidden="true" />}
          label="Access exceptions"
          value={metrics.exceptions}
          detail="Invite failures, expired access, or profile mismatches."
        />
        <MetricTile
          icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
          label="Privileged accounts"
          value={metrics.privileged}
          detail="Admin, HR, management, and supervisory users."
        />
      </div>

      {metrics.exceptions > 0 ? (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 px-3 py-2 text-xs leading-relaxed">
          <strong>Cleanup recommended.</strong> Focus the <em>Needs attention</em>{" "}
          segment to review expired invites, failed invite delivery, exited users
          with active access, and privileged accounts missing reporting context.
        </div>
      ) : null}

      <div className={`${cardClass} p-5 flex flex-wrap items-start justify-between gap-3`}>
        <div>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100">Directory and controls</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Use segment filters and row-level controls to manage employee sign-in without breaking the linked HR record.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={() => void loadData()}
          disabled={loading}
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Refresh directory
        </Button>
      </div>

      <div className={cardClass}>
        <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4">
          <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Access governance</p>
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">Employee access register</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            A tighter ERP-style control surface for login enablement, invite posture, organisational placement, and privileged-access review.
          </p>
        </div>

        <div className="border-b border-slate-200/90 dark:border-slate-800 px-6 py-4 flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-1 flex-col gap-3">
            <OperationalFilterGroup>
              {ACCESS_SEGMENTS.map((entry) => (
                <OperationalFilterOption
                  key={entry.key}
                  active={segment === entry.key}
                  onClick={() => setSegment(entry.key)}
                >
                  <span>{entry.label}</span>
                </OperationalFilterOption>
              ))}
            </OperationalFilterGroup>

            <p className="text-sm text-slate-500 dark:text-slate-400">
              <strong className="text-slate-800 dark:text-slate-100">{activeSegmentMeta.label}:</strong>{" "}
              {activeSegmentMeta.description}
            </p>
          </div>

          <OperationalVisibleRecords
            total={users.length}
            visible={filteredUsers.length}
            label="Employees in current view"
          />
        </div>

        <OperationalDataTable>
          <OperationalDataTableHeader
            hideIdentity
            actions={
              selectedIds.length > 0 ? (
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Badge tone="accent">{selectedIds.length} selected</Badge>
                  <Button
                    size="sm"
                    disabled={actionLoading}
                    onClick={() => void handleBulkAction("LOGIN_ENABLED")}
                  >
                    Enable login
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={actionLoading}
                    onClick={() => void handleBulkAction("LOGIN_DISABLED")}
                  >
                    Disable login
                  </Button>
                </div>
              ) : null
            }
          >
            <p>
              Search by employee, email, department, location, role, manager, or
              employee number, then run controlled access changes from the same
              workspace.
            </p>
          </OperationalDataTableHeader>

          <div className="border-b border-slate-200/90 dark:border-slate-800 px-5 py-4">
            <div className="grid flex-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Search directory</label>
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search employee, role, manager, or email"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Department</label>
                <select
                  value={departmentFilter}
                  onChange={(event) => setDepartmentFilter(event.target.value)}
                  className={selectClass}
                >
                  <option value="all">All departments</option>
                  {departments.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Role</label>
                <select
                  value={roleFilter}
                  onChange={(event) => setRoleFilter(event.target.value)}
                  className={selectClass}
                >
                  <option value="all">All roles</option>
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Employment state</label>
                <select
                  value={employmentFilter}
                  onChange={(event) =>
                    setEmploymentFilter(event.target.value as EmploymentFilter)
                  }
                  className={selectClass}
                >
                  <option value="all">All employees</option>
                  <option value="active">Active employment</option>
                  <option value="exited">Exited employees</option>
                </select>
              </div>
            </div>
          </div>

          <OperationalDataTableWrap>
            <OperationalTable className="min-w-[1180px]">
              <thead>
                <tr>
                  <OperationalTableHead className="w-14">
                    <input
                      type="checkbox"
                      aria-label="Select all visible employees"
                      checked={selectedAllVisible}
                      onChange={(event) =>
                        setSelectedIds(
                          event.target.checked
                            ? filteredUsers.map((user) => user.id)
                            : [],
                        )
                      }
                      className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                    />
                  </OperationalTableHead>
                  <OperationalTableHead>Employee</OperationalTableHead>
                  <OperationalTableHead>Access posture</OperationalTableHead>
                  <OperationalTableHead>Organisation context</OperationalTableHead>
                  <OperationalTableHead>Roles and lifecycle</OperationalTableHead>
                  <OperationalTableHead className="text-right">
                    Actions
                  </OperationalTableHead>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.length === 0 ? (
                  <OperationalTableEmpty colSpan={6}>
                    No employees match the current search and governance filters.
                  </OperationalTableEmpty>
                ) : (
                  filteredUsers.map((user) => {
                    const accessState = accessStateFor(user);
                    const exceptions = accessExceptionsFor(user);
                    const roleNames = roleNamesFor(user);
                    const isSelected = selectedIds.includes(user.id);
                    const isRowLoading = rowActionUserId === user.id;

                    return (
                      <tr
                        key={user.id}
                        className={cn(
                          isSelected ? "bg-(--frappe-primary-soft)/40" : null,
                        )}
                      >
                        <OperationalTableCell>
                          <input
                            type="checkbox"
                            aria-label={`Select ${user.name}`}
                            checked={isSelected}
                            onChange={(event) =>
                              setSelectedIds((current) =>
                                event.target.checked
                                  ? [...new Set([...current, user.id])]
                                  : current.filter((id) => id !== user.id),
                              )
                            }
                            className="size-4 rounded border-slate-300 dark:border-slate-600 accent-(--frappe-primary)"
                          />
                        </OperationalTableCell>

                        <OperationalTableCell>
                          <div className="flex min-w-0 flex-col gap-2">
                            <div>
                              <p className="font-medium text-slate-800 dark:text-slate-100">{user.name}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400">{employeeNumberFor(user)} · {user.email}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {user.designation ? (
                                <Badge tone="neutral">{user.designation}</Badge>
                              ) : null}
                              {hasPrivilegedAccess(user) ? (
                                <Badge tone="accent">Privileged access</Badge>
                              ) : null}
                            </div>
                          </div>
                        </OperationalTableCell>

                        <OperationalTableCell>
                          <div className="flex min-w-0 flex-col gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge tone={accessState.badgeVariant}>
                                {accessState.label}
                              </Badge>
                              {user.active && user.activatedAt ? (
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  Activated
                                </span>
                              ) : null}
                            </div>
                            <small className="text-xs text-slate-500 dark:text-slate-400">{accessState.detail}</small>
                            {exceptions.length > 0 ? (
                              <div className="flex flex-wrap gap-2">
                                {exceptions.slice(0, 2).map((item) => (
                                  <Badge key={item} tone="warning">
                                    {item}
                                  </Badge>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </OperationalTableCell>

                        <OperationalTableCell>
                          <div className="flex min-w-0 flex-col gap-1">
                            <strong className="text-sm text-slate-800 dark:text-slate-100">
                              {user.department?.name ?? "Department not assigned"}
                            </strong>
                            <small className="text-xs text-slate-500 dark:text-slate-400">
                              {user.branch?.name ?? "Location not assigned"}
                            </small>
                            <small className="text-xs text-slate-500 dark:text-slate-400">
                              Reports to {user.manager?.name ?? "Manager not assigned"}
                            </small>
                          </div>
                        </OperationalTableCell>

                        <OperationalTableCell>
                          <div className="flex min-w-0 flex-col gap-2">
                            <div className="flex flex-wrap gap-2">
                              {roleNames.length > 0 ? (
                                roleNames.map((role) => (
                                  <Badge
                                    key={`${user.id}-${role}`}
                                    tone={
                                      PRIVILEGED_ROLES.has(role)
                                        ? "accent"
                                        : "neutral"
                                    }
                                  >
                                    {role}
                                  </Badge>
                                ))
                              ) : (
                                <Badge tone="warning">
                                  No role assigned
                                </Badge>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                              <span>Joined {formatDate(user.employmentRecord?.joinDate)}</span>
                              <span className="inline-flex items-center gap-1">
                                Employment:{" "}
                                <Badge tone={statusToneForEmployment(user)}>
                                  {employmentStatusFor(user)}
                                </Badge>
                              </span>
                            </div>
                          </div>
                        </OperationalTableCell>

                        <OperationalTableCell className="text-right">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {user.active ? (
                              <Button
                                size="sm"
                                variant="destructive"
                                disabled={actionLoading || isRowLoading}
                                onClick={() =>
                                  void handleSingleAction(user, "LOGIN_DISABLED")
                                }
                              >
                                <UserX2 className="size-4" aria-hidden="true" />
                                Disable
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                disabled={actionLoading || isRowLoading}
                                onClick={() =>
                                  void handleSingleAction(user, "LOGIN_ENABLED")
                                }
                              >
                                <ShieldCheck
                                  className="size-4"
                                  aria-hidden="true"
                                />
                                Enable
                              </Button>
                            )}

                            <ButtonLink
                              href={`/hrms/employees/${user.id}`}
                              variant="outline"
                              size="sm"
                            >
                              Open profile
                            </ButtonLink>

                            {exceptions.length > 0 ? (
                              <Link
                                className="text-xs font-medium text-(--frappe-primary) underline-offset-4 hover:underline"
                                href={`/hrms/employees/${user.id}`}
                              >
                                Resolve issue
                              </Link>
                            ) : null}
                          </div>
                        </OperationalTableCell>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </OperationalTable>
          </OperationalDataTableWrap>

          <OperationalDataTableFooter
            summary={`${filteredUsers.length} of ${users.length} employees in the current governance view`}
          >
            {selectedVisibleUsers.length > 0 ? (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {selectedVisibleUsers.length} selected in the visible result set
              </span>
            ) : null}
          </OperationalDataTableFooter>
        </OperationalDataTable>
      </div>
    </div>
  );
}
