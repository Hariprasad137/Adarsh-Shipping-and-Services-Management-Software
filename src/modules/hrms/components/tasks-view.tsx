"use client";

import { WorkspaceDialogLayer } from "@/components/layout/workspace-dialog";
import { Input } from "@/components/ui/input";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";
import React, { useState, useEffect } from "react";
import {
  CheckSquare,
  Square,
  Plus,
  Loader2,
  Calendar,
  User,
  CheckCircle,
} from "lucide-react";
import { toast } from "@/modules/notifications/client";

type Task = {
  id: string;
  title: string;
  description?: string | null;
  status: "PENDING" | "COMPLETED";
  dueDate: string;
  assignee: { name: string };
};

type Colleague = { id: string; name: string };

const selectClass =
  "h-10 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)";

export function TasksView() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [colleagues, setColleagues] = useState<Colleague[]>([]);
  const [pendingPage, setPendingPage] = useState(1);
  const [pendingRowsPerPage, setPendingRowsPerPage] = useState(10);
  const [completedPage, setCompletedPage] = useState(1);
  const [completedRowsPerPage, setCompletedRowsPerPage] = useState(10);

  // Form fields
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [assigneeId, setAssigneeId] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/hrms/tasks");
      const json = await res.json();
      if (json.ok) {
        setTasks(json.data);
      }

      const colRes = await fetch("/api/hrms/employees");
      const colJson = await colRes.json();
      if (colJson.ok) {
        setColleagues(colJson.data);
        if (colJson.data.length > 0) setAssigneeId(colJson.data[0].id);
      }
    } catch {
      toast.error("Failed to load tasks");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/hrms/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create",
          title,
          description,
          dueDate,
          assigneeId,
          priority,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        toast.success("Task created and assigned successfully!");
        setTitle("");
        setDescription("");
        setDueDate("");
        setShowForm(false);
        fetchTasks();
      }
    } catch {
      toast.error("Failed to create task");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleTask = async (taskId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "PENDING" ? "COMPLETED" : "PENDING";
    try {
      const res = await fetch("/api/hrms/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "toggle",
          taskId,
          status: nextStatus,
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setTasks((prev) =>
          prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)),
        );
        toast.success(
          nextStatus === "COMPLETED"
            ? "Task completed!"
            : "Task marked pending",
        );
      }
    } catch {
      toast.error("Failed to update task status");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-slate-500 dark:text-slate-400">
        <Loader2 className="size-8 animate-spin text-(--frappe-primary)" />
        <p className="text-xs font-semibold tracking-wider">
          Syncing task checklist...
        </p>
      </div>
    );
  }

  const pendingTasks = tasks.filter((t) => t.status === "PENDING");
  const completedTasks = tasks.filter((t) => t.status === "COMPLETED");
  const pendingPaged = paginate(pendingTasks, pendingPage, pendingRowsPerPage);
  const completedPaged = paginate(completedTasks, completedPage, completedRowsPerPage);

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex size-12 items-center justify-center rounded-xl bg-(--frappe-primary-soft) text-(--frappe-primary)">
              <CheckSquare className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-(--frappe-primary-strong)">
                Assignment board
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Create tasks, assign owners, and monitor pending versus completed checklist work.
              </p>
            </div>
          </div>

          <button type="button" onClick={() => setShowForm(true)} className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60">
            <Plus className="size-4" />
            <span>Create Task</span>
          </button>
        </div>
      </div>

      <WorkspaceDialogLayer
        open={showForm}
        onClose={() => setShowForm(false)}
        size="wide"
      >
        <div className="p-6 space-y-5">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">Checklist task</p>
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mt-0.5">Create Checklist Task</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Add a new checklist item, assign the owner, and set the delivery expectation.
            </p>
          </div>

          <form onSubmit={handleCreateTask} className="space-y-5">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Task Title
              </label>
              <Input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                placeholder="e.g. Verify custom clearing clearance sheet"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Task Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Provide context and notes regarding checklist requirements."
                className="w-full resize-none rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border)"
              />
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Assignee
                </label>
                <select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  className={selectClass}
                >
                  {colleagues.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Due Date
                </label>
                <Input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as "LOW" | "MEDIUM" | "HIGH")}
                  className={selectClass}
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200/90 dark:border-slate-800 pt-4">
              <button type="button" onClick={() => setShowForm(false)} className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm rounded-xl transition-all">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="inline-flex items-center gap-1.5 py-2.5 px-4 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-sm rounded-xl shadow-lg shadow-primary/25 transition-all active:scale-[0.99] disabled:opacity-60">
                {submitting ? "Saving..." : "Create Task"}
              </button>
            </div>
          </form>
        </div>
      </WorkspaceDialogLayer>

      {/* Task Checklist grids */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Pending tasks */}
        <div className="space-y-3">
          <div className="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Pending Tasks ({pendingTasks.length})
          </div>
          {pendingTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              All tasks cleared!
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {pendingPaged.paginated.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start gap-3 border-b border-slate-100 dark:border-slate-800 px-4 py-4 transition-colors last:border-b-0 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTask(t.id, t.status)}
                    className="mt-0.5 text-(--frappe-primary) hover:opacity-70 transition-opacity"
                  >
                    <Square className="size-4.5" />
                  </button>

                  <div className="flex-1 space-y-2 min-w-0">
                    <div>
                      <p className="truncate text-sm font-medium leading-tight text-slate-800 dark:text-slate-100">
                        {t.title}
                      </p>
                      {t.description && (
                        <p className="mt-1 line-clamp-2 text-sm leading-normal text-slate-500 dark:text-slate-400">
                          {t.description}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800 pt-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <User className="size-3 text-slate-400" />
                        <span>Assignee: {t.assignee.name}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="size-3 text-slate-400" />
                        <span>
                          Due: {new Date(t.dueDate).toLocaleDateString()}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
          <ListPagination
            page={pendingPaged.currentPage}
            totalPages={pendingPaged.totalPages}
            totalItems={pendingTasks.length}
            rowsPerPage={pendingRowsPerPage}
            onPageChange={setPendingPage}
            onRowsPerPageChange={(value) => {
              setPendingRowsPerPage(value);
              setPendingPage(1);
            }}
            itemLabel="pending tasks"
          />
        </div>

        {/* Completed tasks */}
        <div className="space-y-3">
          <div className="px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Completed Tasks ({completedTasks.length})
          </div>
          {completedTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No completed tasks found in log.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {completedPaged.paginated.map((t) => (
                <div
                  key={t.id}
                  className="flex items-start gap-3 border-b border-slate-100 dark:border-slate-800 px-4 py-4 opacity-75 transition-colors last:border-b-0 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <button
                    type="button"
                    onClick={() => handleToggleTask(t.id, t.status)}
                    className="mt-0.5 text-emerald-600 dark:text-emerald-400 hover:opacity-70 transition-opacity"
                  >
                    <CheckCircle className="size-4.5" />
                  </button>

                  <div className="flex-1 space-y-1 min-w-0">
                    <p className="truncate text-sm font-medium leading-tight text-slate-500 dark:text-slate-400 line-through">
                      {t.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Assigned to: {t.assignee.name}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <ListPagination
            page={completedPaged.currentPage}
            totalPages={completedPaged.totalPages}
            totalItems={completedTasks.length}
            rowsPerPage={completedRowsPerPage}
            onPageChange={setCompletedPage}
            onRowsPerPageChange={(value) => {
              setCompletedRowsPerPage(value);
              setCompletedPage(1);
            }}
            itemLabel="completed tasks"
          />
        </div>
      </div>
    </div>
  );
}
