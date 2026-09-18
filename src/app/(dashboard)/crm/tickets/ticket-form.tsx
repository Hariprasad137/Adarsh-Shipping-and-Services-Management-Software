"use client";

import { useState, useTransition } from "react";
import { toast } from "@/modules/notifications/client";
import { createTicketAction } from "./actions";
import { Plus, ChevronUp } from "lucide-react";

const CATEGORIES = [
  "Self-Assessment Form",
  "Reviewer / Rating",
  "Availability Confirmation",
  "Extension Request",
  "Notifications",
  "Login / Access",
  "Salary / Increment",
  "Technical Issue",
  "Other",
];

const PRIORITIES = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "URGENT", label: "Urgent" },
] as const;

const fieldClass =
  "w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors";

const labelClass = "text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500";

export function TicketForm({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH" | "URGENT">("MEDIUM");
  const [pending, startTransition] = useTransition();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (title.trim().length < 5) {
      toast.error("Title too short (min 5 chars)");
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      toast.error("Description too short (min 10 chars)");
      return;
    }
    if (!category) {
      toast.error("Select a category");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      formData.append("category", category);
      formData.append("priority", priority);

      const res = await createTicketAction(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Ticket submitted successfully", {
        description: "The support team has been notified.",
      });
      setTitle("");
      setDescription("");
      setCategory("");
      setPriority("MEDIUM");
      setOpen(false);
    });
  }

  if (!open) {
    return (
      // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-(--frappe-primary-soft-border) bg-(--frappe-primary-soft) text-(--frappe-primary-strong) hover:opacity-90 transition-opacity text-sm font-semibold shadow-xs"
      >
        <Plus size={16} /> Raise a support ticket
      </button>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs border-l-4 border-l-(--frappe-primary) p-5">
      <div className="flex items-center justify-between pb-3">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">New Support Ticket</h3>
        {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <ChevronUp size={16} />
        </button>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-1">
          <label className={labelClass}>Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Brief summary of the issue..."
            maxLength={200}
            className={fieldClass}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className={labelClass}>Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={`${fieldClass} appearance-none`}>
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className={labelClass}>Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as typeof priority)}
              className={`${fieldClass} appearance-none`}
            >
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1">
          <label className={labelClass}>Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Describe the issue in detail — what happened, what you expected, and steps to reproduce..."
            className={`${fieldClass} resize-none`}
          />
        </div>

        <div className="flex gap-3 pt-1">
          <button
            type="submit"
            disabled={pending}
            className="flex-1 py-2.5 bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) text-white font-semibold text-sm rounded-xl shadow-sm transition-colors disabled:opacity-60"
          >
            {pending ? "Submitting..." : "Submit Ticket"}
          </button>
          {/* eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design. */}
          <button
            type="button"
            onClick={() => setOpen(false)}
            disabled={pending}
            className="py-2.5 px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-sm rounded-xl transition-colors disabled:opacity-60"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
