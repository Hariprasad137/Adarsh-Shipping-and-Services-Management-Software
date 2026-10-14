"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CircleAlert,
  CircleHelp,
  FileText,
  FolderKanban,
  KeyRound,
  LaptopMinimal,
  LifeBuoy,
  MessageSquare,
  RefreshCcw,
  Search,
  Send,
  ShieldCheck,
  Siren,
  Ticket,
  TimerReset,
  UserCog,
  Workflow,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";

type HelpDeskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
type ServiceDeskKind = "HR" | "IT";
type QueueFilter = "ALL" | "OPEN" | "AT_RISK" | "OVERDUE" | "RESOLVED";
type SlaState = "ON_TRACK" | "AT_RISK" | "OVERDUE" | "RESOLVED";
type BadgeTone = "success" | "danger" | "warning" | "accent" | "neutral";
type AlertTone = "info" | "warning" | "danger";

type HelpDeskFaq = {
  id: string;
  question: string;
  answer: string;
};

type HelpDeskCategory = {
  id: string;
  name: string;
  description: string | null;
  faqs: HelpDeskFaq[];
};

type HelpDeskComment = {
  id: string;
  message: string;
  createdAt: string;
};

type HelpDeskCase = {
  id: string;
  categoryId: string;
  title: string;
  description: string;
  priority: HelpDeskPriority;
  status: string;
  createdAt: string;
  updatedAt: string;
  user: {
    name: string;
  };
  comments: HelpDeskComment[];
};

type HelpDeskPayload = {
  cases: HelpDeskCase[];
  categories: HelpDeskCategory[];
};

type ApiResponse<T> = {
  ok: boolean;
  data?: T;
  error?: {
    message?: string;
  };
};

type ServiceTemplate = {
  desk: ServiceDeskKind;
  title: string;
  description: string;
  keywords: string[];
  suggestedSubject: string;
};

type FunctionCard = {
  icon: typeof Workflow;
  title: string;
  description: string;
};

const PRIORITY_OPTIONS: HelpDeskPriority[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
];

const QUEUE_FILTERS: Array<{
  value: QueueFilter;
  label: string;
  description: string;
}> = [
  { value: "ALL", label: "All", description: "Every request in the register" },
  { value: "OPEN", label: "Open", description: "Open, assigned, or in progress" },
  { value: "AT_RISK", label: "SLA risk", description: "Approaching target" },
  { value: "OVERDUE", label: "Overdue", description: "Needs escalation" },
  { value: "RESOLVED", label: "Resolved", description: "Resolved or closed" },
];

const SERVICE_TEMPLATES: ServiceTemplate[] = [
  {
    desk: "HR",
    title: "Payroll and compensation",
    description:
      "Salary slips, payout corrections, tax proofs, deductions, incentives, and benefits clarifications.",
    keywords: ["payroll", "salary", "benefit", "tax", "compensation", "incentive"],
    suggestedSubject: "Payroll clarification request",
  },
  {
    desk: "HR",
    title: "Policy and employee records",
    description:
      "Leave rules, attendance concerns, employee master data, letters, onboarding, and manager routing questions.",
    keywords: ["policy", "attendance", "leave", "record", "onboarding", "letter"],
    suggestedSubject: "Employee policy or records support",
  },
  {
    desk: "HR",
    title: "Workplace and people support",
    description:
      "Confidential workplace concerns, reporting issues, grievance handling, or process guidance.",
    keywords: ["workplace", "grievance", "manager", "confidential", "people"],
    suggestedSubject: "Confidential workplace support request",
  },
  {
    desk: "IT",
    title: "Access and identity",
    description:
      "Password resets, role access, MFA help, onboarding access, mailbox permissions, and account lockouts.",
    keywords: ["access", "password", "login", "account", "mfa", "mailbox"],
    suggestedSubject: "Access support required",
  },
  {
    desk: "IT",
    title: "Hardware and workplace tech",
    description:
      "Laptop issues, peripherals, printers, damaged devices, replacement requests, or meeting-room equipment.",
    keywords: ["laptop", "hardware", "device", "printer", "monitor", "equipment"],
    suggestedSubject: "Device or hardware support required",
  },
  {
    desk: "IT",
    title: "Software, network, and VPN",
    description:
      "Application incidents, ERP access, VPN, Wi-Fi, software installation, and productivity-tool issues.",
    keywords: ["software", "network", "vpn", "wifi", "application", "erp"],
    suggestedSubject: "Software or network incident",
  },
];

