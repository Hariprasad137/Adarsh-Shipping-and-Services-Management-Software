"use client";

import Link from "next/link";
import { useState, useTransition, FormEvent } from "react";
import { toast } from "@/modules/notifications/client";
import { addTicketCommentAction, updateTicketStatusAction, assignTicketAction } from "../actions";
import { MessageSquare, User, Calendar, ArrowLeft, Send, Shield, Info, Clock } from "lucide-react";

type Comment = {
  id: string;
  message: string;
  createdAt: Date | string;
  author: {
    name: string;
    roles: { role: { name: string } }[];
  };
};

type Ticket = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  createdAt: Date | string;
  raisedBy: { id: string; name: string; email: string; designation?: string | null };
  assignee?: { id: string; name: string } | null;
  comments: Comment[];
};

const STATUS_COLORS: Record<string, string> = {
  OPEN: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border border-(--frappe-primary-soft-border)",
  IN_PROGRESS: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800",
  RESOLVED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800",
  CLOSED: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/90 dark:border-slate-800",
};

const PRIORITY_COLORS: Record<string, string> = {
  LOW: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
  MEDIUM: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800",
  HIGH: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800",
  URGENT: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800",
};

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const inputClass =
  "w-full rounded-lg border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-(--frappe-primary)";
const fieldLabelClass = "text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400";

interface TicketDetailClientProps {
  initialTicket: Ticket;
  admins: { id: string; name: string }[];
  isAdmin: boolean;
  currentUserId: string;
}

