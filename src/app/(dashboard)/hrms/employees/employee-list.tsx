"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { toDisplayTitleCase } from "@/lib/text-case";
import { EmployeeAccountActions } from "./employee-account-actions";
import { ROLE_GROUPS, primaryRoleFor } from "./employee-role-groups";

type User = {
  id: string;
  name: string;
  email: string;
  employeeNumber: number | null;
  photo: string | null;
  designation: string | null;
  active: boolean;
  branch: {
    name: string;
  } | null;
  department: {
    name: string;
  } | null;
  roles: {
    role: {
      name: string;
    };
  }[];
  employeeInvitations: {
    consumedAt: string | Date | null;
    revokedAt: string | Date | null;
    expiresAt: string | Date;
    deliveryStatus: string;
  }[];
  employmentRecord: {
    joinDate?: string | Date | null;
    exitDate?: string | Date | null;
    ctc?: number | null;
    payrollMeta?: {
      employeeNumber?: string;
      rawSheets?: {
        employee?: {
          ["Employee Status"]?: string | null;
        } | null;
      };
    } | null;
  } | null;
};

const ROLE_BADGE_TONE: Record<string, string> = {
  Director:
    "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
  Admin: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  Management: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
  Manager: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  TL: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  HR: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  Employee: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
};

function employeeNumberFor(user: User) {
  return (
    user.employeeNumber?.toString() ||
    user.employmentRecord?.payrollMeta?.employeeNumber?.trim() ||
    "-"
  );
}

function formatDate(value: string | Date | null | undefined) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-IN");
}

function sortByEmployeeNumber(users: User[]) {
  return [...users].sort((left, right) => {
    const leftEmp = employeeNumberFor(left);
    const rightEmp = employeeNumberFor(right);
    const leftNum = Number(leftEmp);
    const rightNum = Number(rightEmp);
    if (Number.isFinite(leftNum) && Number.isFinite(rightNum) && leftNum !== rightNum) {
      return leftNum - rightNum;
    }
    if (leftEmp !== rightEmp) return leftEmp.localeCompare(rightEmp);
    return left.name.localeCompare(right.name);
  });
}

function roleBadgeClass(roleName: string) {
  return ROLE_BADGE_TONE[roleName] ?? ROLE_BADGE_TONE.Employee;
}

function initialsFor(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?"
  );
}

function employeeStatusFor(user: User) {
  if (user.employmentRecord?.exitDate) return "Exited";
  return (
    user.employmentRecord?.payrollMeta?.rawSheets?.employee?.["Employee Status"]?.trim() ||
    "Active"
  );
}

function accountStatusFor(user: User) {
  if (user.active) {
    return {
      label: "Login Enabled",
      className: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
    };
  }
  const invitation = user.employeeInvitations[0];
  if (!invitation) {
    return {
      label: "Login Disabled",
      className: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    };
  }
  if (invitation.deliveryStatus === "FAILED") {
    return {
      label: "Invite Delivery Failed",
      className: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    };
  }
  if (
    invitation.revokedAt ||
    (!invitation.consumedAt && new Date(invitation.expiresAt).getTime() <= Date.now())
  ) {
    return {
      label: "Invite Expired",
      className: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    };
  }
  return {
    label: "Invited",
    className: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
  };
}

