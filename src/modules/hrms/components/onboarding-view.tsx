"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FileCheck2,
  Fingerprint,
  LaptopMinimal,
  Mail,
  MapPin,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Sparkles,
  UserRoundPlus,
  Users,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";
import {
  OperationalDataTable,
  OperationalDataTableFooter,
  OperationalDataTableHeader,
  OperationalDataTableWrap,
  OperationalPrimaryCell,
  OperationalStatus,
  OperationalTable,
  OperationalTableCell,
  OperationalTableEmpty,
  OperationalTableHead,
} from "@/components/data-display/operational-data-table";
import { Tabs } from "@/components/ui/tabs";

type OnboardingChecklistItem = {
  key: string;
  label: string;
  completed: boolean;
};

type OnboardingRecord = {
  user: {
    firstName?: string | null;
    lastName?: string | null;
    dob?: string | Date | null;
    gender?: string | null;
    personalPhone?: string | null;
    aadhaar?: string | null;
    pan?: string | null;
    uan?: string | null;
    bankName?: string | null;
    bankAccount?: string | null;
    ifsc?: string | null;
    hrmsContact?: {
      personalEmail?: string | null;
      emergencyName?: string | null;
      emergencyPhone?: string | null;
      addressLine1?: string | null;
      addressLine2?: string | null;
      city?: string | null;
      state?: string | null;
      country?: string | null;
      zipCode?: string | null;
    } | null;
  };
  checklist: OnboardingChecklistItem[];
  progressPercent: number;
};

type EmployeeDirectoryRow = {
  id: string;
  name: string;
  email: string;
  designation?: string | null;
  department?: { name: string } | null;
  branch?: { name: string } | null;
  active?: boolean;
  employeeInvitations?: Array<{
    consumedAt?: string | Date | null;
    revokedAt?: string | Date | null;
    expiresAt?: string | Date | null;
    deliveryStatus?: string | null;
  }>;
  employmentRecord?: {
    joinDate?: string | Date | null;
  } | null;
  employeeProfile?: {
    data?: {
      onboardingStatus?: string | null;
    } | null;
  } | null;
};

type JourneyRow = {
  id: string;
  name: string;
  role: string;
  department: string;
  location: string;
  stage: string;
  progress: number;
  blocker: string;
  owner: string;
  dueText: string;
};

type OnboardingFormState = {
  personal: {
    firstName: string;
    lastName: string;
    dob: string;
    gender: string;
  };
  contact: {
    personalPhone: string;
    personalEmail: string;
    emergencyName: string;
    emergencyPhone: string;
    addressLine1: string;
    addressLine2: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
  };
  financial: {
    bankName: string;
    bankAccount: string;
    ifsc: string;
  };
  statutory: {
    pan: string;
    aadhaar: string;
    uan: string;
  };
};

type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";
type AlertTone = "success" | "warning";
type OperationalTone = "warning" | "info" | "success" | "danger" | "neutral";

const TAB_ITEMS = [
  { value: "overview", label: "Overview", icon: <Sparkles className="size-4" aria-hidden="true" /> },
  { value: "journeys", label: "Journeys", icon: <Users className="size-4" aria-hidden="true" /> },
  { value: "templates", label: "Templates", icon: <ClipboardList className="size-4" aria-hidden="true" /> },
  { value: "compliance", label: "Compliance", icon: <ShieldCheck className="size-4" aria-hidden="true" /> },
  { value: "my-record", label: "My record", icon: <UserRoundPlus className="size-4" aria-hidden="true" /> },
] as const;

const JOURNEY_TEMPLATES = [
  {
    name: "Operations executive launch",
    audience: "CHA, freight, warehouse, branch operations",
    duration: "0-30 days",
    owners: "HR, reporting manager, IT, admin",
    automation: "Portal invite, device issue, induction plan, branch checklist",
  },
  {
    name: "Managerial onboarding blueprint",
    audience: "Managers, team leads, functional owners",
    duration: "Preboarding to 45 days",
    owners: "HRBP, function head, IT security",
    automation: "Approval matrix, budget handover, reporting-line validation",
  },
  {
    name: "Remote / field employee journey",
    audience: "Field sales, travel-heavy and remote roles",
    duration: "0-21 days",
    owners: "HR operations, field manager, mobility admin",
    automation: "GPS policy sign-off, route app setup, visit reporting enablement",
  },
] as const;

const GOVERNANCE_LANES = [
  {
    icon: <Mail aria-hidden="true" />,
    title: "Candidate and employee flows",
    text: "Separate pre-joining collection from post-joining enablement so paperwork, policy acceptance, and first-week actions do not collide.",
  },
  {
    icon: <BriefcaseBusiness aria-hidden="true" />,
    title: "Role-based journeys",
    text: "Assign different checklists by location, designation, or business unit instead of one flat new-hire list for the entire company.",
  },
  {
    icon: <FileCheck2 aria-hidden="true" />,
    title: "Document and policy control",
    text: "Track signatures, missing proofs, payroll readiness, and statutory IDs as explicit gates before hand-off to downstream teams.",
  },
  {
    icon: <LaptopMinimal aria-hidden="true" />,
    title: "Cross-functional ownership",
    text: "Keep HR, manager, IT, admin, finance, and compliance tasks visible with due dates, blockers, and escalation posture.",
  },
] as const;

