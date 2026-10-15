"use client";

import {
  Fragment,
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  ListChecks,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useNotifications } from "@/modules/notifications/components/notification-provider";

type TodoStatus = "PENDING" | "COMPLETED";
type TodoFilter = "ALL" | "PENDING" | "COMPLETED" | "UPCOMING_ALERTS";
type TodoReminderFilter = "ALL" | "REMINDER_ON" | "REMINDER_OFF";

type TodoSubtaskRow = {
  id: string;
  label: string;
  completed: boolean;
  completedAt: string | null;
  order: number;
};

type TodoTaskRow = {
  id: string;
  title: string;
  description: string | null;
  dueDate: string | null;
  reminderEnabled: boolean;
  alertAt: string | null;
  status: TodoStatus;
  completedAt: string | null;
  alertTriggeredAt: string | null;
  linkUrl: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
  subtasks: TodoSubtaskRow[];
  progress: {
    total: number;
    completed: number;
    pending: number;
    percent: number;
  };
};

type TodoDraftSubtask = {
  localId: string;
  id?: string;
  label: string;
  completed: boolean;
};

type TodoDraft = {
  title: string;
  description: string;
  dueDate: string;
  reminderEnabled: boolean;
  alertAt: string;
  status: TodoStatus;
  subtasks: TodoDraftSubtask[];
};

const FILTER_OPTIONS: { value: TodoFilter; label: string }[] = [
  { value: "ALL", label: "All tasks" },
  { value: "PENDING", label: "Pending tasks" },
  { value: "COMPLETED", label: "Completed tasks" },
  { value: "UPCOMING_ALERTS", label: "Upcoming alerts" },
];

function createDraftSubtask(
  partial?: Partial<TodoDraftSubtask>,
): TodoDraftSubtask {
  return {
    localId: crypto.randomUUID(),
    label: "",
    completed: false,
    ...partial,
  };
}

function createEmptyDraft(): TodoDraft {
  return {
    title: "",
    description: "",
    dueDate: "",
    reminderEnabled: false,
    alertAt: "",
    status: "PENDING",
    subtasks: [createDraftSubtask()],
  };
}

function formatDate(value: string | null) {
  if (!value) return "No due date";
  return new Date(value).toLocaleDateString("en-IN");
}

function formatDateTime(value: string | null) {
  if (!value) return "Not scheduled";
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function toDateInputValue(value: string | null) {
  return value?.slice(0, 10) ?? "";
}

function toDateTimeLocalValue(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  const timezoneOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 16);
}

function normalizeDraft(draft: TodoDraft) {
  return {
    title: draft.title.trim(),
    description: draft.description,
    dueDate: draft.dueDate,
    reminderEnabled: draft.reminderEnabled,
    alertAt: draft.reminderEnabled ? draft.alertAt : "",
    status: draft.status,
    subtasks: draft.subtasks
      .map((subtask) => ({
        id: subtask.id,
        label: subtask.label.trim(),
        completed: subtask.completed,
      }))
      .filter((subtask) => subtask.label.length > 0),
  };
}

function validateDraft(draft: TodoDraft) {
  if (!draft.title.trim()) return "Task title is required.";

  if (draft.reminderEnabled) {
    if (!draft.alertAt) {
      return "Alert date and time is required when reminder is enabled.";
    }
    if (new Date(draft.alertAt).getTime() < Date.now()) {
      return "Alert date and time cannot be in the past.";
    }
  }

  const labels = draft.subtasks
    .map((subtask) => subtask.label.trim())
    .filter(Boolean);
  const uniqueLabels = new Set(labels.map((label) => label.toLowerCase()));
  if (labels.length !== uniqueLabels.size) {
    return "Checklist items must be unique.";
  }

  return null;
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function exportTasksAsCsv(tasks: TodoTaskRow[]) {
  const header = [
    "Title",
    "Status",
    "Due date",
    "Reminder",
    "Alert at",
    "Checklist progress",
    "Created by",
    "Updated at",
  ];
  const rows = tasks.map((task) => [
    task.title,
    task.status,
    task.dueDate ?? "",
    task.reminderEnabled ? "Yes" : "No",
    task.alertAt ?? "",
    task.progress.total > 0 ? `${task.progress.completed}/${task.progress.total}` : "",
    task.createdBy.name,
    task.updatedAt,
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => csvCell(String(cell))).join(","))
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `tasks-export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

async function parseApiError(response: Response) {
  const data = (await response.json().catch(() => null)) as {
    error?: string;
  } | null;
  return data?.error ?? "Something went wrong.";
}

function StatPill({
  label,
  tone,
}: {
  label: string;
  tone: "amber" | "indigo" | "emerald" | "slate";
}) {
  const toneClasses: Record<typeof tone, string> = {
    amber:
      "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    indigo:
      "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
    emerald:
      "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
    slate:
      "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700",
  };
  return (
    <div
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${toneClasses[tone]}`}
    >
      {label}
    </div>
  );
}

