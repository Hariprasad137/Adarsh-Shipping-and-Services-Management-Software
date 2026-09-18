"use client";

import {
  ArrowUpRight,
  BookOpen,
  Building2,
  CalendarDays,
  Cake,
  FileText,
  Megaphone,
  Network,
  Plus,
  Search,
  Send,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "@/modules/notifications/client";
import { Button, ButtonLink } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  EmployeeTreeExplorer,
  OrganisationTreeExplorer,
} from "@/modules/hrms/components/organisation-tree-explorers";
import type { DashboardWidgetsData } from "@/modules/hrms/types";

interface DashboardOrganizationProps {
  data: DashboardWidgetsData;
  employees: unknown[];
  departments: unknown[];
  branches: unknown[];
}

type OrganizationView =
  | "overview"
  | "organisation-tree"
  | "employee-tree"
  | "directory"
  | "announcements"
  | "policies"
  | "birthday"
  | "new-hires";

interface NormalizedEmployee {
  id: string;
  name: string;
  email: string;
  designation: string;
  department: string;
  branch: string;
  employeeNumber: string;
  dateOfJoining: Date | null;
  dateOfBirth: Date | null;
}

interface PolicyWorkspace {
  title: string;
  note: string;
  detail: string;
  href: string;
}

const organizationTabs: {
  id: OrganizationView;
  label: string;
  icon: typeof Users;
}[] = [
  { id: "overview", label: "Overview", icon: Building2 },
  { id: "organisation-tree", label: "Organisation tree", icon: Building2 },
  { id: "employee-tree", label: "Employee tree", icon: Network },
  { id: "directory", label: "Directory", icon: Users },
  { id: "announcements", label: "Announcements", icon: Megaphone },
  { id: "policies", label: "Policies", icon: BookOpen },
  { id: "birthday", label: "Birthdays", icon: CalendarDays },
  { id: "new-hires", label: "New hires", icon: UserPlus },
];

const policyWorkspaces: PolicyWorkspace[] = [
  {
    title: "Leave policy administration",
    note: "Attendance module",
    detail:
      "Configure live leave types, versioned policy rules, eligibility, and publication states from the dedicated attendance policy workspace.",
    href: "/attendance/leaves/policies",
  },
  {
    title: "Location tracking controls",
    note: "HRMS module",
    detail:
      "Review geofence and tracking-policy settings from the live location tracking workspace instead of relying on dashboard placeholders.",
    href: "/hrms/location-tracking",
  },
  {
    title: "Fuel reimbursement governance",
    note: "HRMS module",
    detail:
      "Open the reimbursement control centre to review the current rate history, payout queue, and reimbursement-policy updates.",
    href: "/hrms/reimbursement",
  },
];

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function textValue(
  record: Record<string, unknown>,
  keys: string[],
  fallback = "",
) {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value;
    if (typeof value === "number") return String(value);
    if (value && typeof value === "object") {
      const nested = value as Record<string, unknown>;
      if (typeof nested.name === "string" && nested.name.trim()) return nested.name;
    }
  }

  return fallback;
}

function dateValue(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = record[key];
    if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
    if (typeof value === "string" || typeof value === "number") {
      const parsed = new Date(value);
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
  }

  return null;
}

function normalizeEmployees(values: unknown[]): NormalizedEmployee[] {
  return values.map((value, index) => {
    const record = asRecord(value);
    return {
      id: textValue(record, ["id", "employeeNumber", "employeeNo"], `employee-${index}`),
      name: textValue(record, ["name", "fullName"], "Name not recorded"),
      email: textValue(record, ["email", "workEmail"], "No email recorded"),
      designation: textValue(record, ["designation", "role", "jobTitle"]),
      department: textValue(record, ["department", "departmentName"]),
      branch: textValue(record, ["branch", "branchName", "location"]),
      employeeNumber: textValue(record, ["employeeNumber", "employeeNo"], "—"),
      dateOfJoining: dateValue(record, ["dateOfJoining", "doj", "joinedAt", "createdAt"]),
      dateOfBirth: dateValue(record, ["dateOfBirth", "dob", "birthday"]),
    };
  });
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function withinNextDays(date: Date, today: Date, days: number) {
  const target = new Date(today.getFullYear(), date.getMonth(), date.getDate());
  if (target < new Date(today.getFullYear(), today.getMonth(), today.getDate())) {
    target.setFullYear(today.getFullYear() + 1);
  }
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);
  return diffDays >= 0 && diffDays <= days;
}

