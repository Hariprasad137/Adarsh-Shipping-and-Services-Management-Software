import React from "react";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { AlertTriangle } from "lucide-react";
import { EnquiryDetailClient } from "./enquiry-detail-client";
import { loadEnquiryDetailPageData } from "@/modules/crm/services/enquiry-detail-page.service";

interface EnquiryDetailPageProps {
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

export default async function EnquiryDetailPage({ params }: EnquiryDetailPageProps) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context." />;
  }

  // Permission check
  try {
    await requirePermission(session.user.id, "crm.lead.read");
  } catch {
    return <GuardState title="Access restricted" description="You do not have permission to view CRM enquiries." />;
  }

  const { id } = await params;
  const detailData = await loadEnquiryDetailPageData({
    orgId,
    userId: session.user.id,
    leadId: id,
  });
  if (!detailData) notFound();
  const { lead } = detailData;

  if (lead.status !== "INTERESTED" && lead.status !== "FOLLOW_UP") {
    redirect(`/crm/leads/${id}`);
  }

  return (
    <EnquiryDetailClient
      {...detailData}
      currentUserId={session.user.id}
      backHref="/crm/enquiries"
      backLabel="Back to Enquiries"
    />
  );
}
