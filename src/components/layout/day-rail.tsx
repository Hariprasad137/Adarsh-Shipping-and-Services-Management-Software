"use client";

import {
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Coffee,
  ListChecks,
  LogIn,
  LogOut,
  Play,
  Plus,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type AttendanceStatus = "YET_TO_CHECK_IN" | "CHECKED_IN" | "ON_BREAK" | "CHECKED_OUT";
type PunchAction = "CHECK_IN" | "CHECK_OUT" | "START_BREAK" | "RESUME_WORK";

type RailProfile = {
  name: string;
  attendanceStatus: AttendanceStatus;
  totalInTime: string;
};

type RailTodo = {
  id: string;
  title: string;
  dueDate: string | null;
  status: "PENDING" | "COMPLETED";
  createdAt: string;
};

type RailNotification = {
  id: string;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
};

const EDGE_HOTZONE_PX = 28;
const PANEL_WIDTH_PX = 384;

const punchCopy: Record<
  AttendanceStatus,
  { label: string; detail: string; action: PunchAction; actionLabel: string; icon: typeof LogIn }
> = {
  YET_TO_CHECK_IN: {
    label: "Not checked in",
    detail: "Start your workday to begin tracking.",
    action: "CHECK_IN",
    actionLabel: "Check in",
    icon: LogIn,
  },
  CHECKED_IN: {
    label: "On the clock",
    detail: "Attendance is active.",
    action: "START_BREAK",
    actionLabel: "Start break",
    icon: Coffee,
  },
  ON_BREAK: {
    label: "On break",
    detail: "Resume when you're ready.",
    action: "RESUME_WORK",
    actionLabel: "Resume work",
    icon: Play,
  },
  CHECKED_OUT: {
    label: "Day complete",
    detail: "Attendance recorded for today.",
    action: "CHECK_IN",
    actionLabel: "Check in",
    icon: LogIn,
  },
};

function toDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function buildMonthGrid(monthAnchor: Date) {
  const year = monthAnchor.getFullYear();
  const month = monthAnchor.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay();
  const gridStart = new Date(year, month, 1 - startOffset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    return date;
  });
}