const ADVANCED_FUNCTIONS: FunctionCard[] = [
  {
    icon: Workflow,
    title: "Category-based routing",
    description:
      "Route each request to the right HR or IT specialist based on category ownership and workload.",
  },
  {
    icon: TimerReset,
    title: "SLA and escalation watch",
    description:
      "Track first-action and resolution targets, then surface risk before a queue slips.",
  },
  {
    icon: FolderKanban,
    title: "Knowledge-first intake",
    description:
      "Deflect repeat questions with FAQs, references, and guided request playbooks before submission.",
  },
  {
    icon: ShieldCheck,
    title: "Confidential case handling",
    description:
      "Separate sensitive HR concerns from standard service work while keeping a single employee entry point.",
  },
];

const SLA_TARGET_HOURS: Record<HelpDeskPriority, number> = {
  LOW: 48,
  MEDIUM: 24,
  HIGH: 8,
  URGENT: 4,
};

const IT_KEYWORD_PATTERN =
  /\b(it|access|password|login|hardware|device|laptop|software|application|mailbox|vpn|network|wifi|system|account)\b/i;

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

const selectClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-50";

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-50";

const textareaClass =
  "w-full resize-y rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none focus:border-(--frappe-primary) focus:ring-2 focus:ring-(--frappe-primary-soft) disabled:opacity-50";

const primaryButtonClass =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-(--frappe-primary) px-4 py-2 text-xs font-bold text-white shadow-sm transition-all hover:opacity-90 active:scale-[0.99] disabled:opacity-50 disabled:pointer-events-none";

const outlineButtonClass =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 disabled:pointer-events-none";

const pillButtonClass =
  "inline-flex items-center justify-center rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors";

const pillButtonActiveClass =
  "border-(--frappe-primary) bg-(--frappe-primary) text-white";

const pillButtonInactiveClass =
  "border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-(--frappe-primary) hover:text-(--frappe-primary)";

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
  info: "border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong)",
  warning:
    "border-amber-300/60 bg-amber-50 text-amber-800 dark:bg-amber-950/20 dark:text-amber-300",
  danger:
    "border-rose-300/60 bg-rose-50 text-rose-700 dark:bg-rose-950/20 dark:text-rose-300",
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

function FieldWrap({
  label,
  htmlFor,
  required,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="flex min-w-0 flex-col gap-1 text-xs font-bold text-slate-500 dark:text-slate-400"
    >
      <span>
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </span>
      {children}
      {hint ? (
        <span className="text-[10.5px] font-medium text-slate-400 dark:text-slate-500">
          {hint}
        </span>
      ) : null}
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
    <div
      className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-semibold ${ALERT_TONE_CLASS[tone]}`}
    >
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

function ToggleButton({
  active,
  onClick,
  title,
  children,
}: {
  active: boolean;
  onClick: () => void;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      title={title}
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold whitespace-nowrap transition-colors ${
        active
          ? "border-(--frappe-primary) bg-(--frappe-primary) text-white"
          : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
      }`}
    >
      {children}
    </button>
  );
}

function formatDateTime(value: string) {
  return new Date(value).toLocaleString();
}

