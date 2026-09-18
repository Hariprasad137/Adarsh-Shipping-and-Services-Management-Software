import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { redirect } from "next/navigation";
import { TicketForm } from "../ticket-form";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Raise Support Ticket | CRM | Adarsh Shipping",
};

export default async function RaiseTicketPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  await requirePermission(session.user.id, "crm.access");

  return (
    <div className="space-y-4">
      <Link
        href="/crm/tickets"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
      >
        <ArrowLeft className="size-4" /> Back to Support Tickets
      </Link>

      <TicketForm defaultOpen={true} />
    </div>
  );
}
