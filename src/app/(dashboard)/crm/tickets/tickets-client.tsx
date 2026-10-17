"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "@/modules/notifications/client";
import { updateTicketStatusAction, assignTicketAction } from "./actions";
import { MessageSquare, User, Calendar, ArrowRight, Shield } from "lucide-react";
import { ListPagination, paginate } from "@/components/data-display/list-pagination";

type UserBasic = {
  id: string;
  name: string;
  email: string;
  designation?: string | null;
};

type Ticket = {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  priority: string;
  createdAt: Date | string;
  raisedBy: UserBasic;
  assignee?: { id: string; name: string } | null;
  comments: { id: string }[];
};

const STATUS_COLORS: Record<string, string> = {
  OPEN: "bg-(--frappe-primary-soft) text-(--frappe-primary-strong) border-(--frappe-primary-soft-border)",
  IN_PROGRESS: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200/80 dark:border-amber-800",
  RESOLVED: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200/80 dark:border-emerald-800",
  CLOSED: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700",
};

const PRIORITY_COLORS: Record<string, string> = {
  LOW: "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400",
  MEDIUM: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  HIGH: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400",
  URGENT: "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800",
};

const PRIORITY_BORDER: Record<string, string> = {
  URGENT: "border-l-rose-500",
  HIGH: "border-l-orange-500",
  MEDIUM: "border-l-amber-500",
};

interface TicketsClientProps {
  initialTickets: Ticket[];
  admins: { id: string; name: string }[];
  currentUserId: string;
  isAdmin: boolean;
}

const fieldClass =
  "rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors";

