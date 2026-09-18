import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { TicketDetailClient } from "./ticket-detail-client";
import { AlertTriangle, Ghost } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export const metadata = {
  title: "Ticket Details | CRM | Adarsh Shipping",
};

function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <AlertTriangle size={22} className="text-rose-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <Ghost size={22} className="text-slate-400 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

async function checkIsAdmin(userId: string): Promise<boolean> {
  const user = await db.user.findUnique({
    where: { id: userId },
    include: { roles: { include: { role: true } } },
  });
  const roles = user?.roles.map((r) => r.role.name) ?? [];
  return roles.some((r) => ["Admin", "HR", "Management", "Director"].includes(r));
}

export default async function TicketDetailPage({ params }: PageProps) {
  const session = await getSession();
  if (!session) redirect("/login");

  await requirePermission(session.user.id, "crm.access");
  const orgId = session.user.orgId;

  if (!orgId) {
    return <GuardState title="Configuration required" description="Organisation configuration is missing." />;
  }

  const { id: ticketId } = await params;

  // Fetch ticket details
  const ticket = await db.crmTicket.findUnique({
    where: { id: ticketId },
    include: {
      raisedBy: {
        select: {
          id: true,
          name: true,
          email: true,
          designation: true,
        },
      },
      assignee: {
        select: {
          id: true,
          name: true,
        },
      },
      comments: {
        orderBy: {
          createdAt: "asc",
        },
        include: {
          author: {
            select: {
              name: true,
              roles: {
                include: {
                  role: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!ticket) {
    return (
      <EmptyState
        title="Support case not found"
        description="The requested support case does not exist or is no longer available."
      />
    );
  }

  const isAdmin = await checkIsAdmin(session.user.id);

  // Security check: must be owner or admin/HR
  if (ticket.raisedById !== session.user.id && !isAdmin) {
    return (
      <GuardState title="Access restricted" description="You do not have permission to view this support case." />
    );
  }

  // If admin, fetch potential assignees
  const admins = isAdmin
    ? await db.user.findMany({
        where: {
          active: true,
          orgId,
          roles: {
            some: {
              role: {
                name: { in: ["Admin", "HR", "Management", "Director"] },
              },
            },
          },
        },
        select: {
          id: true,
          name: true,
        },
        orderBy: {
          name: "asc",
        },
      })
    : [];

  return (
    <div className="space-y-6">
      <TicketDetailClient
        initialTicket={ticket}
        admins={admins}
        isAdmin={isAdmin}
        currentUserId={session.user.id}
      />
    </div>
  );
}