function GroupTable({
  currentUserId,
  users,
}: {
  currentUserId: string;
  users: User[];
}) {
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const totalPages = Math.max(1, Math.ceil(users.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const paginated = users.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50/50 dark:bg-slate-800/40 text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider border-b border-slate-200/80 dark:border-slate-800">
            <tr>
              <th className="py-3 px-5">Basic Information</th>
              <th className="py-3 px-4">Date of Joining</th>
              <th className="py-3 px-4">Roles</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4">Location</th>
              <th className="py-3 px-4">Employee Status</th>
              <th className="py-3 px-4">Account Status</th>
              <th className="py-3 px-4">Gross/yr</th>
              <th className="py-3 px-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {paginated.map((user) => {
              const accountStatus = accountStatusFor(user);
              const status = employeeStatusFor(user);
              return (
                <tr key={user.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-5">
                    <Link
                      href={`/hrms/employees/${user.id}`}
                      className="flex min-w-0 items-center gap-3 no-underline hover:no-underline"
                    >
                      <div className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">
                        {user.photo ? (
                          <Image alt="" className="object-cover" fill sizes="36px" src={user.photo} unoptimized />
                        ) : (
                          initialsFor(user.name)
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                          <span className="text-slate-400 dark:text-slate-500 font-mono text-[11px]">
                            {employeeNumberFor(user)} ·
                          </span>
                          <span className="truncate">{toDisplayTitleCase(user.name)}</span>
                        </p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-400 dark:text-slate-500">
                          {user.email}
                        </p>
                      </div>
                    </Link>
                  </td>

                  <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                    {formatDate(user.employmentRecord?.joinDate)}
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1.5">
                      {user.roles.length === 0 ? (
                        <span className="text-slate-400 dark:text-slate-500">-</span>
                      ) : (
                        user.roles.map((entry) => (
                          <span
                            key={`${user.id}-${entry.role.name}`}
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase border ${roleBadgeClass(entry.role.name)}`}
                          >
                            {entry.role.name}
                          </span>
                        ))
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                    {toDisplayTitleCase(user.department?.name ?? user.designation)}
                  </td>

                  <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                    {toDisplayTitleCase(user.branch?.name)}
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        status.toLowerCase() === "active"
                          ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                          : "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                      }`}
                    >
                      {status.toLowerCase() === "active" ? (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      ) : null}
                      {status}
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${accountStatus.className}`}
                    >
                      {accountStatus.label}
                    </span>
                  </td>

                  <td className="py-3 px-4 font-mono font-medium text-slate-700 dark:text-slate-300">
                    {user.employmentRecord?.ctc == null
                      ? "-"
                      : `₹${Number(user.employmentRecord.ctc).toLocaleString("en-IN")}`}
                  </td>

                  <td className="py-3 px-5 text-right">
                    <EmployeeAccountActions
                      active={user.active}
                      employeeId={user.id}
                      employeeName={user.name}
                      invitationPending={!user.active && user.employeeInvitations.length > 0}
                      isCurrentUser={user.id === currentUserId}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {users.length > rowsPerPage ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span>
              Showing{" "}
              <strong className="text-slate-900 dark:text-slate-100 font-semibold">
                {(currentPage - 1) * rowsPerPage + 1}–{Math.min(currentPage * rowsPerPage, users.length)}
              </strong>{" "}
              of{" "}
              <strong className="text-slate-900 dark:text-slate-100 font-semibold">{users.length}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <span>Rows:</span>
              <select
                value={rowsPerPage}
                onChange={(event) => {
                  setRowsPerPage(Number(event.target.value));
                  setPage(1);
                }}
                className="text-[11px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 text-slate-700 dark:text-slate-300 font-medium"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800 transition inline-flex items-center gap-1"
            >
              <ChevronLeft size={12} aria-hidden="true" />
              Prev
            </button>
            <span className="px-2 font-medium text-slate-700 dark:text-slate-300">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-slate-50 dark:hover:bg-slate-800 transition inline-flex items-center gap-1"
            >
              Next
              <ChevronRight size={12} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

function Group({
  label,
  users,
  currentUserId,
}: {
  label: string;
  users: User[];
  currentUserId: string;
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
      <div className="px-5 py-3.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setCollapsed((current) => !current)}
            aria-label={collapsed ? "Expand" : "Collapse"}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition"
          >
            <ChevronDown size={16} className={`transition-transform ${collapsed ? "-rotate-90" : ""}`} />
          </button>
          <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 tracking-wider uppercase">
            {label}
          </h3>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border border-(--frappe-primary-soft-border)">
            {users.length} visible
          </span>
        </div>
      </div>
      {collapsed ? null : <GroupTable currentUserId={currentUserId} users={users} />}
    </div>
  );
}

export function EmployeeList({
  currentUserId,
  users,
}: {
  currentUserId: string;
  users: User[];
}) {
  const groupedUsers = ROLE_GROUPS.map((section) => ({
    ...section,
    users: sortByEmployeeNumber(users.filter((user) => primaryRoleFor(user) === section.key)),
  })).filter((section) => section.users.length > 0);

  const uncategorizedUsers = sortByEmployeeNumber(
    users.filter((user) => !ROLE_GROUPS.some((section) => primaryRoleFor(user) === section.key)),
  );

  if (users.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs py-10 text-center text-sm text-slate-500 dark:text-slate-400">
        No employees found.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {groupedUsers.map((section) => (
        <Group key={section.key} label={section.label} users={section.users} currentUserId={currentUserId} />
      ))}

      {uncategorizedUsers.length > 0 ? (
        <Group label="Other Roles" users={uncategorizedUsers} currentUserId={currentUserId} />
      ) : null}
    </div>
  );
}