export function TicketsClient({ initialTickets, admins, isAdmin }: TicketsClientProps) {
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [priorityFilter, setPriorityFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusPending, startStatusTransition] = useTransition();
  const [assignPending, startAssignTransition] = useTransition();
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(25);

  function handleStatusChange(ticketId: string, newStatus: string) {
    startStatusTransition(async () => {
      const formData = new FormData();
      formData.append("ticketId", ticketId);
      formData.append("status", newStatus);

      const res = await updateTicketStatusAction(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Ticket status updated to ${newStatus.replace("_", " ")}`);
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? { ...t, status: newStatus } : t)));
    });
  }

  function handleAssigneeChange(ticketId: string, newAssigneeId: string) {
    startAssignTransition(async () => {
      const formData = new FormData();
      formData.append("ticketId", ticketId);
      formData.append("assigneeId", newAssigneeId);

      const res = await assignTicketAction(formData);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(newAssigneeId ? "Ticket assigned successfully" : "Assignee cleared");
      const assignedUser = admins.find((u) => u.id === newAssigneeId) || null;
      setTickets((prev) =>
        prev.map((t) =>
          t.id === ticketId
            ? {
                ...t,
                assignee: assignedUser ? { id: assignedUser.id, name: assignedUser.name } : null,
                status: newAssigneeId ? "IN_PROGRESS" : "OPEN",
              }
            : t,
        ),
      );
    });
  }

  const filteredTickets = tickets.filter((ticket) => {
    const matchesStatus = statusFilter === "ALL" || ticket.status === statusFilter;
    const matchesPriority = priorityFilter === "ALL" || ticket.priority === priorityFilter;
    const matchesSearch =
      ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.raisedBy.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesPriority && matchesSearch;
  });

  const { totalPages, currentPage, paginated: paginatedTickets } = paginate(
    filteredTickets,
    page,
    rowsPerPage,
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4">
        <div className="flex-1 min-w-70">
          <input
            type="text"
            placeholder="Search tickets by title, category, description..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-4 py-2 text-sm text-slate-800 dark:text-slate-200 placeholder-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-(--frappe-primary-soft-border) focus:border-(--frappe-primary) transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-800 rounded-xl p-1 border border-slate-200 dark:border-slate-700">
            {["ALL", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((s) => {
              const count = s === "ALL" ? tickets.length : tickets.filter((t) => t.status === s).length;
              return (
                // eslint-disable-next-line no-restricted-syntax -- Stitch-driven rebuild, plain Tailwind control by design.
                <button
                  type="button"
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase transition-colors ${
                    statusFilter === s
                      ? "bg-(--frappe-primary) text-white"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  {s.replace("_", " ")} ({count})
                </button>
              );
            })}
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className={`${fieldClass} appearance-none font-semibold`}
          >
            <option value="ALL">All Priorities</option>
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
            <option value="URGENT">Urgent</option>
          </select>
        </div>
      </div>

      {filteredTickets.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs py-16 text-center text-slate-500 dark:text-slate-400 text-sm font-medium">
          No support tickets match the current filters.
        </div>
      ) : (
        <div className="space-y-3">
          {paginatedTickets.map((ticket) => (
            <div
              key={ticket.id}
              className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs border-l-4 transition-shadow hover:shadow-sm p-5 ${
                PRIORITY_BORDER[ticket.priority] || "border-l-slate-300 dark:border-l-slate-700"
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${PRIORITY_COLORS[ticket.priority]}`}>
                      {ticket.priority}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase ${STATUS_COLORS[ticket.status]}`}>
                      {ticket.status.replace("_", " ")}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                      {ticket.category}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">{ticket.title}</h3>

                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{ticket.description}</p>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
                    <span className="flex items-center gap-1">
                      <User size={14} />
                      Raised by: <span className="text-slate-700 dark:text-slate-300 font-semibold">{ticket.raisedBy.name}</span>
                      {ticket.raisedBy.designation && ` (${ticket.raisedBy.designation})`}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar size={14} />
                      <span suppressHydrationWarning>
                        {new Date(ticket.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </span>
                    {ticket.comments.length > 0 ? (
                      <span className="flex items-center gap-1 text-(--frappe-primary)">
                        <MessageSquare size={14} />
                        {ticket.comments.length} reply{ticket.comments.length > 1 ? "ies" : ""}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0 md:border-l md:border-slate-100 dark:md:border-slate-800 md:pl-5">
                  {isAdmin ? (
                    <div className="flex flex-col gap-2 min-w-35">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          Assignee
                        </label>
                        <select
                          value={ticket.assignee?.id || ""}
                          onChange={(e) => handleAssigneeChange(ticket.id, e.target.value)}
                          disabled={assignPending}
                          className={`${fieldClass} appearance-none w-full`}
                        >
                          <option value="">Unassigned</option>
                          {admins.map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          Status
                        </label>
                        <select
                          value={ticket.status}
                          onChange={(e) => handleStatusChange(ticket.id, e.target.value)}
                          disabled={statusPending}
                          className={`${fieldClass} appearance-none w-full`}
                        >
                          <option value="OPEN">Open</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="RESOLVED">Resolved</option>
                          <option value="CLOSED">Closed</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1 min-w-32 text-xs text-slate-500 dark:text-slate-400 font-medium">
                      <span className="flex items-center gap-1.5">
                        <Shield size={14} className="text-(--frappe-primary)" />
                        Assignee:
                      </span>
                      <span className="text-slate-700 dark:text-slate-300 font-semibold ml-5">
                        {ticket.assignee ? ticket.assignee.name : "Unassigned"}
                      </span>
                    </div>
                  )}

                  <Link
                    href={`/crm/tickets/${ticket.id}`}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs transition-colors"
                  >
                    View Thread <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
          <ListPagination
            page={currentPage}
            totalPages={totalPages}
            totalItems={filteredTickets.length}
            rowsPerPage={rowsPerPage}
            onPageChange={setPage}
            onRowsPerPageChange={(value) => {
              setRowsPerPage(value);
              setPage(1);
            }}
            itemLabel="tickets"
          />
        </div>
      )}
    </div>
  );
}