function formatRelativeTime(value: string) {
  const diffMs = Date.now() - new Date(value).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

function MiniCalendar({
  selectedDate,
  onSelectDate,
}: {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
}) {
  const [monthAnchor, setMonthAnchor] = useState(() => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
  const today = useMemo(() => new Date(), []);
  const todayKey = toDateKey(today);
  const selectedKey = toDateKey(selectedDate);
  const days = useMemo(() => buildMonthGrid(monthAnchor), [monthAnchor]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-3.5 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
          {monthAnchor.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setMonthAnchor((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonthAnchor((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {["S", "M", "T", "W", "T", "F", "S"].map((label, index) => (
          <span key={`${label}-${index}`} className="text-xs font-medium text-slate-400 dark:text-slate-500 py-1">
            {label}
          </span>
        ))}
        {days.map((date) => {
          const inMonth = date.getMonth() === monthAnchor.getMonth();
          const key = toDateKey(date);
          const isToday = key === todayKey;
          const isSelected = key === selectedKey;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDate(date)}
              className={cn(
                "aspect-square rounded-lg text-xs font-medium transition-colors flex items-center justify-center",
                !inMonth && "text-slate-300 dark:text-slate-700",
                inMonth && !isToday && !isSelected && "text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800",
                isToday && !isSelected && "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) font-bold border border-(--frappe-primary-soft-border)",
                isSelected && "bg-(--frappe-primary) text-(--frappe-primary-foreground) font-bold shadow-xs",
              )}
            >
              {date.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PunchWidget({ onPunched }: { onPunched: () => void }) {
  const [profile, setProfile] = useState<RailProfile | null>(null);
  const [busy, setBusy] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const res = await fetch("/api/hrms/me", { cache: "no-store" });
      const payload = await res.json();
      if (payload?.ok && payload.data) {
        setProfile({
          name: payload.data.user?.name ?? "",
          attendanceStatus: payload.data.attendanceStatus,
          totalInTime: payload.data.totalInTime,
        });
      }
    } catch {
      // ignore — widget stays in its last known state
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  async function handlePunch(action: PunchAction) {
    setBusy(true);
    try {
      const res = await fetch("/api/hrms/attendance/punch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error("Punch failed");
      await loadProfile();
      onPunched();
    } catch {
      // surfaced via the global notification toaster on the dashboard already
    } finally {
      setBusy(false);
    }
  }

  const copy = profile ? punchCopy[profile.attendanceStatus] : null;
  const Icon = copy?.icon ?? LogIn;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">Attendance</span>
        <span className="p-1.5 rounded-md bg-(--frappe-primary-soft) text-(--frappe-primary)">
          <Icon size={16} />
        </span>
      </div>
      <div className="mt-3">
        <span className="text-lg font-bold text-slate-900 dark:text-white">{copy?.label ?? "Loading…"}</span>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{copy?.detail ?? "Fetching your current status."}</p>
      </div>
      {profile?.attendanceStatus === "CHECKED_IN" ? (
        <p className="mt-2 font-mono text-sm text-slate-400 dark:text-slate-500">{profile.totalInTime} logged today</p>
      ) : null}
      <div className="mt-4 flex items-center gap-2">
        <button
          type="button"
          disabled={busy || !copy}
          onClick={() => copy && handlePunch(copy.action)}
          className="flex-1 flex items-center justify-center gap-2 py-2 px-3 text-sm font-medium text-(--frappe-primary-foreground) bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) disabled:opacity-60 rounded-lg shadow-sm transition"
        >
          <Icon size={14} />
          {copy?.actionLabel ?? "Check in"}
        </button>
        {profile?.attendanceStatus === "CHECKED_IN" || profile?.attendanceStatus === "ON_BREAK" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => handlePunch("CHECK_OUT")}
            className="flex items-center justify-center gap-1.5 py-2 px-3 text-sm font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-60 rounded-lg transition"
          >
            <LogOut size={14} />
            Check out
          </button>
        ) : null}
      </div>
    </div>
  );
}

function QuickTodo({ selectedDate }: { selectedDate: Date }) {
  const [tasks, setTasks] = useState<RailTodo[] | null>(null);
  const [draft, setDraft] = useState("");
  const [creating, setCreating] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      const res = await fetch("/api/todos?filter=PENDING", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data)) setTasks(data);
    } catch {
      // keep last known list
    }
  }, []);

  useEffect(() => {
    void loadTasks();
  }, [loadTasks]);

  async function handleCreate() {
    const title = draft.trim();
    if (!title) return;
    setCreating(true);
    try {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, dueDate: toDateKey(selectedDate) }),
      });
      if (res.ok) {
        setDraft("");
        await loadTasks();
      }
    } finally {
      setCreating(false);
    }
  }

  const selectedKey = toDateKey(selectedDate);
  const activeTask = useMemo(() => {
    if (!tasks || tasks.length === 0) return null;
    const onSelectedDate = tasks.find((task) => task.dueDate && toDateKey(new Date(task.dueDate)) === selectedKey);
    if (onSelectedDate) return onSelectedDate;
    return [...tasks].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )[0];
  }, [tasks, selectedKey]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">To-do</span>
        <ListChecks size={16} className="text-slate-400 dark:text-slate-500" />
      </div>

      <div className="flex items-center gap-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void handleCreate();
          }}
          placeholder="Quick add a task…"
          className="flex-1 py-1.5 px-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
        />
        <button
          type="button"
          disabled={creating || !draft.trim()}
          onClick={() => void handleCreate()}
          aria-label="Add task"
          className="p-1.5 rounded-lg bg-(--frappe-primary) text-(--frappe-primary-foreground) hover:bg-(--frappe-primary-hover) disabled:opacity-50 transition"
        >
          <Plus size={14} />
        </button>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
        {activeTask ? (
          <div className="flex items-start gap-2">
            <span className="mt-0.5 w-4 h-4 rounded-full border-2 border-(--frappe-primary-soft-border) shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{activeTask.title}</p>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
                {activeTask.dueDate ? `Due ${new Date(activeTask.dueDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}` : "No due date"}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400 dark:text-slate-500">Nothing active for this date.</p>
        )}
      </div>
    </div>
  );
}