export function TicketDetailClient({
  initialTicket,
  admins,
  isAdmin,
  currentUserId,
}: TicketDetailClientProps) {
  const [ticket, setTicket] = useState<Ticket>(initialTicket);
  const [replyMessage, setReplyMessage] = useState("");
  const [commentPending, startCommentTransition] = useTransition();
  const [statusPending, startStatusTransition] = useTransition();
  const [assignPending, startAssignTransition] = useTransition();

  // Submit comment
  function handleCommentSubmit(e: FormEvent) {
    e.preventDefault();
    if (!replyMessage.trim()) return;

    startCommentTransition(async () => {
      const formData = new FormData();
      formData.append("ticketId", ticket.id);
      formData.append("message", replyMessage.trim());

      const res = await addTicketCommentAction(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Comment added successfully");
      setReplyMessage("");
      // Real time updates via reloading/refreshing details would happen naturally,
      // but let's append it to local state for instant UX
      const newComment: Comment = {
        id: Math.random().toString(),
        message: replyMessage.trim(),
        createdAt: new Date().toISOString(),
        author: {
          name: "You",
          roles: isAdmin ? [{ role: { name: "Admin" } }] : [],
        },
      };
      setTicket((prev) => ({
        ...prev,
        comments: [...prev.comments, newComment],
      }));
    });
  }

  // Update Status
  function handleStatusChange(newStatus: string) {
    startStatusTransition(async () => {
      const formData = new FormData();
      formData.append("ticketId", ticket.id);
      formData.append("status", newStatus);

      const res = await updateTicketStatusAction(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Status updated to ${newStatus.replace("_", " ")}`);
      setTicket((prev) => ({ ...prev, status: newStatus }));
    });
  }

  // Update Assignee
  function handleAssigneeChange(newAssigneeId: string) {
    startAssignTransition(async () => {
      const formData = new FormData();
      formData.append("ticketId", ticket.id);
      formData.append("assigneeId", newAssigneeId);

      const res = await assignTicketAction(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(newAssigneeId ? "Ticket assigned successfully" : "Assignee cleared");
      const assignedUser = admins.find((u) => u.id === newAssigneeId) || null;
      setTicket((prev) => ({
        ...prev,
        assignee: assignedUser ? { id: assignedUser.id, name: assignedUser.name } : null,
        status: newAssigneeId ? "IN_PROGRESS" : "OPEN",
      }));
    });
  }

  return (
    <div className="space-y-4">
      {/* Back button */}
      <Link
        href="/crm/tickets"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
      >
        <ArrowLeft className="size-4" /> Back to Support Tickets
      </Link>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Thread and comments column (Left) */}
        <div className="lg:col-span-2 space-y-4">
          <div className={`${cardClass} p-5 space-y-4`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">{ticket.category}</span>
                <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mt-0.5">{ticket.title}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${PRIORITY_COLORS[ticket.priority]}`}>
                  {ticket.priority}
                </span>
                <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${STATUS_COLORS[ticket.status]}`}>
                  {ticket.status.replace("_", " ")}
                </span>
              </div>
            </div>

            <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <p className="text-sm text-slate-500 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
                {ticket.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-semibold border-t border-slate-200/90 dark:border-slate-800 pt-4">
              <span className="flex items-center gap-1">
                <User className="size-3.5" />
                Raised by: <strong className="text-slate-800 dark:text-slate-100">{ticket.raisedBy.name}</strong>
                {ticket.raisedBy.designation && ` (${ticket.raisedBy.designation})`}
              </span>
              <span className="flex items-center gap-1" suppressHydrationWarning>
                <Calendar className="size-3.5" />
                Opened: {new Date(ticket.createdAt).toLocaleString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          </div>

          {/* Conversation card */}
          <div className={cardClass}>
            <div className="p-5 border-b border-slate-200/90 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <MessageSquare className="size-4 text-(--frappe-primary)" /> Conversation Thread
              </h3>
            </div>
            <div>
              {ticket.comments.length === 0 ? (
                <div className="text-center text-slate-500 dark:text-slate-400 py-12 text-sm font-medium">
                  No replies on this ticket yet.
                </div>
              ) : (
                <div className="p-5 space-y-4 max-h-125 overflow-y-auto">
                  {ticket.comments.map((comment, index) => {
                    const authorRoles = comment.author.roles?.map((r) => r.role?.name) || [];
                    const isAdminComment = authorRoles.some((role) =>
                      ["Admin", "HR", "Management", "Director"].includes(role)
                    ) || comment.author.name === "You" && isAdmin;

                    return (
                      <div
                        key={comment.id}
                        className={`${index > 0 ? "pt-4 border-t border-slate-100 dark:border-slate-800" : ""} flex flex-col gap-1.5`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                              {comment.author.name}
                            </span>
                            {isAdminComment && (
                              <span className="inline-flex items-center gap-1 rounded bg-(--frappe-primary-soft) px-1.5 py-0.5 text-[9px] font-bold text-(--frappe-primary-strong)">
                                <Shield className="size-2.5" /> Support Team
                              </span>
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold" suppressHydrationWarning>
                            {new Date(comment.createdAt).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-3 rounded-lg border border-slate-200/80 dark:border-slate-800">
                          {comment.message}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Reply submission */}
              {ticket.status !== "CLOSED" ? (
                <form onSubmit={handleCommentSubmit} className="border-t border-slate-200/90 dark:border-slate-800 p-5 space-y-3">
                  <div className="space-y-1.5">
                    <label className={fieldLabelClass}>Add Reply</label>
                    <textarea
                      value={replyMessage}
                      onChange={(e) => setReplyMessage(e.target.value)}
                      rows={3}
                      placeholder="Type your response here..."
                      className={`${inputClass} resize-none`}
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={commentPending || !replyMessage.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-(--frappe-primary) hover:bg-(--frappe-primary-hover) px-4 py-2 text-sm font-semibold text-white shadow-sm disabled:opacity-50"
                    >
                      {commentPending ? "Sending..." : "Send Reply"} <Send className="size-3.5" />
                    </button>
                  </div>
                </form>
              ) : (
                <div className="border-t border-slate-200/90 dark:border-slate-800 p-5 bg-slate-50 dark:bg-slate-800/40 text-center text-slate-500 dark:text-slate-400 text-xs font-semibold flex items-center justify-center gap-1.5">
                  <Info className="size-4" /> This ticket is closed. No further replies can be added.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Management tools column (Right) */}
        <div className="space-y-4">
          <div className={cardClass}>
            <div className="p-5 border-b border-slate-200/90 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <Clock className="size-4 text-(--frappe-primary)" /> Ticket Status &amp; Metadata
              </h3>
            </div>
            <div className="p-5 space-y-4">
              {isAdmin ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className={fieldLabelClass}>Ticket Status</label>
                    <select
                      value={ticket.status}
                      onChange={(e) => handleStatusChange(e.target.value)}
                      disabled={statusPending}
                      className={inputClass}
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="CLOSED">Closed</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className={fieldLabelClass}>Assign Ticket To</label>
                    <select
                      value={ticket.assignee?.id || ""}
                      onChange={(e) => handleAssigneeChange(e.target.value)}
                      disabled={assignPending}
                      className={inputClass}
                    >
                      <option value="">Unassigned</option>
                      {admins.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Status
                    </span>
                    <span className={`inline-flex w-fit text-xs px-2.5 py-0.5 rounded-full border font-bold uppercase ${STATUS_COLORS[ticket.status]}`}>
                      {ticket.status.replace("_", " ")}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Assigned Agent
                    </span>
                    <span className="text-sm font-bold text-slate-600 dark:text-slate-300">
                      {ticket.assignee ? ticket.assignee.name : "Unassigned"}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