function CardShell({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs ${className}`}>
      {children}
    </div>
  );
}

function KpiCard({
  stripe,
  iconBg,
  icon: Icon,
  label,
  value,
  caption,
  tag,
  tagClass,
}: {
  stripe: string;
  iconBg: string;
  icon: typeof Users;
  label: string;
  value: string;
  caption: string;
  tag: string;
  tagClass: string;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-xs relative overflow-hidden hover:shadow-sm transition">
      <div className={`absolute top-0 left-0 right-0 h-1 ${stripe}`} />
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</span>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconBg}`}>
          <Icon size={16} />
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">{value}</div>
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">{caption}</div>
        </div>
        <span className={`px-2.5 py-1 text-[11px] font-bold rounded-md border whitespace-nowrap ${tagClass}`}>{tag}</span>
      </div>
    </div>
  );
}

export function DashboardOrganization({
  data,
  employees,
  departments,
  branches,
}: DashboardOrganizationProps) {
  const [activeView, setActiveView] = useState<OrganizationView>("overview");
  const [query, setQuery] = useState("");
  const [directoryDept, setDirectoryDept] = useState<string | null>(null);
  const [announcementsList, setAnnouncementsList] = useState(data.announcements);
  const [showPostForm, setShowPostForm] = useState(false);
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const normalizedEmployees = normalizeEmployees(employees);
  const organizationTreeData = {
    name: "Adarsh Shipping & Services",
    branches,
    departments,
  };
  const today = new Date();

  async function handleCreateAnnouncement(isDraft: boolean) {
    if (!postTitle.trim()) {
      toast.error("Please enter an announcement title");
      return;
    }
    if (!postContent.trim()) {
      toast.error("Please enter the announcement text body");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/hrms/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: postTitle,
          content: postContent,
          isDraft,
        }),
      });

      const json = await res.json();
      if (!json.ok) {
        throw new Error(json.error?.message || "Failed to save announcement");
      }

      toast.success(isDraft ? "Announcement saved as draft" : "Announcement published successfully");
      setAnnouncementsList((prev) => [json.data, ...prev]);
      setPostTitle("");
      setPostContent("");
      setShowPostForm(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Error saving announcement";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  const normalizedQuery = query.trim().toLowerCase();
  const filteredEmployees = normalizedEmployees.filter((employee) => {
    const matchesDept = !directoryDept || employee.department === directoryDept;
    const matchesQuery = normalizedQuery.length === 0
      || [employee.name, employee.email, employee.designation, employee.department, employee.branch]
        .some((value) => value.toLowerCase().includes(normalizedQuery));
    return matchesDept && matchesQuery;
  });

  const departmentCounts = new Map<string, number>();
  for (const employee of normalizedEmployees) {
    if (!employee.department) continue;
    departmentCounts.set(employee.department, (departmentCounts.get(employee.department) ?? 0) + 1);
  }
  const topDepartments = [...departmentCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const birthdays = normalizedEmployees.filter(
    (employee) => employee.dateOfBirth
      && employee.dateOfBirth.getMonth() === today.getMonth()
      && employee.dateOfBirth.getDate() === today.getDate(),
  );
  const birthdaysThisWeek = normalizedEmployees.filter(
    (employee) => employee.dateOfBirth && withinNextDays(employee.dateOfBirth, today, 7),
  );
  const anniversariesThisWeek = normalizedEmployees.filter(
    (employee) => employee.dateOfJoining && withinNextDays(employee.dateOfJoining, today, 7),
  );
  const newHires = normalizedEmployees.filter(
    (employee) =>
      employee.dateOfJoining &&
      today.getTime() - employee.dateOfJoining.getTime() <=
        1000 * 60 * 60 * 24 * 30,
  );

  return (
    <section className="space-y-6">
      <nav aria-label="Organization views" className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-200 dark:border-slate-800">
        {organizationTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeView === tab.id;
          return (
            // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveView(tab.id)}
              aria-pressed={isActive}
              className={`flex items-center gap-2 px-4 py-2 font-bold text-xs rounded-xl transition shrink-0 ${
                isActive
                  ? "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-(--frappe-primary)"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white dark:hover:bg-slate-900"
              }`}
            >
              <Icon size={16} className={isActive ? "text-(--frappe-primary)" : "text-slate-400"} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {activeView === "overview" ? (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-8 rounded-full bg-amber-500" />
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Company services &amp; people</h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl md:text-right">
              Company signals, policy references, organizational hierarchy, and colleague records.
            </p>
          </div>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <KpiCard
              stripe="bg-blue-500"
              iconBg="bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400"
              icon={Users}
              label="Active Employees"
              value={String(normalizedEmployees.length).padStart(2, "0")}
              caption="Colleagues currently active"
              tag="On-roll"
              tagClass="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
            />
            <KpiCard
              stripe="bg-purple-500"
              iconBg="bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400"
              icon={Building2}
              label="Departments"
              value={String(departments.length).padStart(2, "0")}
              caption="Operational teams mapped"
              tag={`${topDepartments.length} tracked`}
              tagClass="bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800"
            />
            <KpiCard
              stripe="bg-emerald-500"
              iconBg="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400"
              icon={Network}
              label="Branches"
              value={String(branches.length).padStart(2, "0")}
              caption="Company locations configured"
              tag="Multi-site"
              tagClass="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800"
            />
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div
                className="rounded-3xl p-7 shadow-xs relative overflow-hidden border border-amber-200/70 dark:border-amber-900/50"
                style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--color-amber-100, #fef3c7) 45%, transparent), color-mix(in srgb, var(--frappe-primary-soft) 60%, transparent))" }}
              >
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-400">Organisation Workspace</span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight mb-2.5">
                  Open the full organisation control centre
                </h3>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 max-w-xl">
                  Maintain branches, departments, divisions, reporting lines, and access-aware organizational tree views from the dedicated HRMS governance suite.
                </p>
                <div className="mt-6 pt-4 border-t border-amber-200/60 dark:border-amber-900/40">
                  <ButtonLink href="/hrms/org-structure" variant="inverse">
                    Launch Org Matrix
                    <ArrowUpRight size={15} />
                  </ButtonLink>
                </div>
              </div>

              <CardShell className="p-6 flex flex-col">
                <div className="flex items-center justify-between pb-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Search Colleague Directory</h4>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">Quickly locate employees by department.</p>
                  </div>
                  {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
                  <button
                    type="button"
                    onClick={() => setActiveView("directory")}
                    className="text-xs font-bold text-(--frappe-primary) hover:text-(--frappe-primary-hover) flex items-center gap-1"
                  >
                    <span>Full Directory</span>
                    <span>→</span>
                  </button>
                </div>

                <div className="flex flex-wrap gap-2 py-3">
                  {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
                  <button
                    type="button"
                    onClick={() => setDirectoryDept(null)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      directoryDept === null
                        ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700"
                    }`}
                  >
                    All Teams
                  </button>
                  {topDepartments.map(([name, count]) => (
                    // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
                    <button
                      type="button"
                      key={name}
                      onClick={() => setDirectoryDept(name)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                        directoryDept === name
                          ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700"
                      }`}
                    >
                      {name} ({count})
                    </button>
                  ))}
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredEmployees.slice(0, 4).map((employee) => (
                    <div key={employee.id} className="py-3 flex items-center justify-between hover:bg-slate-50/80 dark:hover:bg-slate-800/40 px-2 rounded-xl transition">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-(--frappe-primary-soft) text-(--frappe-primary-strong) font-bold flex items-center justify-center text-xs">
                          {initials(employee.name)}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{employee.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {employee.designation || "Designation not assigned"}
                            {employee.branch ? ` • ${employee.branch}` : ""}
                          </div>
                        </div>
                      </div>
                      <a
                        href={`mailto:${employee.email}`}
                        aria-label={`Email ${employee.name}`}
                        className="text-slate-400 hover:text-(--frappe-primary) p-1 rounded-md transition"
                      >
                        <ArrowUpRight size={16} />
                      </a>
                    </div>
                  ))}
                  {filteredEmployees.length === 0 ? (
                    <p className="py-6 text-xs text-slate-400 dark:text-slate-500 text-center">No colleagues match this filter.</p>
                  ) : null}
                </div>
              </CardShell>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <CardShell className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Latest Company Signal</h3>
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full border border-slate-200 dark:border-slate-700">
                    Broadcast Feed
                  </span>
                </div>
                {announcementsList[0] ? (
                  <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/50">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-400 mb-1">
                      <Megaphone size={14} />
                      <span>
                        Published{" "}
                        {new Date(announcementsList[0].createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}
                      </span>
                    </div>
                    <h5 className="text-xs font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">{announcementsList[0].title}</h5>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1.5 leading-normal line-clamp-3">{announcementsList[0].body}</p>
                  </div>
                ) : (
                  <div className="py-6 text-center border-t border-dashed border-slate-200 dark:border-slate-800">
                    <div className="w-12 h-12 mx-auto rounded-full bg-(--frappe-primary-soft) text-(--frappe-primary) flex items-center justify-center mb-2">
                      <Megaphone size={22} />
                    </div>
                    <h6 className="text-xs font-bold text-slate-800 dark:text-slate-200">No announcement posted</h6>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 max-w-xs mx-auto mt-1">
                      New company updates will appear here.
                    </p>
                  </div>
                )}
                <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 pt-3 border-t border-slate-100 dark:border-slate-800 mt-4">
                  <span>{announcementsList.length} total announcement{announcementsList.length === 1 ? "" : "s"}</span>
                  {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
                  <button
                    type="button"
                    onClick={() => setActiveView("announcements")}
                    className="font-bold text-(--frappe-primary) hover:text-(--frappe-primary-hover)"
                  >
                    View archive →
                  </button>
                </div>
              </CardShell>

              <CardShell className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-rose-500" />
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Milestones This Week</h3>
                  </div>
                </div>
                {birthdaysThisWeek.length === 0 && anniversariesThisWeek.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500 py-4 text-center">No birthdays or anniversaries in the next 7 days.</p>
                ) : (
                  <div className="space-y-3">
                    {birthdaysThisWeek.slice(0, 3).map((employee) => (
                      <div key={employee.id} className="p-3.5 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-800 flex items-center justify-between transition">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                            <Cake size={16} />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{employee.name}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {employee.designation || "Colleague"} • Birthday
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                    {anniversariesThisWeek.slice(0, 2).map((employee) => {
                      const years = employee.dateOfJoining
                        ? Math.max(0, today.getFullYear() - employee.dateOfJoining.getFullYear())
                        : 0;
                      return (
                        <div key={employee.id} className="p-3.5 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100/80 dark:hover:bg-slate-800 rounded-2xl border border-slate-200/60 dark:border-slate-800 flex items-center justify-between transition">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                              <Sparkles size={16} />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{employee.name}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">Work anniversary</div>
                            </div>
                          </div>
                          <span className="px-2.5 py-1 text-[11px] font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-lg">
                            {years} yr{years === 1 ? "" : "s"}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardShell>
            </div>
          </section>
        </div>
      ) : null}

      {activeView === "organisation-tree" ? (
        <CardShell className="p-6">
          <OrganisationTreeExplorer
            org={organizationTreeData}
            title="Organisation tree"
            description="Use the same organisation hierarchy language from the HRMS structure workspace without leaving the dashboard."
          />
        </CardShell>
      ) : null}

      {activeView === "employee-tree" ? (
        <CardShell className="p-6">
          <EmployeeTreeExplorer
            employees={employees}
            title="Employee tree"
            description="Trace leaders, direct reports, and second-line visibility from the current active employee set."
          />
        </CardShell>
      ) : null}

      {activeView === "announcements" ? (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setShowPostForm((prev) => !prev)}>
              <Plus size={15} /> {showPostForm ? "Close form" : "Draft & post"}
            </Button>
          </div>

          {showPostForm ? (
            <CardShell className="p-6 space-y-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-(--frappe-primary)">Broadcast Composer</span>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1">Draft &amp; post announcement</h2>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Announcement Title *</span>
                <Input
                  placeholder="e.g., Q3 All-Hands Meeting & Annual Holiday Schedule"
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  disabled={isSubmitting}
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Announcement Content *</span>
                <Textarea
                  placeholder="Write detailed company broadcast text..."
                  rows={4}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  disabled={isSubmitting}
                />
              </label>

              <div className="flex flex-wrap gap-2.5">
                <Button disabled={isSubmitting} onClick={() => handleCreateAnnouncement(false)}>
                  <Send size={14} /> Post Announcement
                </Button>
                <Button variant="outline" disabled={isSubmitting} onClick={() => handleCreateAnnouncement(true)}>
                  <FileText size={14} /> Save as Draft
                </Button>
                <Button variant="outline" disabled={isSubmitting} onClick={() => setShowPostForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardShell>
          ) : null}

          {announcementsList.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {announcementsList.map((announcement) => {
                const isDraft = !announcement.publishedAt;
                return (
                  <CardShell key={announcement.id} className="p-5">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                        <Megaphone size={15} />
                        <span className="text-xs font-medium">Company announcement</span>
                      </div>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                          isDraft
                            ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                            : "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)"
                        }`}
                      >
                        {isDraft ? "DRAFT" : "PUBLISHED"}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{announcement.title}</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-3">{announcement.body}</p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-2">
                      {announcement.publishedAt
                        ? `Published ${new Date(announcement.publishedAt).toLocaleDateString("en-IN")}`
                        : `Created ${new Date(announcement.createdAt).toLocaleDateString("en-IN")}`}
                    </p>
                  </CardShell>
                );
              })}
            </div>
          ) : (
            <CardShell className="p-10 flex flex-col items-center text-center">
              <Megaphone size={22} className="text-slate-400 mb-2" />
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">No announcements posted yet</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Click &quot;Draft &amp; post&quot; above to issue your first company broadcast.</p>
            </CardShell>
          )}
        </div>
      ) : null}

      {activeView === "policies" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {policyWorkspaces.map((workspace) => (
            <CardShell key={workspace.href} className="p-5 flex flex-col justify-between">
              <div>
                <BookOpen size={18} className="text-(--frappe-primary) mb-2" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{workspace.title}</h3>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">{workspace.note}</p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{workspace.detail}</p>
              </div>
              <ButtonLink href={workspace.href} variant="outline" className="mt-4 self-start">
                Open
                <ArrowUpRight size={15} />
              </ButtonLink>
            </CardShell>
          ))}
        </div>
      ) : null}

      {activeView === "directory" ? (
        <div className="space-y-4">
          <label className="relative block max-w-md">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search colleagues…"
              aria-label="Search company directory"
              className="w-full text-xs pl-8 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-(--frappe-primary) transition-colors"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEmployees.map((employee) => (
              <CardShell key={employee.id} className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-(--frappe-primary-soft) text-(--frappe-primary-strong) font-bold flex items-center justify-center text-xs shrink-0">
                  {initials(employee.name)}
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{employee.name}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{employee.designation || "Designation not assigned"}</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{employee.branch || "Location not assigned"}</p>
                </div>
              </CardShell>
            ))}
          </div>
          {filteredEmployees.length === 0 ? (
            <CardShell className="p-10 flex flex-col items-center text-center">
              <Search size={22} className="text-slate-400 mb-2" />
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">No colleague found</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Try a different name, role, department, or branch.</p>
            </CardShell>
          ) : null}
        </div>
      ) : null}

      {activeView === "birthday" ? (
        <PeopleMoment
          people={birthdays}
          icon={CalendarDays}
          title="No birthdays today"
          detail="Today's celebration list is clear."
        />
      ) : null}

      {activeView === "new-hires" ? (
        <PeopleMoment
          people={newHires}
          icon={UserPlus}
          title="No recent new hires"
          detail="Employees who joined in the last 30 days will appear here."
        />
      ) : null}
    </section>
  );
}

function PeopleMoment({
  people,
  icon: Icon,
  title,
  detail,
}: {
  people: NormalizedEmployee[];
  icon: typeof Users;
  title: string;
  detail: string;
}) {
  if (people.length === 0) {
    return (
      <CardShell className="p-10 flex flex-col items-center text-center">
        <Icon size={24} className="text-slate-400 mb-2" />
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{detail}</p>
      </CardShell>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {people.map((employee) => (
        <CardShell key={employee.id} className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-(--frappe-primary-soft) text-(--frappe-primary-strong) font-bold flex items-center justify-center text-xs shrink-0">
              {initials(employee.name)}
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{employee.name}</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{employee.designation || "Designation not assigned"}</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{employee.department || "Department not assigned"}</p>
            </div>
          </div>
          <Link
            href={`/hrms/employees/${employee.id}`}
            aria-label={`Open ${employee.name}'s profile`}
            className="p-1.5 text-slate-400 hover:text-(--frappe-primary) rounded-lg hover:bg-(--frappe-primary-soft) transition shrink-0"
          >
            <ArrowUpRight size={15} />
          </Link>
        </CardShell>
      ))}
    </div>
  );
}