function NotificationLog() {
  const [notifications, setNotifications] = useState<RailNotification[] | null>(null);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data)) setNotifications(data.slice(0, 8));
    } catch {
      // keep last known list
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  async function markRead(id: string) {
    setNotifications((current) =>
      current ? current.map((item) => (item.id === id ? { ...item, readAt: new Date().toISOString() } : item)) : current,
    );
    try {
      await fetch(`/api/notifications/${id}/read`, { method: "POST" });
    } catch {
      // best effort
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 shadow-xs">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold tracking-wider text-slate-500 dark:text-slate-400 uppercase">Notifications</span>
        <Bell size={16} className="text-slate-400 dark:text-slate-500" />
      </div>

      {notifications === null ? (
        <p className="text-xs text-slate-400 dark:text-slate-500">Loading…</p>
      ) : notifications.length === 0 ? (
        <p className="text-xs text-slate-400 dark:text-slate-500">You are all caught up.</p>
      ) : (
        <div className="space-y-1 max-h-72 overflow-y-auto -mx-1 pr-1">
          {notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => void markRead(item.id)}
              className="w-full flex items-start gap-2 text-left px-1 py-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
            >
              <span
                className={cn(
                  "mt-1.5 w-1.5 h-1.5 rounded-full shrink-0",
                  item.readAt ? "bg-slate-300 dark:bg-slate-700" : "bg-(--frappe-primary)",
                )}
              />
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm leading-tight truncate", item.readAt ? "text-slate-500 dark:text-slate-400 font-normal" : "text-slate-800 dark:text-slate-200 font-medium")}>
                  {item.title}
                </p>
                <span className="text-xs text-slate-400 dark:text-slate-500">{formatRelativeTime(item.createdAt)}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function DayRail() {
  const [open, setOpen] = useState(false);
  const [triggerVisible, setTriggerVisible] = useState(false);
  const [triggerY, setTriggerY] = useState(0);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const hideTimerRef = useRef<number | null>(null);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const scheduleHide = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => setTriggerVisible(false), 250);
  }, [clearHideTimer]);

  useEffect(() => {
    if (open) {
      setTriggerVisible(false);
      return;
    }

    function handlePointerMove(event: PointerEvent) {
      const distanceFromEdge = window.innerWidth - event.clientX;
      if (distanceFromEdge <= EDGE_HOTZONE_PX) {
        clearHideTimer();
        setTriggerY(event.clientY);
        setTriggerVisible(true);
      } else if (distanceFromEdge > EDGE_HOTZONE_PX + 56) {
        scheduleHide();
      }
    }

    window.addEventListener("pointermove", handlePointerMove);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      clearHideTimer();
    };
  }, [open, clearHideTimer, scheduleHide]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const clampedTriggerTop = Math.min(Math.max(triggerY, 32), typeof window !== "undefined" ? window.innerHeight - 32 : triggerY);

  return (
    <>
      {!open && triggerVisible ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          onMouseEnter={clearHideTimer}
          onMouseLeave={scheduleHide}
          aria-label="Open day rail"
          style={{ top: clampedTriggerTop }}
          className="fixed right-0 -translate-y-1/2 z-60 flex items-center gap-1.5 pl-3 pr-2 py-2 rounded-l-xl bg-(--frappe-primary) text-(--frappe-primary-foreground) shadow-lg hover:pr-3 transition-all"
        >
          <CalendarDays size={16} />
        </button>
      ) : null}

      {open ? (
        <div
          role="dialog"
          aria-label="Day rail"
          style={{ width: PANEL_WIDTH_PX }}
          className="fixed top-0 right-0 h-full max-w-[92vw] bg-slate-50 dark:bg-slate-950 border-l border-slate-200 dark:border-slate-800 shadow-2xl z-60 flex flex-col"
        >
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">Day rail</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close day rail"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              <X size={16} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <PunchWidget onPunched={() => {}} />
            <MiniCalendar selectedDate={selectedDate} onSelectDate={setSelectedDate} />
            <QuickTodo selectedDate={selectedDate} />
            <NotificationLog />
          </div>
        </div>
      ) : null}
    </>
  );
}