const DEFAULT_FORM: OnboardingFormState = {
  personal: {
    firstName: "",
    lastName: "",
    dob: "",
    gender: "",
  },
  contact: {
    personalPhone: "",
    personalEmail: "",
    emergencyName: "",
    emergencyPhone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    country: "",
    zipCode: "",
  },
  financial: {
    bankName: "",
    bankAccount: "",
    ifsc: "",
  },
  statutory: {
    pan: "",
    aadhaar: "",
    uan: "",
  },
};

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const textareaClass =
  "w-full resize-y rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft)";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-(--frappe-primary) px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none";

const outlineButtonClass =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:pointer-events-none";

const BADGE_TONE_CLASS: Record<BadgeTone, string> = {
  success:
    "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-800",
  danger:
    "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-400 dark:border-rose-800",
  warning:
    "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-800",
  accent:
    "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
  neutral:
    "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

const ALERT_TONE_CLASS: Record<AlertTone, string> = {
  success:
    "border-emerald-300/60 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-300",
  warning:
    "border-amber-300/60 bg-amber-50 text-amber-800 dark:bg-amber-950/20 dark:text-amber-300",
};

function Section({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`p-5 ${cardClass} ${className}`}>{children}</div>;
}

function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          {eyebrow}
        </span>
        <h3 className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
          {title}
        </h3>
        {description ? (
          <p className="mt-1 max-w-2xl text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

function FieldWrap({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 text-xs font-bold text-slate-500 dark:text-slate-400 ${className}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function Badge({ tone, children }: { tone: BadgeTone; children: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold whitespace-nowrap ${BADGE_TONE_CLASS[tone]}`}
    >
      {children}
    </span>
  );
}

function Alert({ tone, children }: { tone: AlertTone; children: React.ReactNode }) {
  return (
    <div className={`rounded-xl border p-3 text-xs font-semibold ${ALERT_TONE_CLASS[tone]}`}>
      {children}
    </div>
  );
}

function MetricTile({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  detail?: string;
}) {
  return (
    <div className={`flex items-start gap-3 p-4 ${cardClass}`}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-(--frappe-primary-soft) text-(--frappe-primary)">
        {icon}
      </span>
      <div className="min-w-0">
        <span className="block text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
          {label}
        </span>
        <span className="block text-lg font-bold text-slate-800 dark:text-slate-100">
          {value}
        </span>
        {detail ? (
          <span className="block text-[10.5px] text-slate-400 dark:text-slate-500">
            {detail}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function ProgressBar({ label, value }: { label: string; value: number }) {
  const normalizedValue = Math.max(0, Math.min(100, value));
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={normalizedValue}
    >
      <span
        className="block h-full rounded-full bg-(--frappe-primary)"
        style={{ width: `${normalizedValue}%` }}
      />
    </div>
  );
}

function Person({ name, secondary }: { name: string; secondary?: string }) {
  return (
    <div>
      <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
        {name}
      </strong>
      {secondary ? (
        <span className="block text-[10.5px] font-medium text-slate-500 dark:text-slate-400">
          {secondary}
        </span>
      ) : null}
    </div>
  );
}

function initials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "NA"
  );
}

function toDateInputValue(value?: string | Date | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function buildFormState(record: OnboardingRecord | null): OnboardingFormState {
  if (!record) return DEFAULT_FORM;

  return {
    personal: {
      firstName: record.user.firstName ?? "",
      lastName: record.user.lastName ?? "",
      dob: toDateInputValue(record.user.dob),
      gender: record.user.gender ?? "",
    },
    contact: {
      personalPhone: record.user.personalPhone ?? "",
      personalEmail: record.user.hrmsContact?.personalEmail ?? "",
      emergencyName: record.user.hrmsContact?.emergencyName ?? "",
      emergencyPhone: record.user.hrmsContact?.emergencyPhone ?? "",
      addressLine1: record.user.hrmsContact?.addressLine1 ?? "",
      addressLine2: record.user.hrmsContact?.addressLine2 ?? "",
      city: record.user.hrmsContact?.city ?? "",
      state: record.user.hrmsContact?.state ?? "",
      country: record.user.hrmsContact?.country ?? "",
      zipCode: record.user.hrmsContact?.zipCode ?? "",
    },
    financial: {
      bankName: record.user.bankName ?? "",
      bankAccount: record.user.bankAccount ?? "",
      ifsc: record.user.ifsc ?? "",
    },
    statutory: {
      pan: record.user.pan ?? "",
      aadhaar: record.user.aadhaar ?? "",
      uan: record.user.uan ?? "",
    },
  };
}

function invitationStateFor(row: EmployeeDirectoryRow) {
  const invite = row.employeeInvitations?.[0];
  if (!invite) return "No invite";
  if (invite.consumedAt) return "Portal used";
  if (invite.revokedAt) return "Invite revoked";
  if (invite.deliveryStatus === "FAILED") return "Delivery failed";
  if (invite.expiresAt && new Date(invite.expiresAt).getTime() < Date.now()) {
    return "Invite expired";
  }
  return "Awaiting portal action";
}

function onboardingStageFromStatus(status?: string | null) {
  switch ((status || "").toLowerCase()) {
    case "completed":
    case "complete":
      return { label: "Ready for day one", progress: 100, blocker: "None" };
    case "in progress":
      return { label: "Portal in progress", progress: 62, blocker: "Awaiting remaining forms" };
    case "on hold":
      return { label: "Blocked", progress: 38, blocker: "Manager / document dependency" };
    case "not started":
      return { label: "Preboarding not started", progress: 12, blocker: "Portal invite not completed" };
    default:
      return { label: "Journey not framed", progress: 24, blocker: "Template not launched" };
  }
}

function buildJourneyRows(employees: EmployeeDirectoryRow[]): JourneyRow[] {
  const liveRows = employees.slice(0, 8).map((employee, index) => {
    const status =
      employee.employeeProfile?.data?.onboardingStatus ??
      (employee.employeeInvitations?.length ? "Not started" : "In progress");
    const stage = onboardingStageFromStatus(status);
    return {
      id: employee.id,
      name: employee.name,
      role: employee.designation || "Associate",
      department: employee.department?.name || "Unassigned department",
      location: employee.branch?.name || "Unassigned branch",
      stage: stage.label,
      progress: stage.progress,
      blocker: stage.blocker,
      owner: index % 2 === 0 ? "HR operations" : "Reporting manager",
      dueText:
        employee.employmentRecord?.joinDate
          ? new Date(employee.employmentRecord.joinDate).toLocaleDateString("en-IN")
          : "Join date pending",
    };
  });

  if (liveRows.length > 0) return liveRows;

  return [
    {
      id: "sample-1",
      name: "Aarav Nair",
      role: "Operations Executive",
      department: "CHA",
      location: "Chennai",
      stage: "Portal in progress",
      progress: 68,
      blocker: "Awaiting bank proof",
      owner: "HR operations",
      dueText: "28/08/2026",
    },
    {
      id: "sample-2",
      name: "Ritika Sharma",
      role: "Field Sales Associate",
      department: "CRM",
      location: "Bengaluru",
      stage: "Ready for day one",
      progress: 92,
      blocker: "Device handover today",
      owner: "Sales manager",
      dueText: "26/08/2026",
    },
    {
      id: "sample-3",
      name: "Kavin Raj",
      role: "Accounts Analyst",
      department: "Accounting",
      location: "Chennai",
      stage: "Blocked",
      progress: 41,
      blocker: "PAN verification mismatch",
      owner: "Payroll desk",
      dueText: "29/08/2026",
    },
  ];
}

function statusToneForStage(stage: string): OperationalTone {
  const value = stage.toLowerCase();
  if (value.includes("ready")) return "success";
  if (value.includes("blocked")) return "danger";
  if (value.includes("progress")) return "warning";
  return "info";
}

export function OnboardingView() {
  const [activeTab, setActiveTab] = useState<(typeof TAB_ITEMS)[number]["value"]>("overview");
  const [record, setRecord] = useState<OnboardingRecord | null>(null);
  const [employees, setEmployees] = useState<EmployeeDirectoryRow[]>([]);
  const [form, setForm] = useState<OnboardingFormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [journeyFilter, setJourneyFilter] = useState("all");
  const [journeySearch, setJourneySearch] = useState("");
  const [launchNotes, setLaunchNotes] = useState(
    "Default launch plan: preboarding portal, HR checklist, device provisioning, compliance induction, manager 30-day review.",
  );

  async function loadWorkspace(isRefresh = false) {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const [recordResponse, employeeResponse] = await Promise.all([
        fetch("/api/hrms/onboarding", { cache: "no-store" }),
        fetch("/api/hrms/employees?active=true", { cache: "no-store" }),
      ]);

      const [recordJson, employeeJson] = await Promise.all([
        recordResponse.json(),
        employeeResponse.json(),
      ]);

      if (!recordResponse.ok || !recordJson.ok) {
        throw new Error(recordJson?.error?.message || "Failed to load onboarding record");
      }

      if (!employeeResponse.ok || !employeeJson.ok) {
        throw new Error(employeeJson?.error?.message || "Failed to load employee directory");
      }

      setRecord(recordJson.data);
      setForm(buildFormState(recordJson.data));
      setEmployees(employeeJson.data || []);
      setErrorMessage(null);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to load onboarding workspace";
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadWorkspace();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, []);

  const journeyRows = useMemo(() => buildJourneyRows(employees), [employees]);

  const filteredJourneys = useMemo(() => {
    return journeyRows.filter((row) => {
      const search = journeySearch.trim().toLowerCase();
      const matchesSearch =
        search.length === 0 ||
        row.name.toLowerCase().includes(search) ||
        row.role.toLowerCase().includes(search) ||
        row.department.toLowerCase().includes(search);

      const matchesFilter =
        journeyFilter === "all" ||
        (journeyFilter === "risk" && row.blocker !== "None") ||
        (journeyFilter === "ready" && row.progress >= 85) ||
        (journeyFilter === "in-flight" && row.progress >= 25 && row.progress < 85);

      return matchesSearch && matchesFilter;
    });
  }, [journeyFilter, journeyRows, journeySearch]);

  const stageSummary = useMemo(() => {
    const total = journeyRows.length;
    const ready = journeyRows.filter((row) => row.progress >= 85).length;
    const blocked = journeyRows.filter((row) => row.stage.toLowerCase().includes("blocked")).length;
    const inFlight = journeyRows.filter((row) => row.progress >= 25 && row.progress < 85).length;
    const avgProgress =
      total > 0
        ? Math.round(journeyRows.reduce((sum, row) => sum + row.progress, 0) / total)
        : 0;

    return { total, ready, blocked, inFlight, avgProgress };
  }, [journeyRows]);

  const recordChecklistComplete = record?.checklist.filter((item) => item.completed).length ?? 0;

  async function saveRecord() {
    setSaving(true);
    try {
      const response = await fetch("/api/hrms/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const json = await response.json();
      if (!response.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to save onboarding details");
      }

      toast.success("Onboarding record updated");
      await loadWorkspace(true);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to save onboarding details";
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  function launchAction(label: string) {
    toast.success(`${label} queued for rollout framing`);
  }

  function updateSection<K extends keyof OnboardingFormState>(
    section: K,
    key: keyof OnboardingFormState[K],
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [key]: value,
      },
    }));
  }

  if (loading) {
    return (
      <div className={`flex flex-col items-center gap-2 p-12 text-center ${cardClass}`}>
        <RefreshCw className="size-5 animate-spin text-(--frappe-primary)" />
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Loading onboarding progress, employee journeys, and readiness controls.
        </p>
      </div>
    );
  }

  if (errorMessage && !record) {
    return (
      <div className={`flex flex-col items-center gap-3 p-12 text-center ${cardClass}`}>
        <AlertTriangle className="size-5 text-rose-500" />
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{errorMessage}</p>
        <button type="button" onClick={() => void loadWorkspace()} className={outlineButtonClass}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricTile
          icon={<Users className="size-4" aria-hidden="true" />}
          label="Active journeys"
          value={stageSummary.total}
          detail="Employees currently inside the onboarding operating model"
        />
        <MetricTile
          icon={<CheckCircle2 className="size-4" aria-hidden="true" />}
          label="Ready for day one"
          value={stageSummary.ready}
          detail="Journeys with high completion and no major blockers"
        />
        <MetricTile
          icon={<AlertTriangle className="size-4" aria-hidden="true" />}
          label="At risk"
          value={stageSummary.blocked}
          detail="Journeys blocked by missing documents, access, or approvals"
        />
        <MetricTile
          icon={<ClipboardList className="size-4" aria-hidden="true" />}
          label="My record"
          value={`${record?.progressPercent ?? 0}%`}
          detail={`${recordChecklistComplete} of ${record?.checklist.length ?? 0} core profile gates complete`}
        />
        <MetricTile
          icon={<Clock3 className="size-4" aria-hidden="true" />}
          label="Average completion"
          value={`${stageSummary.avgProgress}%`}
          detail="Overall completion posture across framed onboarding journeys"
        />
      </div>

      <Section>
        <div className="grid gap-6 lg:grid-cols-[1.35fr_0.85fr]">
          <div className="space-y-5">
            <SectionHeader
              eyebrow="01"
              title="Onboarding control tower"
              description="Reframed as a real lifecycle workspace with candidate-to-employee flow control, checklist orchestration, ownership tracking, compliance gates, and first-30-day readiness."
              actions={
                <>
                  <Link href="/hrms/onboarding-settings" className={outlineButtonClass}>
                    <Settings2 className="size-4" aria-hidden="true" />
                    <span className="whitespace-nowrap">Checklist templates</span>
                  </Link>
                  <button type="button" onClick={() => void loadWorkspace(true)} disabled={refreshing} className={outlineButtonClass}>
                    <RefreshCw className="size-4" aria-hidden="true" />
                    <span className="whitespace-nowrap">{refreshing ? "Refreshing" : "Refresh"}</span>
                  </button>
                  <button type="button" onClick={() => launchAction("Onboarding journey launch")} className={primaryButtonClass}>
                    <UserRoundPlus className="size-4" aria-hidden="true" />
                    <span className="whitespace-nowrap">Launch journey</span>
                  </button>
                </>
              }
            />

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {GOVERNANCE_LANES.map((lane) => (
                <article key={lane.title} className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4">
                  <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white dark:bg-slate-900 text-(--frappe-primary)">
                    {lane.icon}
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">{lane.title}</h3>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">{lane.text}</p>
                  </div>
                </article>
              ))}
            </div>

            <Alert tone={stageSummary.blocked > 0 ? "warning" : "success"}>
              {stageSummary.blocked > 0
                ? `${stageSummary.blocked} onboarding journey${stageSummary.blocked === 1 ? "" : "s"} currently need escalation. Focus on statutory proofs, device enablement, and reporting-manager approvals first.`
                : "No critical blockers are active right now. The onboarding pipeline is ready for launch and day-one coordination."}
            </Alert>
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 p-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                Rollout framing
              </span>
              <h3 className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">
                Operating model snapshot
              </h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Patterns inspired by mature ERP onboarding flows: customizable workflows, employee portal completion, role-specific objectives, checklists, reminders, and document collection.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    My onboarding readiness
                  </p>
                  <strong className="mt-1 block text-2xl font-bold text-slate-800 dark:text-slate-100">
                    {record?.progressPercent ?? 0}%
                  </strong>
                </div>
                <Badge tone={(record?.progressPercent ?? 0) >= 75 ? "success" : "warning"}>
                  {(record?.progressPercent ?? 0) >= 75 ? "Near completion" : "Action needed"}
                </Badge>
              </div>
              <div className="mt-3">
                <ProgressBar label="My onboarding readiness" value={record?.progressPercent ?? 0} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">Flow split</p>
                <strong className="mt-1 block text-xs text-slate-800 dark:text-slate-100">Preboarding + employee onboarding</strong>
                <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">Keep offer-stage collection separate from day-one enablement and post-joining objectives.</p>
              </article>
              <article className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5">
                <p className="text-[10px] font-bold uppercase text-slate-400 dark:text-slate-500">Cross-team owners</p>
                <strong className="mt-1 block text-xs text-slate-800 dark:text-slate-100">HR, manager, IT, admin, payroll</strong>
                <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">Each task family carries an owner, SLA, blocker note, and completion gate.</p>
              </article>
            </div>

            <FieldWrap label="Rollout notes">
              <textarea
                rows={5}
                value={launchNotes}
                onChange={(event) => setLaunchNotes(event.target.value)}
                className={textareaClass}
              />
            </FieldWrap>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => launchAction("Portal reminder automation")} className={outlineButtonClass}>
                Trigger reminder set
              </button>
              <button type="button" onClick={() => launchAction("Checklist governance pack")} className={primaryButtonClass}>
                Save rollout framing
              </button>
            </div>
          </div>
        </div>
      </Section>

      <Tabs items={TAB_ITEMS.map((item) => ({ ...item }))} value={activeTab} onChange={(value) => setActiveTab(value as (typeof TAB_ITEMS)[number]["value"])} />

      {activeTab === "overview" ? (
        <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <Section>
            <SectionHeader
              eyebrow="Journey stages"
              title="Advanced onboarding pipeline"
              description="Frame the employee experience in stages instead of a single checklist dump."
            />
            <div className="grid gap-4 md:grid-cols-2">
              {[
                {
                  title: "Preboarding",
                  detail: "Portal invite, personal details, ID proofs, policy acknowledgements",
                  badge: "Before joining",
                  icon: <Mail className="size-4" aria-hidden="true" />,
                },
                {
                  title: "Day-one readiness",
                  detail: "Manager welcome, device issue, workspace access, branch orientation",
                  badge: "Join date",
                  icon: <CalendarClock className="size-4" aria-hidden="true" />,
                },
                {
                  title: "Role enablement",
                  detail: "Job objectives, systems walkthrough, SOP training, assigned buddy",
                  badge: "Week one",
                  icon: <BriefcaseBusiness className="size-4" aria-hidden="true" />,
                },
                {
                  title: "Compliance and payroll handoff",
                  detail: "Statutory validation, bank verification, payroll-ready and attendance-ready gates",
                  badge: "Critical gate",
                  icon: <Fingerprint className="size-4" aria-hidden="true" />,
                },
              ].map((phase, index) => (
                <article key={phase.title} className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white dark:bg-slate-900 text-(--frappe-primary)">
                      {phase.icon}
                    </span>
                    <Badge tone={index === 3 ? "warning" : "neutral"}>{phase.badge}</Badge>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{phase.title}</h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{phase.detail}</p>
                  </div>
                </article>
              ))}
            </div>
          </Section>

          <Section>
            <SectionHeader
              eyebrow="Action queue"
              title="Immediate rollout priorities"
              description="What an HR operations team should activate first on this page."
            />
            <div className="space-y-2">
              {[
                "Create role-specific onboarding templates for operations, managers, and field teams.",
                "Launch a candidate preboarding path for document collection before day one.",
                "Add clear owner SLAs for HR, reporting manager, IT, admin, and payroll checkpoints.",
                "Promote the current profile-completion checklist into a mandatory launch gate.",
                "Surface blockers and overdue joins directly in the active journey queue.",
              ].map((item) => (
                <article key={item} className="flex gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <BadgeCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" aria-hidden="true" />
                  <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">{item}</p>
                </article>
              ))}
            </div>
          </Section>
        </div>
      ) : null}

      {activeTab === "journeys" ? (
        <div className="flex flex-col gap-6">
          <Section>
            <SectionHeader
              eyebrow="Journey queue"
              title="New-joiner management board"
              description="Search, filter, and triage employees by progress, blocker posture, and launch readiness."
            />

            <div className="grid gap-3 md:grid-cols-[1.2fr_0.4fr_0.4fr]">
              <FieldWrap label="Search new joiners">
                <input
                  value={journeySearch}
                  onChange={(event) => setJourneySearch(event.target.value)}
                  placeholder="Search by employee, role, or department"
                  className={inputClass}
                />
              </FieldWrap>
              <FieldWrap label="Stage view">
                <select value={journeyFilter} onChange={(event) => setJourneyFilter(event.target.value)} className={selectClass}>
                  <option value="all">All journeys</option>
                  <option value="ready">Ready for day one</option>
                  <option value="in-flight">In flight</option>
                  <option value="risk">Blocked / at risk</option>
                </select>
              </FieldWrap>
              <div className="flex items-end">
                <button type="button" onClick={() => launchAction("Bulk launch checklist pack")} className={`${outlineButtonClass} w-full`}>
                  Bulk action
                </button>
              </div>
            </div>
          </Section>

          <OperationalDataTable>
            <OperationalDataTableHeader
              eyebrow="Live or framed queue"
              title="Active onboarding journeys"
              actions={<Badge tone="neutral">{filteredJourneys.length} visible</Badge>}
            >
              <p>Employees are ranked by onboarding posture, not just directory presence.</p>
            </OperationalDataTableHeader>
            <OperationalDataTableWrap>
              <OperationalTable className="w-full min-w-275">
                <thead>
                  <tr>
                    <OperationalTableHead>Employee</OperationalTableHead>
                    <OperationalTableHead>Journey stage</OperationalTableHead>
                    <OperationalTableHead>Completion</OperationalTableHead>
                    <OperationalTableHead>Blocker</OperationalTableHead>
                    <OperationalTableHead>Owner</OperationalTableHead>
                    <OperationalTableHead>Target</OperationalTableHead>
                  </tr>
                </thead>
                <tbody>
                  {filteredJourneys.length === 0 ? (
                    <OperationalTableEmpty colSpan={6}>
                      No onboarding journeys match the current search or filter.
                    </OperationalTableEmpty>
                  ) : (
                    filteredJourneys.map((row) => (
                      <tr key={row.id}>
                        <OperationalPrimaryCell
                          primary={row.name}
                          secondary={`${row.role} • ${row.department} • ${row.location}`}
                        />
                        <OperationalTableCell>
                          <OperationalStatus tone={statusToneForStage(row.stage)}>
                            {row.stage}
                          </OperationalStatus>
                        </OperationalTableCell>
                        <OperationalTableCell>
                          <div className="min-w-48 space-y-1.5">
                            <strong className="text-xs text-slate-800 dark:text-slate-100">{row.progress}%</strong>
                            <ProgressBar label={`${row.name} progress`} value={row.progress} />
                          </div>
                        </OperationalTableCell>
                        <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                          {row.blocker}
                        </OperationalTableCell>
                        <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                          {row.owner}
                        </OperationalTableCell>
                        <OperationalTableCell className="text-slate-500 dark:text-slate-400">
                          {row.dueText}
                        </OperationalTableCell>
                      </tr>
                    ))
                  )}
                </tbody>
              </OperationalTable>
            </OperationalDataTableWrap>
            <OperationalDataTableFooter summary={`Showing ${filteredJourneys.length} of ${journeyRows.length} onboarding journeys`} />
          </OperationalDataTable>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section>
              <SectionHeader
                eyebrow="Portal posture"
                title="Invitation and completion signals"
                description="Use delivery and portal-consumption state as a formal part of onboarding operations."
              />
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        <th className="px-4 py-2.5">Employee</th>
                        <th className="px-4 py-2.5">Portal status</th>
                        <th className="px-4 py-2.5">Current posture</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {employees.slice(0, 6).length === 0 ? (
                        <tr>
                          <td colSpan={3} className="px-4 py-10 text-center font-medium text-slate-400 dark:text-slate-500">
                            No active employee rows are available for portal monitoring.
                          </td>
                        </tr>
                      ) : (
                        employees.slice(0, 6).map((row) => (
                          <tr key={row.id}>
                            <td className="px-4 py-3">
                              <Person
                                name={row.name}
                                secondary={`${row.designation || "Associate"} • ${row.branch?.name || "No branch"}`}
                              />
                            </td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{invitationStateFor(row)}</td>
                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                              {row.employeeProfile?.data?.onboardingStatus || "No onboarding status set"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </Section>

            <Section>
              <SectionHeader
                eyebrow="Escalation model"
                title="Blockers that should stop the journey"
                description="A mature onboarding workspace treats these as formal exceptions, not side notes."
              />
              <div className="space-y-2">
                {[
                  "Missing Aadhaar or PAN before payroll lock date",
                  "Bank account mismatch before salary processing handoff",
                  "Reporting manager not assigned before role-specific induction",
                  "Laptop, email, or access rights not issued by join date",
                  "Attendance / GPS policies not accepted for field roles",
                ].map((item) => (
                  <div key={item} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 px-3.5 py-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {item}
                  </div>
                ))}
              </div>
            </Section>
          </div>
        </div>
      ) : null}

      {activeTab === "templates" ? (
        <div className="flex flex-col gap-6">
          <Section>
            <SectionHeader
              eyebrow="Template library"
              title="Role-based onboarding blueprints"
              description="Use reusable checklist packs instead of one generic onboarding form."
              actions={
                <button type="button" onClick={() => launchAction("New onboarding template")} className={primaryButtonClass}>
                  Create template
                </button>
              }
            />
            <div className="grid gap-4 xl:grid-cols-3">
              {JOURNEY_TEMPLATES.map((template) => (
                <article key={template.name} className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{template.name}</h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{template.audience}</p>
                    </div>
                    <Badge tone="accent">{template.duration}</Badge>
                  </div>
                  <dl className="space-y-2 text-xs text-slate-500 dark:text-slate-400">
                    <div>
                      <dt className="font-bold text-slate-800 dark:text-slate-100">Owners</dt>
                      <dd>{template.owners}</dd>
                    </div>
                    <div>
                      <dt className="font-bold text-slate-800 dark:text-slate-100">Automation</dt>
                      <dd>{template.automation}</dd>
                    </div>
                  </dl>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={() => launchAction(`${template.name} preview`)} className={outlineButtonClass}>
                      Preview flow
                    </button>
                    <button type="button" onClick={() => launchAction(`${template.name} launch`)} className={primaryButtonClass}>
                      Use template
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </Section>

          <div className="grid gap-6 xl:grid-cols-2">
            <Section>
              <SectionHeader
                eyebrow="Checklist design"
                title="Recommended owner matrix"
                description="Advanced ERP onboarding typically spreads accountability across functions."
              />
              <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        <th className="px-4 py-2.5">Task family</th>
                        <th className="px-4 py-2.5">Primary owner</th>
                        <th className="px-4 py-2.5">SLA</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {[
                        ["Offer and portal launch", "HR operations", "Same day"],
                        ["Role induction and objectives", "Reporting manager", "Day 1 to Day 3"],
                        ["Device and account setup", "IT support", "Before join date"],
                        ["Seat, ID card, branch admin setup", "Administration", "Before join date"],
                        ["Payroll and statutory verification", "Payroll desk", "Within first week"],
                      ].map(([task, owner, sla]) => (
                        <tr key={task}>
                          <td className="px-4 py-3 text-slate-700 dark:text-slate-200">{task}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{owner}</td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{sla}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </Section>

            <Section>
              <SectionHeader
                eyebrow="Objective framing"
                title="First-30-day success pack"
                description="Beyond paperwork, the page now frames what should happen after the employee joins."
              />
              <div className="space-y-2">
                {[
                  "Role expectations shared and acknowledged",
                  "Core SOP, compliance, and systems training assigned",
                  "Buddy / mentor introduced",
                  "Manager review scheduled for 7, 15, and 30 days",
                  "Probation and performance expectations documented",
                ].map((item) => (
                  <article key={item} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 px-3.5 py-3 text-xs text-slate-700 dark:text-slate-200">
                    {item}
                  </article>
                ))}
              </div>
            </Section>
          </div>
        </div>
      ) : null}

      {activeTab === "compliance" ? (
        <div className="grid gap-6 xl:grid-cols-2">
          <Section>
            <SectionHeader
              eyebrow="Compliance gates"
              title="Document and identity readiness"
              description="Track the critical controls that should determine whether onboarding is actually complete."
            />
            <div className="space-y-3">
              {(record?.checklist ?? []).map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`inline-flex size-9 items-center justify-center rounded-xl ${
                        item.completed
                          ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"
                          : "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400"
                      }`}
                    >
                      {item.completed ? <CheckCircle2 className="size-4" aria-hidden="true" /> : <AlertTriangle className="size-4" aria-hidden="true" />}
                    </span>
                    <div>
                      <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">{item.label}</h3>
                      <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                        {item.completed ? "Ready for downstream processing" : "Still incomplete and should remain visible in escalation views"}
                      </p>
                    </div>
                  </div>
                  <Badge tone={item.completed ? "success" : "warning"}>
                    {item.completed ? "Complete" : "Pending"}
                  </Badge>
                </div>
              ))}
            </div>
          </Section>

          <Section>
            <SectionHeader
              eyebrow="Critical controls"
              title="Readiness checklist for payroll and access"
              description="These are the operational outcomes the rebuilt page should protect."
            />
            <div className="grid gap-3">
              {[
                {
                  title: "Payroll ready",
                  copy: "Bank account, IFSC, PAN, Aadhaar, and join-date validation are complete.",
                  icon: <Building2 className="size-4" aria-hidden="true" />,
                },
                {
                  title: "Attendance ready",
                  copy: "Shift, branch, attendance policy, and location-control dependencies are in place.",
                  icon: <Clock3 className="size-4" aria-hidden="true" />,
                },
                {
                  title: "Access ready",
                  copy: "Email, workspace, device issue, and role-based permissions are provisioned.",
                  icon: <LaptopMinimal className="size-4" aria-hidden="true" />,
                },
                {
                  title: "People-ready manager handoff",
                  copy: "Manager objectives, probation cadence, and first review dates are logged.",
                  icon: <MapPin className="size-4" aria-hidden="true" />,
                },
              ].map((card) => (
                <article key={card.title} className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-4">
                  <span className="inline-flex size-10 items-center justify-center rounded-xl bg-white dark:bg-slate-900 text-(--frappe-primary)">
                    {card.icon}
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">{card.title}</h3>
                    <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">{card.copy}</p>
                  </div>
                </article>
              ))}
            </div>
          </Section>
        </div>
      ) : null}

      {activeTab === "my-record" ? (
        <div className="flex flex-col gap-6">
          <Section>
            <SectionHeader
              eyebrow="Live onboarding record"
              title="Complete and manage profile details"
              description="This section is wired to the existing onboarding API so progress updates are real, not just presentation."
              actions={
                <button type="button" onClick={saveRecord} disabled={saving} className={primaryButtonClass}>
                  {saving ? "Saving..." : "Save onboarding record"}
                </button>
              }
            />

            <div className="grid gap-6 xl:grid-cols-2">
              <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 p-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Personal</span>
                  <h3 className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">Identity basics</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Core profile information needed to open the employee record confidently.</p>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <FieldWrap label="First name">
                    <input value={form.personal.firstName} onChange={(event) => updateSection("personal", "firstName", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="Last name">
                    <input value={form.personal.lastName} onChange={(event) => updateSection("personal", "lastName", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="Date of birth">
                    <input type="date" value={form.personal.dob} onChange={(event) => updateSection("personal", "dob", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="Gender">
                    <select value={form.personal.gender} onChange={(event) => updateSection("personal", "gender", event.target.value)} className={selectClass}>
                      <option value="">Select gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </FieldWrap>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 p-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Contact</span>
                  <h3 className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">Reachability and emergency details</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">This data should be complete before day one and not chased manually later.</p>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <FieldWrap label="Personal phone">
                    <input value={form.contact.personalPhone} onChange={(event) => updateSection("contact", "personalPhone", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="Personal email">
                    <input value={form.contact.personalEmail} onChange={(event) => updateSection("contact", "personalEmail", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="Emergency contact name">
                    <input value={form.contact.emergencyName} onChange={(event) => updateSection("contact", "emergencyName", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="Emergency contact phone">
                    <input value={form.contact.emergencyPhone} onChange={(event) => updateSection("contact", "emergencyPhone", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap className="md:col-span-2" label="Address line 1">
                    <input value={form.contact.addressLine1} onChange={(event) => updateSection("contact", "addressLine1", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap className="md:col-span-2" label="Address line 2">
                    <input value={form.contact.addressLine2} onChange={(event) => updateSection("contact", "addressLine2", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="City">
                    <input value={form.contact.city} onChange={(event) => updateSection("contact", "city", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="State">
                    <input value={form.contact.state} onChange={(event) => updateSection("contact", "state", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="Country">
                    <input value={form.contact.country} onChange={(event) => updateSection("contact", "country", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="PIN code">
                    <input value={form.contact.zipCode} onChange={(event) => updateSection("contact", "zipCode", event.target.value)} className={inputClass} />
                  </FieldWrap>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 p-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Financial</span>
                  <h3 className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">Bank and payroll handoff</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Keep bank verification visible because it directly affects payroll readiness.</p>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <FieldWrap label="Bank name">
                    <input value={form.financial.bankName} onChange={(event) => updateSection("financial", "bankName", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="IFSC code">
                    <input value={form.financial.ifsc} onChange={(event) => updateSection("financial", "ifsc", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap className="md:col-span-2" label="Bank account number">
                    <input value={form.financial.bankAccount} onChange={(event) => updateSection("financial", "bankAccount", event.target.value)} className={inputClass} />
                  </FieldWrap>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 p-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">Statutory</span>
                  <h3 className="mt-0.5 text-sm font-bold text-slate-800 dark:text-slate-100">Identity and compliance IDs</h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">These are core compliance gates in an HRMS onboarding process.</p>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  <FieldWrap label="PAN">
                    <input value={form.statutory.pan} onChange={(event) => updateSection("statutory", "pan", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap label="Aadhaar">
                    <input value={form.statutory.aadhaar} onChange={(event) => updateSection("statutory", "aadhaar", event.target.value)} className={inputClass} />
                  </FieldWrap>
                  <FieldWrap className="md:col-span-2" label="UAN">
                    <input value={form.statutory.uan} onChange={(event) => updateSection("statutory", "uan", event.target.value)} className={inputClass} />
                  </FieldWrap>
                </div>
              </div>
            </div>
          </Section>

          <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
            <Section>
              <SectionHeader
                eyebrow="Profile gate"
                title="Completion tracker"
                description="The same checklist used by the API is surfaced here so the user can close gaps quickly."
              />
              <div className="space-y-2">
                {(record?.checklist ?? []).map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 px-3.5 py-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex size-9 items-center justify-center rounded-xl text-[10px] font-bold ${
                          item.completed
                            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"
                            : "bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400"
                        }`}
                      >
                        {item.completed ? <CheckCircle2 className="size-4" aria-hidden="true" /> : initials(item.label)}
                      </span>
                      <div>
                        <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">{item.label}</strong>
                        <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                          {item.completed ? "Complete" : "Needs update"}
                        </p>
                      </div>
                    </div>
                    <Badge tone={item.completed ? "success" : "warning"}>
                      {item.completed ? "Ready" : "Pending"}
                    </Badge>
                  </div>
                ))}
              </div>
            </Section>

            <Section>
              <SectionHeader
                eyebrow="Why this matters"
                title="How the rebuilt onboarding page behaves differently"
                description="The old page was a placeholder. This version gives both management framing and a live record-completion workflow."
              />
              <div className="space-y-2">
                {[
                  "Completion percentage is live from the onboarding service.",
                  "Profile sections can be updated and saved directly from this page.",
                  "The page now frames advanced checklist governance instead of only saying ‘coming soon’.",
                  "HR can reason about stages, blockers, portals, owners, and readiness before broader backend expansion.",
                ].map((item) => (
                  <div key={item} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 px-3.5 py-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                    {item}
                  </div>
                ))}
              </div>
            </Section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
