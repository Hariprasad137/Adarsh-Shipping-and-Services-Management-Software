import React from "react";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { db } from "@/lib/db";
import { getDeal, getNotes, getAttachments, listActivities, getTimelineEvents } from "@/modules/crm/service";
import { DealDetailWrapper } from "./deal-detail-wrapper";
import { AlertTriangle } from "lucide-react";
interface DealDetailPageProps {
  params: Promise<{ id: string }>;
}


function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <AlertTriangle size={22} className="text-rose-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

export default async function DealDetailPage({ params }: DealDetailPageProps) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context." />;
  }

  // Permission check
  try {
    await requirePermission(session.user.id, "crm.deal.manage");
  } catch (e) {
    return <GuardState title="Access restricted" description="You do not have permission to view CRM deals." />;
  }

  const { id } = await params;

  // Fetch deal, related list items, and linked sales invoice in parallel
  const [deal, notes, attachments, activities, timeline, invoice] = await Promise.all([
    getDeal(orgId, id),
    getNotes(orgId, "DEAL", id),
    getAttachments(orgId, "DEAL", id),
    listActivities(orgId, { relatedToType: "DEAL", relatedToId: id }),
    getTimelineEvents(orgId, "DEAL", id),
    db.salesInvoice.findFirst({ where: { orgId, crmDealId: id } }),
  ]);

  if (!deal) notFound();

  return (
    <DealDetailWrapper
      deal={deal}
      notes={notes}
      attachments={attachments}
      activities={activities}
      timeline={timeline}
      invoice={invoice}
    />
  );
}