function formatHoursLabel(hours: number) {
  if (hours % 24 === 0) {
    const days = hours / 24;
    return `${days} day${days === 1 ? "" : "s"}`;
  }

  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

function formatRelativeDeadline(targetAt: Date) {
  const diffMs = targetAt.getTime() - Date.now();
  const diffHours = Math.round(diffMs / 36e5);

  if (Math.abs(diffHours) < 1) {
    const diffMinutes = Math.round(diffMs / 6e4);
    if (diffMinutes >= 0) {
      return `due in ${Math.max(diffMinutes, 0)} min`;
    }
    return `${Math.abs(diffMinutes)} min late`;
  }

  if (diffHours >= 0) {
    return `due in ${diffHours}h`;
  }

  return `${Math.abs(diffHours)}h late`;
}

function badgeVariantForPriority(priority: HelpDeskPriority): BadgeTone {
  switch (priority) {
    case "LOW":
      return "neutral";
    case "MEDIUM":
      return "accent";
    case "HIGH":
      return "warning";
    case "URGENT":
      return "danger";
    default:
      return "neutral";
  }
}

function badgeVariantForStatus(status: string): BadgeTone {
  switch (status) {
    case "RESOLVED":
    case "CLOSED":
      return "success";
    case "IN_PROGRESS":
    case "ASSIGNED":
      return "warning";
    case "OPEN":
      return "accent";
    default:
      return "neutral";
  }
}

function badgeVariantForDesk(desk: ServiceDeskKind): BadgeTone {
  return desk === "IT" ? "warning" : "accent";
}

function badgeVariantForSla(state: SlaState): BadgeTone {
  switch (state) {
    case "RESOLVED":
      return "success";
    case "AT_RISK":
      return "warning";
    case "OVERDUE":
      return "danger";
    default:
      return "neutral";
  }
}

function inferDeskFromCategory(category?: HelpDeskCategory | null): ServiceDeskKind {
  const haystack = [
    category?.name,
    category?.description,
    ...(category?.faqs ?? []).map((faq) => `${faq.question} ${faq.answer}`),
  ]
    .filter(Boolean)
    .join(" ");

  return IT_KEYWORD_PATTERN.test(haystack) ? "IT" : "HR";
}

function isResolvedStatus(status: string) {
  return status === "RESOLVED" || status === "CLOSED";
}

function getSlaInsight(item: HelpDeskCase): {
  state: SlaState;
  targetAt: Date;
  label: string;
  targetHours: number;
} {
  const targetHours = SLA_TARGET_HOURS[item.priority];
  const targetAt = new Date(new Date(item.createdAt).getTime() + targetHours * 36e5);

  if (isResolvedStatus(item.status)) {
    return {
      state: "RESOLVED",
      targetAt,
      label: "completed",
      targetHours,
    };
  }

  const now = Date.now();
  const remainingRatio = (targetAt.getTime() - now) / (targetHours * 36e5);

  if (now > targetAt.getTime()) {
    return {
      state: "OVERDUE",
      targetAt,
      label: formatRelativeDeadline(targetAt),
      targetHours,
    };
  }

  if (remainingRatio <= 0.25) {
    return {
      state: "AT_RISK",
      targetAt,
      label: formatRelativeDeadline(targetAt),
      targetHours,
    };
  }

  return {
    state: "ON_TRACK",
    targetAt,
    label: formatRelativeDeadline(targetAt),
    targetHours,
  };
}

async function readApiResponse<T>(response: Response) {
  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null;
  if (!response.ok || !payload?.ok || !payload.data) {
    throw new Error(payload?.error?.message || "The help desk request failed.");
  }
  return payload.data;
}

function pickBestCategoryId(
  categories: HelpDeskCategory[],
  desk: ServiceDeskKind,
  keywords: string[] = [],
) {
  const deskCategories = categories.filter(
    (category) => inferDeskFromCategory(category) === desk,
  );

  if (deskCategories.length === 0) {
    return categories[0]?.id ?? "";
  }

  if (keywords.length === 0) {
    return deskCategories[0]?.id ?? "";
  }

  const keywordMatcher = new RegExp(`\\b(${keywords.join("|")})\\b`, "i");
  const matched = deskCategories.find((category) =>
    keywordMatcher.test(`${category.name} ${category.description ?? ""}`),
  );

  return matched?.id ?? deskCategories[0]?.id ?? "";
}

export function HelpDeskView() {
  const [data, setData] = useState<HelpDeskPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedDesk, setSelectedDesk] = useState<ServiceDeskKind>("HR");
  const [queueFilter, setQueueFilter] = useState<QueueFilter>("ALL");
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [commenting, setCommenting] = useState(false);
  const [commentMessage, setCommentMessage] = useState("");
  const [form, setForm] = useState({
    categoryId: "",
    priority: "MEDIUM" as HelpDeskPriority,
    title: "",
    description: "",
  });

  const loadCases = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/hrms/hr-cases", { cache: "no-store" });
      const payload = await readApiResponse<HelpDeskPayload>(response);
      setData(payload);
      setForm((current) => {
        const nextCategoryId =
          current.categoryId ||
          payload.categories[0]?.id ||
          "";

        return {
          ...current,
          categoryId: nextCategoryId,
        };
      });
      setSelectedCaseId((current) => current ?? payload.cases[0]?.id ?? null);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "The service desk workspace could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  function switchDesk(nextDesk: ServiceDeskKind) {
    setSelectedDesk(nextDesk);

    if (!data?.categories.length) {
      return;
    }

    const nextCategoryId = pickBestCategoryId(data.categories, nextDesk);
    setForm((current) => ({
      ...current,
      categoryId: nextCategoryId,
    }));
  }

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadCases();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadCases]);

  const categoryMap = useMemo(() => {
    return new Map(
      (data?.categories ?? []).map((category) => [category.id, category]),
    );
  }, [data?.categories]);

  const categoryInsights = useMemo(() => {
    return (data?.categories ?? []).map((category) => {
      const desk = inferDeskFromCategory(category);
      const caseCount = (data?.cases ?? []).filter(
        (item) => item.categoryId === category.id,
      ).length;
      const openCount = (data?.cases ?? []).filter(
        (item) =>
          item.categoryId === category.id &&
          ["OPEN", "ASSIGNED", "IN_PROGRESS"].includes(item.status),
      ).length;

      return {
        ...category,
        desk,
        caseCount,
        openCount,
      };
    });
  }, [data?.cases, data?.categories]);

  const caseInsights = useMemo(() => {
    return (data?.cases ?? []).map((item) => {
      const category = categoryMap.get(item.categoryId) ?? null;
      const desk = inferDeskFromCategory(category);
      const sla = getSlaInsight(item);

      return {
        ...item,
        category,
        desk,
        sla,
      };
    });
  }, [categoryMap, data?.cases]);

  const visibleCases = useMemo(() => {
    const term = search.trim().toLowerCase();

    return caseInsights.filter((item) => {
      if (item.desk !== selectedDesk) {
        return false;
      }

      if (queueFilter === "OPEN" && isResolvedStatus(item.status)) {
        return false;
      }

      if (queueFilter === "AT_RISK" && item.sla.state !== "AT_RISK") {
        return false;
      }

      if (queueFilter === "OVERDUE" && item.sla.state !== "OVERDUE") {
        return false;
      }

      if (queueFilter === "RESOLVED" && !isResolvedStatus(item.status)) {
        return false;
      }

      if (!term) return true;

      return [
        item.id,
        item.title,
        item.description,
        item.status,
        item.user.name,
        item.category?.name ?? "",
        item.desk,
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [caseInsights, queueFilter, search, selectedDesk]);

  const activeCaseId =
    selectedCaseId && visibleCases.some((item) => item.id === selectedCaseId)
      ? selectedCaseId
      : visibleCases[0]?.id ?? null;

  const selectedCase =
    visibleCases.find((item) => item.id === activeCaseId) ?? null;

  const selectedCategory =
    data?.categories.find((item) => item.id === form.categoryId) ?? null;

  const selectedCategoryDesk = inferDeskFromCategory(selectedCategory);
  const configuredHrCategories = categoryInsights.filter((item) => item.desk === "HR");
  const configuredItCategories = categoryInsights.filter((item) => item.desk === "IT");
  const openCases = caseInsights.filter((item) =>
    ["OPEN", "ASSIGNED", "IN_PROGRESS"].includes(item.status),
  );
  const atRiskCases = caseInsights.filter((item) => item.sla.state === "AT_RISK");
  const overdueCases = caseInsights.filter((item) => item.sla.state === "OVERDUE");
  const faqCount = (data?.categories ?? []).reduce(
    (sum, item) => sum + item.faqs.length,
    0,
  );
  const currentDeskTemplates = SERVICE_TEMPLATES.filter(
    (template) => template.desk === selectedDesk,
  );
  const currentDeskCategories = categoryInsights.filter(
    (category) => category.desk === selectedDesk,
  );
  const currentDeskOpenCount = openCases.filter((item) => item.desk === selectedDesk).length;
  const currentDeskRiskCount = atRiskCases.filter((item) => item.desk === selectedDesk).length;
  const currentDeskOverdueCount = overdueCases.filter((item) => item.desk === selectedDesk).length;

  async function submitCase(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch("/api/hrms/hr-cases", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });
      await readApiResponse<HelpDeskCase>(response);
      toast.success(
        `${selectedDesk === "IT" ? "IT support" : "HR"} request raised successfully.`,
      );
      setForm((current) => ({
        ...current,
        priority: "MEDIUM",
        title: "",
        description: "",
      }));
      setCommentMessage("");
      await loadCases();
    } catch (submitError) {
      toast.error(
        submitError instanceof Error
          ? submitError.message
          : "The help desk request could not be created.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function submitComment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedCase) return;
    setCommenting(true);
    try {
      const response = await fetch(
        `/api/hrms/hr-cases/${selectedCase.id}/comments`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ message: commentMessage }),
        },
      );
      await readApiResponse<HelpDeskComment>(response);
      toast.success("Conversation update added.");
      setCommentMessage("");
      await loadCases();
      setSelectedCaseId(selectedCase.id);
    } catch (commentError) {
      toast.error(
        commentError instanceof Error
          ? commentError.message
          : "The case comment could not be saved.",
      );
    } finally {
      setCommenting(false);
    }
  }

  function applyTemplate(template: ServiceTemplate) {
    if (!data?.categories.length) return;

    const nextCategoryId = pickBestCategoryId(
      data.categories,
      template.desk,
      template.keywords,
    );

    switchDesk(template.desk);
    setForm((current) => ({
      ...current,
      categoryId: nextCategoryId,
      title: current.title.trim() ? current.title : template.suggestedSubject,
    }));
  }

  if (loading && !data) {
    return (
      <div className={`flex flex-col items-center gap-2 p-12 text-center ${cardClass}`}>
        <RefreshCcw className="size-5 animate-spin text-(--frappe-primary)" />
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Loading help desk requests, categories, FAQ guidance, and queue health.
        </p>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className={`flex flex-col items-center gap-3 p-12 text-center ${cardClass}`}>
        <CircleAlert className="size-5 text-rose-500" />
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">{error}</p>
        <button type="button" onClick={() => void loadCases()} className={outlineButtonClass}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricTile
          icon={<Ticket className="size-4" aria-hidden="true" />}
          label="Total requests"
          value={data?.cases.length ?? 0}
          detail="All logged cases across help desk categories"
        />
        <MetricTile
          icon={<LifeBuoy className="size-4" aria-hidden="true" />}
          label={`${selectedDesk} open queue`}
          value={currentDeskOpenCount}
          detail="Open, assigned, and in-progress work"
        />
        <MetricTile
          icon={<CircleAlert className="size-4" aria-hidden="true" />}
          label="SLA risk"
          value={currentDeskRiskCount}
          detail="Requests close to the target window"
        />
        <MetricTile
          icon={<Siren className="size-4" aria-hidden="true" />}
          label="Overdue"
          value={currentDeskOverdueCount}
          detail="Items that need immediate follow-up"
        />
        <MetricTile
          icon={<UserCog className="size-4" aria-hidden="true" />}
          label="HR categories"
          value={configuredHrCategories.length}
          detail={`${configuredHrCategories.reduce((sum, item) => sum + item.openCount, 0)} open across people services`}
        />
        <MetricTile
          icon={<LaptopMinimal className="size-4" aria-hidden="true" />}
          label="IT categories"
          value={configuredItCategories.length}
          detail={`${configuredItCategories.reduce((sum, item) => sum + item.openCount, 0)} open across workplace tech`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section>
          <SectionHeader
            eyebrow="Unified intake"
            title="Raise an HR or IT service request"
            description="Model this page like an internal service desk: route work by category, deflect common questions with guidance, and keep a clean employee conversation trail."
          />
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Choose service desk">
              <ToggleButton active={selectedDesk === "HR"} onClick={() => switchDesk("HR")}>
                <UserCog className="size-3.5" aria-hidden="true" />
                HR help desk
              </ToggleButton>
              <ToggleButton active={selectedDesk === "IT"} onClick={() => switchDesk("IT")}>
                <LaptopMinimal className="size-3.5" aria-hidden="true" />
                IT support desk
              </ToggleButton>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {currentDeskTemplates.map((template) => (
                <button
                  key={template.title}
                  type="button"
                  onClick={() => applyTemplate(template)}
                  className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3 text-left hover:border-(--frappe-primary) hover:bg-(--frappe-primary-soft)"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 text-(--frappe-primary)">
                    {template.desk === "IT" ? (
                      <KeyRound className="size-4" aria-hidden="true" />
                    ) : (
                      <FileText className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                      {template.title}
                    </strong>
                    <small className="block text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {template.description}
                    </small>
                  </span>
                </button>
              ))}
            </div>

            <form className="space-y-4" onSubmit={submitCase}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FieldWrap label="Category" htmlFor="hr-case-category" required>
                  <select
                    id="hr-case-category"
                    value={form.categoryId}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        categoryId: event.target.value,
                      }))
                    }
                    disabled={submitting || (data?.categories.length ?? 0) === 0}
                    className={selectClass}
                  >
                    {currentDeskCategories.length ? (
                      currentDeskCategories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))
                    ) : (
                      <option value="">No {selectedDesk} categories configured</option>
                    )}
                  </select>
                </FieldWrap>

                <FieldWrap label="Priority" htmlFor="hr-case-priority" required>
                  <select
                    id="hr-case-priority"
                    value={form.priority}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        priority: event.target.value as HelpDeskPriority,
                      }))
                    }
                    disabled={submitting}
                    className={selectClass}
                  >
                    {PRIORITY_OPTIONS.map((priority) => (
                      <option key={priority} value={priority}>
                        {priority}
                      </option>
                    ))}
                  </select>
                </FieldWrap>
              </div>

              <FieldWrap
                label="Subject"
                htmlFor="hr-case-title"
                hint="Keep the title outcome-focused so the service owner can route it immediately."
                required
              >
                <input
                  id="hr-case-title"
                  value={form.title}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  placeholder={
                    selectedDesk === "IT"
                      ? "Example: VPN access issue for remote shift"
                      : "Example: Salary slip mismatch for July"
                  }
                  disabled={submitting}
                  className={inputClass}
                />
              </FieldWrap>

              <FieldWrap
                label="Description"
                htmlFor="hr-case-description"
                hint="Describe the issue, business impact, timeline, and what action you need from the service team."
                required
              >
                <textarea
                  id="hr-case-description"
                  value={form.description}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  placeholder={
                    selectedDesk === "IT"
                      ? "Share the application, device, error message, location, urgency, and any troubleshooting already attempted."
                      : "Describe the policy, payroll, employee-data, or workplace issue in enough detail for HR to act without another follow-up."
                  }
                  rows={6}
                  disabled={submitting}
                  className={textareaClass}
                />
              </FieldWrap>

              {selectedCategory ? (
                <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      {selectedCategory.name}
                    </strong>
                    <Badge tone={badgeVariantForDesk(selectedCategoryDesk)}>
                      {selectedCategoryDesk === "IT" ? "IT support" : "HR"}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedCategory.description ||
                      "Use this category when you need specialist handling instead of a general query."}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge tone="neutral">
                      {selectedCategory.faqs.length} FAQ
                      {selectedCategory.faqs.length === 1 ? "" : "s"}
                    </Badge>
                    <Badge tone="neutral">
                      Suggested SLA {formatHoursLabel(SLA_TARGET_HOURS[form.priority])}
                    </Badge>
                  </div>
                </div>
              ) : null}

              {(data?.categories.length ?? 0) === 0 ? (
                <Alert tone="warning">
                  <CircleHelp className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  No help desk categories are configured yet. Add at least one
                  category before employees raise cases from this workspace.
                </Alert>
              ) : currentDeskCategories.length === 0 ? (
                <Alert tone="warning">
                  <CircleHelp className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  No {selectedDesk === "IT" ? "IT support" : "HR"} categories
                  are configured yet. Add a category such as Access, Payroll,
                  Hardware, Policy, or Leave to make this lane operational.
                </Alert>
              ) : null}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={
                    submitting ||
                    !form.categoryId ||
                    !form.title.trim() ||
                    !form.description.trim()
                  }
                  className={primaryButtonClass}
                >
                  <Send className="size-4" aria-hidden="true" />
                  <span className="whitespace-nowrap">
                    {submitting
                      ? "Submitting..."
                      : selectedDesk === "IT"
                        ? "Raise IT request"
                        : "Raise HR case"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </Section>

        <div className="flex flex-col gap-6">
          <Section>
            <SectionHeader
              eyebrow="Service design"
              title="Advanced desk functions"
              description="Inspired by modern service-desk workflows: category owners, SLA targets, self-service, and clean escalation handling."
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {ADVANCED_FUNCTIONS.map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    key={item.title}
                    className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3"
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 text-(--frappe-primary)">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <strong className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                        {item.title}
                      </strong>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {item.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </Section>

          <Section>
            <SectionHeader
              eyebrow="Self-service and ownership"
              title={`${selectedDesk === "IT" ? "IT" : "HR"} category board`}
              description="Configured categories become your routing, FAQ, and service-level foundation."
            />
            <div className="space-y-3">
              {currentDeskCategories.length ? (
                currentDeskCategories.map((category) => (
                  <article
                    key={category.id}
                    className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        {category.name}
                      </strong>
                      <Badge tone={badgeVariantForDesk(category.desk)}>
                        {category.desk === "IT" ? "IT" : "HR"}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {category.description ||
                        "Use this category to route related requests to the correct service owner."}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="neutral">
                        {category.caseCount} request
                        {category.caseCount === 1 ? "" : "s"}
                      </Badge>
                      <Badge tone="neutral">{category.openCount} open</Badge>
                      <Badge tone="neutral">
                        {category.faqs.length} FAQ
                        {category.faqs.length === 1 ? "" : "s"}
                      </Badge>
                    </div>
                  </article>
                ))
              ) : (
                <Alert tone="info">
                  <FileText className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  No {selectedDesk === "IT" ? "IT support" : "HR"} categories
                  are configured yet. Once categories exist, this board becomes
                  the operating surface for ownership, knowledge, and queue health.
                </Alert>
              )}

              <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Knowledge coverage
                  </strong>
                  <Badge tone="neutral">{faqCount} FAQ total</Badge>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Official HR help desks typically use category FAQs, references,
                  agents, subcategories, and SLA targets to keep intake clean and
                  reduce repeat tickets.
                </p>
              </div>
            </div>
          </Section>
        </div>
      </div>

      <Section>
        <SectionHeader
          eyebrow="Queue management"
          title={`${selectedDesk === "IT" ? "IT support" : "HR"} request register`}
          description="Track queue health, search live requests, and prioritise items that need triage or escalation."
          actions={
            <button type="button" onClick={() => void loadCases()} disabled={loading} className={outlineButtonClass}>
              <RefreshCcw className="size-4" aria-hidden="true" />
              <span className="whitespace-nowrap">Refresh</span>
            </button>
          }
        />
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by request, subject, employee, category, or status"
                aria-label="Search help desk requests"
                className={`${inputClass} pl-8`}
              />
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Queue filters">
              {QUEUE_FILTERS.map((filter) => (
                <ToggleButton
                  key={filter.value}
                  active={queueFilter === filter.value}
                  onClick={() => setQueueFilter(filter.value)}
                  title={filter.description}
                >
                  {filter.label}
                </ToggleButton>
              ))}
            </div>
          </div>

          {error ? <Alert tone="danger">{error}</Alert> : null}

          <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs" aria-label="Help desk requests">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 text-[10px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    <th className="px-4 py-2.5">Request</th>
                    <th className="px-4 py-2.5">Desk</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Raised by</th>
                    <th className="px-4 py-2.5">Priority</th>
                    <th className="px-4 py-2.5">SLA</th>
                    <th className="px-4 py-2.5">Status</th>
                    <th className="px-4 py-2.5">Updated</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center font-medium text-slate-400 dark:text-slate-500">
                        Refreshing requests...
                      </td>
                    </tr>
                  ) : visibleCases.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-10 text-center font-medium text-slate-400 dark:text-slate-500">
                        {search
                          ? "No requests match this search."
                          : `No ${selectedDesk === "IT" ? "IT support" : "HR"} requests match the active queue filter.`}
                      </td>
                    </tr>
                  ) : (
                    visibleCases.map((item) => (
                      <tr key={item.id}>
                        <td className="px-4 py-3">
                          <strong className="block text-slate-800 dark:text-slate-100">{item.title}</strong>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500">{item.id}</span>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={badgeVariantForDesk(item.desk)}>
                            {item.desk === "IT" ? "IT support" : "HR"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {item.category?.name ?? "Uncategorised"}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{item.user.name}</td>
                        <td className="px-4 py-3">
                          <Badge tone={badgeVariantForPriority(item.priority)}>{item.priority}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <div className="space-y-1">
                            <Badge tone={badgeVariantForSla(item.sla.state)}>
                              {item.sla.state === "AT_RISK"
                                ? "Risk"
                                : item.sla.state === "OVERDUE"
                                  ? "Overdue"
                                  : item.sla.state === "RESOLVED"
                                    ? "Completed"
                                    : "On track"}
                            </Badge>
                            <span className="block text-[10px] text-slate-400 dark:text-slate-500">
                              {item.sla.label}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={badgeVariantForStatus(item.status)}>
                            {item.status.replaceAll("_", " ")}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                          {formatDateTime(item.updatedAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedCaseId(item.id)}
                            className={`${pillButtonClass} ${
                              activeCaseId === item.id ? pillButtonActiveClass : pillButtonInactiveClass
                            }`}
                          >
                            Open
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Section>

      <Section>
        <SectionHeader
          eyebrow="Conversation and handling"
          title={selectedCase ? selectedCase.title : "Select a request"}
          description={
            selectedCase
              ? `Raised by ${selectedCase.user.name} on ${formatDateTime(selectedCase.createdAt)}.`
              : "Choose a request from the register to review service details, SLA posture, and the conversation trail."
          }
        />
        {selectedCase ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    {selectedCase.category?.name ?? "Uncategorised"}
                  </strong>
                  <Badge tone={badgeVariantForDesk(selectedCase.desk)}>
                    {selectedCase.desk === "IT" ? "IT support" : "HR"}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedCase.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone={badgeVariantForPriority(selectedCase.priority)}>
                    {selectedCase.priority}
                  </Badge>
                  <Badge tone={badgeVariantForStatus(selectedCase.status)}>
                    {selectedCase.status.replaceAll("_", " ")}
                  </Badge>
                  <Badge tone={badgeVariantForSla(selectedCase.sla.state)}>
                    SLA {selectedCase.sla.state === "OVERDUE"
                      ? "overdue"
                      : selectedCase.sla.state === "AT_RISK"
                        ? "risk"
                        : selectedCase.sla.state === "RESOLVED"
                          ? "completed"
                          : "on track"}
                  </Badge>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Handling guidance
                  </strong>
                  <Badge tone="neutral">Target {formatHoursLabel(selectedCase.sla.targetHours)}</Badge>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedCase.sla.state === "OVERDUE"
                    ? "This request has crossed the expected handling window and should be escalated or reprioritised."
                    : selectedCase.sla.state === "AT_RISK"
                      ? "This request is approaching its target window. Review assignment, status, and the next update now."
                      : isResolvedStatus(selectedCase.status)
                        ? "This request is completed. Keep the conversation trail for audit and feedback."
                        : "This request is within target. Maintain updates and keep the employee informed through the conversation thread."}
                </p>
                <div className="flex flex-col gap-1 text-[10.5px] text-slate-400 dark:text-slate-500">
                  <span>Created: {formatDateTime(selectedCase.createdAt)}</span>
                  <span>Last updated: {formatDateTime(selectedCase.updatedAt)}</span>
                  <span>SLA posture: {selectedCase.sla.label}</span>
                </div>
              </div>

              {selectedCase.category?.faqs.length ? (
                <div className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Category guidance
                    </strong>
                    <Badge tone="neutral">{selectedCase.category.faqs.length} FAQ</Badge>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    This request category already has self-service guidance, so
                    the service owner can reuse the same knowledge path for future cases.
                  </p>
                </div>
              ) : null}
            </div>

            <div className="space-y-4">
              <div className="space-y-3">
                {selectedCase.comments.length === 0 ? (
                  <Alert tone="info">
                    <MessageSquare className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    No conversation updates have been added yet.
                  </Alert>
                ) : (
                  selectedCase.comments.map((comment, index) => (
                    <article
                      key={comment.id}
                      className="space-y-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          Update {index + 1}
                        </strong>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500">
                          {formatDateTime(comment.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{comment.message}</p>
                    </article>
                  ))
                )}
              </div>

              <form
                className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/30 p-3.5"
                onSubmit={submitComment}
              >
                <FieldWrap
                  label="Add an update"
                  htmlFor="hr-case-comment"
                  hint="Use this for employee clarifications, HR notes, IT troubleshooting progress, or next-step updates."
                >
                  <textarea
                    id="hr-case-comment"
                    rows={4}
                    value={commentMessage}
                    onChange={(event) => setCommentMessage(event.target.value)}
                    placeholder="Add the next conversation update for this request."
                    disabled={commenting}
                    className={textareaClass}
                  />
                </FieldWrap>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={commenting || !commentMessage.trim()}
                    className={outlineButtonClass}
                  >
                    <Send className="size-4" aria-hidden="true" />
                    <span className="whitespace-nowrap">{commenting ? "Saving..." : "Add update"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          <Alert tone="info">
            <CircleHelp className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Select a request from the register to review its SLA posture and
            conversation history.
          </Alert>
        )}
      </Section>
    </div>
  );
}