export function TodoClient({
  currentUserName,
  highlightedTaskId,
  initialTasks,
}: {
  currentUserName: string;
  highlightedTaskId?: string;
  initialTasks: TodoTaskRow[];
}) {
  const router = useRouter();
  const { success, error } = useNotifications();
  const [tasks, setTasks] = useState<TodoTaskRow[]>(initialTasks);
  const [filter, setFilter] = useState<TodoFilter>("ALL");
  const [reminderFilter, setReminderFilter] =
    useState<TodoReminderFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState<TodoDraft>(() => createEmptyDraft());
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [clockNow, setClockNow] = useState(() => Date.now());
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [isTaskFormOpen, setIsTaskFormOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = window.setInterval(() => setClockNow(Date.now()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!highlightedTaskId) return;
    const task = initialTasks.find((entry) => entry.id === highlightedTaskId);
    if (!task) return;
    startTransition(() => beginEdit(task));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightedTaskId, initialTasks]);

  useEffect(() => {
    if (!isTaskFormOpen) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeTaskForm();
    }
    document.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTaskFormOpen]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) => {
      if (filter === "PENDING" && task.status !== "PENDING") return false;
      if (filter === "COMPLETED" && task.status !== "COMPLETED") return false;
      if (
        filter === "UPCOMING_ALERTS"
        && !(
          task.status === "PENDING"
          && task.reminderEnabled
          && task.alertAt
          && new Date(task.alertAt).getTime() >= clockNow
        )
      ) {
        return false;
      }

      if (reminderFilter === "REMINDER_ON" && !task.reminderEnabled) return false;
      if (reminderFilter === "REMINDER_OFF" && task.reminderEnabled) return false;

      if (searchQuery.trim()) {
        const query = searchQuery.trim().toLowerCase();
        const haystack = [
          task.title,
          task.description,
          task.createdBy.name,
          ...task.subtasks.map((subtask) => subtask.label),
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(query)) return false;
      }

      return true;
    });
  }, [clockNow, filter, reminderFilter, searchQuery, tasks]);

  useEffect(() => {
    setPage(1);
  }, [filter, reminderFilter, searchQuery, rowsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredTasks.length / rowsPerPage));
  const currentPage = Math.min(page, totalPages);
  const paginatedTasks = useMemo(
    () =>
      filteredTasks.slice(
        (currentPage - 1) * rowsPerPage,
        currentPage * rowsPerPage,
      ),
    [filteredTasks, currentPage, rowsPerPage],
  );

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((task) => task.status === "COMPLETED").length;
    return {
      total,
      pending: tasks.filter((task) => task.status === "PENDING").length,
      completed,
      upcomingAlerts: tasks.filter(
        (task) =>
          task.status === "PENDING"
          && task.reminderEnabled
          && task.alertAt
          && new Date(task.alertAt).getTime() >= clockNow,
      ).length,
    };
  }, [clockNow, tasks]);

  function resetForm() {
    setDraft(createEmptyDraft());
    setEditingTaskId(null);
  }

  function openCreateTask() {
    resetForm();
    setIsTaskFormOpen(true);
  }

  function closeTaskForm() {
    resetForm();
    setIsTaskFormOpen(false);
  }

  function clearFilters() {
    setFilter("ALL");
    setReminderFilter("ALL");
    setSearchQuery("");
  }

  function beginEdit(task: TodoTaskRow) {
    setEditingTaskId(task.id);
    setDraft({
      title: task.title,
      description: task.description ?? "",
      dueDate: toDateInputValue(task.dueDate),
      reminderEnabled: task.reminderEnabled,
      alertAt: toDateTimeLocalValue(task.alertAt),
      status: task.status,
      subtasks:
        task.subtasks.length > 0
          ? task.subtasks.map((subtask) =>
              createDraftSubtask({
                id: subtask.id,
                label: subtask.label,
                completed: subtask.completed,
              }),
            )
          : [createDraftSubtask()],
    });
    setIsTaskFormOpen(true);
  }

  function updateDraftSubtask(
    localId: string,
    patch: Partial<TodoDraftSubtask>,
  ) {
    setDraft((current) => ({
      ...current,
      subtasks: current.subtasks.map((subtask) =>
        subtask.localId === localId ? { ...subtask, ...patch } : subtask,
      ),
    }));
  }

  function addDraftSubtask() {
    setDraft((current) => ({
      ...current,
      subtasks: [...current.subtasks, createDraftSubtask()],
    }));
  }

  function removeDraftSubtask(localId: string) {
    setDraft((current) => {
      const subtasks = current.subtasks.filter(
        (subtask) => subtask.localId !== localId,
      );
      return {
        ...current,
        subtasks: subtasks.length > 0 ? subtasks : [createDraftSubtask()],
      };
    });
  }

  async function saveTask() {
    const validationMessage = validateDraft(draft);
    if (validationMessage) {
      error("Validation failed", validationMessage);
      return;
    }

    setIsSaving(true);
    const response = await fetch(
      editingTaskId ? `/api/todos/${editingTaskId}` : "/api/todos",
      {
        method: editingTaskId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(normalizeDraft(draft)),
      },
    );

    if (!response.ok) {
      error("Unable to save task", await parseApiError(response));
      setIsSaving(false);
      return;
    }

    const task = (await response.json()) as TodoTaskRow;
    setTasks((current) => {
      const next = editingTaskId
        ? current.map((entry) => (entry.id === task.id ? task : entry))
        : [task, ...current];
      return next.sort(
        (left, right) =>
          new Date(right.createdAt).getTime()
          - new Date(left.createdAt).getTime(),
      );
    });
    success(editingTaskId ? "Task updated" : "Task created");
    resetForm();
    setIsTaskFormOpen(false);
    setIsSaving(false);
  }

  async function updateStatus(taskId: string, status: TodoStatus) {
    const response = await fetch(`/api/todos/${taskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "status", status }),
    });
    if (!response.ok) {
      error("Unable to update task", await parseApiError(response));
      return;
    }
    const updated = (await response.json()) as TodoTaskRow;
    setTasks((current) =>
      current.map((entry) => (entry.id === updated.id ? updated : entry)),
    );
    success(status === "COMPLETED" ? "Task completed" : "Task moved to pending");
  }

  async function toggleSubtask(subtaskId: string, completed: boolean) {
    const response = await fetch(`/api/todos/subtasks/${subtaskId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });
    if (!response.ok) {
      error("Unable to update checklist item", await parseApiError(response));
      return;
    }
    const updated = (await response.json()) as TodoTaskRow;
    setTasks((current) =>
      current.map((entry) => (entry.id === updated.id ? updated : entry)),
    );
    if (editingTaskId === updated.id) beginEdit(updated);
  }

  async function removeTask(taskId: string) {
    if (!window.confirm("Delete this task?")) return;
    const response = await fetch(`/api/todos/${taskId}`, { method: "DELETE" });
    if (!response.ok) {
      error("Unable to delete task", await parseApiError(response));
      return;
    }
    setTasks((current) => current.filter((entry) => entry.id !== taskId));
    if (editingTaskId === taskId) {
      resetForm();
      setIsTaskFormOpen(false);
    }
    success("Task deleted");
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-(--frappe-primary-soft) text-(--frappe-primary) flex items-center justify-center border border-(--frappe-primary-soft-border)">
              <ListChecks size={16} aria-hidden="true" />
            </div>
            <span className="text-[11px] font-bold tracking-wider uppercase text-(--frappe-primary-strong) font-mono">
              Personal work queue
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Tasks
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
            Review tasks, reminders, and checklists for{" "}
            <strong className="text-slate-700 dark:text-slate-300 font-medium">
              {currentUserName}
            </strong>
            .
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => exportTasksAsCsv(filteredTasks)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 shadow-xs transition-all"
          >
            <Download size={14} className="text-slate-500" aria-hidden="true" />
            Export log
          </button>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 shadow-xs transition-all"
          >
            <X size={14} className="text-slate-400" aria-hidden="true" />
            Clear filters
          </button>
          <button
            type="button"
            onClick={openCreateTask}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-(--frappe-primary) rounded-lg hover:bg-(--frappe-primary-hover) shadow-sm transition-all"
          >
            <Plus size={14} aria-hidden="true" />
            Create task
          </button>
        </div>
      </section>

      {/* Filter panel */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Filter task history
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Use one or more fields to narrow your personal task stream.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-3 space-y-1.5">
            <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
              Status
            </label>
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value as TodoFilter)}
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg py-2 px-3 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
            >
              {FILTER_OPTIONS.map((option) => (
                <option value={option.value} key={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3 space-y-1.5">
            <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
              Reminder
            </label>
            <select
              value={reminderFilter}
              onChange={(event) =>
                setReminderFilter(event.target.value as TodoReminderFilter)}
              className="w-full text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg py-2 px-3 text-slate-800 dark:text-slate-200 focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
            >
              <option value="ALL">All tasks</option>
              <option value="REMINDER_ON">Reminder enabled</option>
              <option value="REMINDER_OFF">No reminder</option>
            </select>
          </div>
          <div className="md:col-span-6 space-y-1.5">
            <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
              Search
            </label>
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search titles, notes, or checklist items"
              className="w-full py-2 px-3 text-xs bg-slate-50 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
            />
          </div>
        </div>
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium mr-1">
            Quick views:
          </span>
          {FILTER_OPTIONS.map((option) => {
            const count =
              option.value === "ALL"
                ? stats.total
                : option.value === "PENDING"
                  ? stats.pending
                  : option.value === "COMPLETED"
                    ? stats.completed
                    : stats.upcomingAlerts;
            const isActive = filter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                className={`px-2.5 py-1 text-xs rounded-full font-medium border transition-colors ${
                  isActive
                    ? "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)"
                    : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {option.label} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* Stream header strip */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div>
          <span className="text-xs uppercase tracking-wider font-semibold text-slate-400 dark:text-slate-500">
            Task stream
          </span>
          <p className="text-base font-bold text-slate-900 dark:text-slate-100 leading-tight">
            {filteredTasks.length} result{filteredTasks.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatPill label={`${stats.pending} pending`} tone="amber" />
          <StatPill label={`${stats.completed} completed`} tone="emerald" />
          <StatPill label={`${stats.upcomingAlerts} alerts`} tone="indigo" />
        </div>
      </section>

      {/* Task list */}
      {filteredTasks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-10 shadow-xs flex flex-col items-center justify-center text-center">
          <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-2">
            <CheckCircle2 size={20} className="text-emerald-500" />
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            No tasks match this view
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
            Change the filter or create a task to start your personal work queue.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {paginatedTasks.map((task) => {
            const isExpanded = expandedTaskId === task.id;
            const isHighlighted = highlightedTaskId === task.id;
            const progressLabel =
              task.progress.total > 0
                ? `${task.progress.completed}/${task.progress.total} checklist items done`
                : "No checklist";

            return (
              <Fragment key={task.id}>
                <div
                  className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 transition-all duration-200 ${
                    isHighlighted
                      ? "border-(--frappe-primary-soft-border) ring-2 ring-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) shadow-[inset_4px_0_0_var(--frappe-primary)]"
                      : "border-slate-200/90 dark:border-slate-800 shadow-xs hover:bg-(--frappe-primary-soft) hover:border-(--frappe-primary-soft-border) hover:shadow-[inset_4px_0_0_var(--frappe-primary)]"
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 border mt-0.5 ${
                          task.status === "COMPLETED"
                            ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900"
                            : "bg-(--frappe-primary-soft) text-(--frappe-primary) border-(--frappe-primary-soft-border)"
                        }`}
                      >
                        {task.status === "COMPLETED" ? (
                          <CheckCircle2 size={18} aria-hidden="true" />
                        ) : (
                          <BellRing size={18} aria-hidden="true" />
                        )}
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                              task.status === "COMPLETED"
                                ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                                : "bg-amber-100/70 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200/60 dark:border-amber-800"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                                task.status === "COMPLETED" ? "bg-emerald-500" : "bg-amber-500"
                              }`}
                            />
                            {task.status === "COMPLETED" ? "Completed" : "Pending"}
                          </span>
                          {task.reminderEnabled ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border border-(--frappe-primary-soft-border)">
                              Reminder on
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                              No reminder
                            </span>
                          )}
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                            {progressLabel}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                          {task.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {task.description || "No task notes added."}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400 dark:text-slate-500 pt-1 font-mono">
                          <span className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                            <CalendarClock size={12} aria-hidden="true" />
                            Due {formatDate(task.dueDate)}
                          </span>
                          <span>Created {formatDateTime(task.createdAt)}</span>
                          <span>Updated {formatDateTime(task.updatedAt)}</span>
                          <span className="text-slate-500 dark:text-slate-400 font-medium">
                            {task.createdBy.name}
                          </span>
                        </div>
                        {task.progress.total > 0 ? (
                          <div className="pt-1 max-w-xs">
                            <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-(--frappe-primary) transition-all"
                                style={{ width: `${task.progress.percent}%` }}
                              />
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-end lg:self-center flex-shrink-0 pt-3 lg:pt-0">
                      <button
                        type="button"
                        onClick={() =>
                          task.linkUrl
                            ? router.push(task.linkUrl)
                            : setExpandedTaskId(isExpanded ? null : task.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs"
                      >
                        <ExternalLink size={14} className="text-slate-500" aria-hidden="true" />
                        {task.linkUrl ? "View details" : isExpanded ? "Hide details" : "View details"}
                      </button>
                      <button
                        type="button"
                        onClick={() => beginEdit(task)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-xs"
                      >
                        <Pencil size={14} className="text-slate-500" aria-hidden="true" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void updateStatus(
                            task.id,
                            task.status === "COMPLETED" ? "PENDING" : "COMPLETED",
                          )}
                        className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-(--frappe-primary) rounded-lg hover:bg-(--frappe-primary-hover) transition-colors shadow-xs"
                      >
                        <CheckCircle2 size={14} aria-hidden="true" />
                        {task.status === "COMPLETED" ? "Reopen" : "Complete"}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete task"
                        onClick={() => void removeTask(task.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-transparent hover:border-rose-200 dark:hover:border-rose-900 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isExpanded ? (
                    <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {task.alertTriggeredAt ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            Alert sent
                          </span>
                        ) : null}
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          {formatDateTime(task.alertAt)}
                        </span>
                      </div>

                      {task.subtasks.length > 0 ? (
                        <div className="space-y-1.5">
                          {task.subtasks.map((subtask) => (
                            <label
                              key={subtask.id}
                              className="flex items-center gap-2.5 text-xs p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={subtask.completed}
                                onChange={(event) =>
                                  void toggleSubtask(subtask.id, event.target.checked)}
                                className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-(--frappe-primary) focus:ring-(--frappe-primary-soft-border)"
                              />
                              <span
                                className={
                                  subtask.completed
                                    ? "line-through text-slate-400 dark:text-slate-500"
                                    : "text-slate-700 dark:text-slate-300"
                                }
                              >
                                {subtask.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                          No checklist added.
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>
              </Fragment>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {filteredTasks.length > 0 ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 pb-2 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span>
              Showing{" "}
              <strong className="text-slate-900 dark:text-slate-100 font-semibold">
                {(currentPage - 1) * rowsPerPage + 1}
                –{Math.min(currentPage * rowsPerPage, filteredTasks.length)}
              </strong>{" "}
              of{" "}
              <strong className="text-slate-900 dark:text-slate-100 font-semibold">
                {filteredTasks.length}
              </strong>{" "}
              tasks
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <div className="flex items-center gap-2">
              <span>Rows per page:</span>
              <select
                value={rowsPerPage}
                onChange={(event) => setRowsPerPage(Number(event.target.value))}
                className="text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-slate-700 dark:text-slate-300 font-medium"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>
          <nav aria-label="Pagination" className="flex items-center gap-1">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 disabled:text-slate-300 dark:disabled:text-slate-600 disabled:cursor-not-allowed text-xs font-medium inline-flex items-center gap-1"
            >
              <ChevronLeft size={14} aria-hidden="true" />
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, index) => index + 1)
              .filter(
                (pageNumber) =>
                  pageNumber === 1
                  || pageNumber === totalPages
                  || Math.abs(pageNumber - currentPage) <= 1,
              )
              .reduce<number[]>((acc, pageNumber) => {
                if (acc.length > 0 && pageNumber - acc[acc.length - 1] > 1) acc.push(-1);
                acc.push(pageNumber);
                return acc;
              }, [])
              .map((pageNumber, index) =>
                pageNumber === -1 ? (
                  <span key={`gap-${index}`} className="px-1 text-slate-400 dark:text-slate-600 text-xs">
                    …
                  </span>
                ) : (
                  <button
                    key={pageNumber}
                    type="button"
                    onClick={() => setPage(pageNumber)}
                    className={`w-8 h-8 rounded-lg text-xs font-medium flex items-center justify-center transition-colors ${
                      pageNumber === currentPage
                        ? "bg-(--frappe-primary) text-white font-semibold"
                        : "hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {pageNumber}
                  </button>
                ),
              )}
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 disabled:text-slate-300 dark:disabled:text-slate-600 disabled:cursor-not-allowed text-xs font-medium inline-flex items-center gap-1"
            >
              Next
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </nav>
        </div>
      ) : null}

      {/* Create/edit task modal */}
      {isTaskFormOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-slate-900/40 dark:bg-slate-950/60 backdrop-blur-[2px]"
            onClick={closeTaskForm}
          />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xl"
          >
            <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <span className="text-[11px] font-bold tracking-wider uppercase text-(--frappe-primary-strong)">
                  {editingTaskId ? "Update task" : "New task"}
                </span>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {editingTaskId ? "Edit task" : "Create task"}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Build a standard task or a checklist with an optional scheduled reminder.
                </p>
              </div>
              <button
                type="button"
                onClick={closeTaskForm}
                aria-label="Close"
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  Task title <span className="text-rose-500">*</span>
                </label>
                <input
                  value={draft.title}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, title: event.target.value }))}
                  placeholder="Create a new task"
                  className="w-full py-2 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                  Notes
                </label>
                <textarea
                  rows={4}
                  value={draft.description}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, description: event.target.value }))}
                  placeholder="Add details, context, or links"
                  className="w-full py-2 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                    Due date
                  </label>
                  <input
                    type="date"
                    value={draft.dueDate}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, dueDate: event.target.value }))}
                    className="w-full py-2 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                    Status
                  </label>
                  <select
                    value={draft.status}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        status: event.target.value as TodoStatus,
                      }))}
                    className="w-full py-2 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                  >
                    <option value="PENDING">Pending</option>
                    <option value="COMPLETED">Completed</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between pt-2">
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Checklist
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Add smaller steps and track each one independently.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addDraftSubtask}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Plus size={13} aria-hidden="true" />
                    Add item
                  </button>
                </div>
                <div className="space-y-2">
                  {draft.subtasks.map((subtask, index) => (
                    <div key={subtask.localId} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={subtask.completed}
                        onChange={(event) =>
                          updateDraftSubtask(subtask.localId, {
                            completed: event.target.checked,
                          })}
                        className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-(--frappe-primary) focus:ring-(--frappe-primary-soft-border) shrink-0"
                      />
                      <input
                        value={subtask.label}
                        onChange={(event) =>
                          updateDraftSubtask(subtask.localId, {
                            label: event.target.value,
                          })}
                        placeholder={`Checklist item ${index + 1}`}
                        className="flex-1 py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => removeDraftSubtask(subtask.localId)}
                        aria-label={`Remove checklist item ${index + 1}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors shrink-0"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <label className="flex items-center gap-2.5 text-xs pt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.reminderEnabled}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        reminderEnabled: event.target.checked,
                        alertAt: event.target.checked ? current.alertAt : "",
                      }))}
                    className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 text-(--frappe-primary) focus:ring-(--frappe-primary-soft-border)"
                  />
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    Enable reminder
                  </span>
                </label>
                <div className="space-y-1.5">
                  <label className="block text-[10px] font-bold tracking-wider uppercase text-slate-500 dark:text-slate-400">
                    Alert date and time
                    {draft.reminderEnabled ? <span className="text-rose-500"> *</span> : null}
                  </label>
                  <input
                    type="datetime-local"
                    value={draft.alertAt}
                    disabled={!draft.reminderEnabled}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, alertAt: event.target.value }))}
                    className="w-full py-2 px-3 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors disabled:opacity-50"
                  />
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    Reminders are stored and shown once when triggered.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 rounded-b-2xl">
              <button
                type="button"
                onClick={closeTaskForm}
                disabled={isSaving}
                className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void saveTask()}
                disabled={isSaving}
                className="px-4 py-2 text-xs font-semibold text-white bg-(--frappe-primary) rounded-lg hover:bg-(--frappe-primary-hover) shadow-sm transition-colors disabled:opacity-60"
              >
                {isSaving ? "Saving…" : editingTaskId ? "Save changes" : "Create task"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
