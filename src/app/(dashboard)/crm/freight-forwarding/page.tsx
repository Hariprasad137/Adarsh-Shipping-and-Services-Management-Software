import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { AlertTriangle } from "lucide-react";
import {
  ServiceEnquiryQueue,
  type ServiceEnquiryQueueItem,
} from "@/modules/crm/components/service-enquiries/service-enquiry-queue";
import { listServiceEnquiries } from "@/modules/crm/services/service-enquiry-routing.service";

function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <AlertTriangle size={22} className="text-rose-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

export default async function CrmFreightForwardingQueuePage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context." />;
  }

  try {
    await requirePermission(session.user.id, "crm.lead.read");
  } catch {
    return <GuardState title="Access restricted" description="You do not have permission to view freight forwarding service enquiries." />;
  }

  const { search = "" } = await searchParams;
  const items = await listServiceEnquiries({
    orgId,
    serviceType: "FREIGHT_FORWARDING",
    search,
  });

  return (
    <ServiceEnquiryQueue
      items={items as unknown as ServiceEnquiryQueueItem[]}
      search={search}
      serviceLabel="Freight Forwarding"
      basePath="/crm/freight-forwarding"
    />
  );
}
