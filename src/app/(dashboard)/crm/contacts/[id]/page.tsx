import React from "react";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import {
  getContact,
  getNotes,
  getAttachments,
  listActivities,
  getTimelineEvents,
} from "@/modules/crm/service";
import { ContactDetailWrapper } from "./contact-detail-wrapper";
import { AlertTriangle } from "lucide-react";
interface ContactDetailPageProps {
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

export default async function ContactDetailPage({ params }: ContactDetailPageProps) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context." />;
  }

  // Permission check
  try {
    await requirePermission(session.user.id, "crm.contact.manage");
  } catch (e) {
    return <GuardState title="Access restricted" description="You do not have permission to view CRM contacts." />;
  }

  const { id } = await params;

  // Fetch contact and related items in parallel
  const [contact, notes, attachments, activities, timeline] = await Promise.all([
    getContact(orgId, id),
    getNotes(orgId, "CONTACT", id),
    getAttachments(orgId, "CONTACT", id),
    listActivities(orgId, { relatedToType: "CONTACT", relatedToId: id }),
    getTimelineEvents(orgId, "CONTACT", id),
  ]);

  if (!contact) notFound();

  return (
    <ContactDetailWrapper
      contact={contact}
      notes={notes}
      attachments={attachments}
      activities={activities}
      timeline={timeline}
    />
  );
}
