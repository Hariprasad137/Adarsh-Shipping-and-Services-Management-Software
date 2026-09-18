import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { AlertTriangle } from "lucide-react";
import { LeadForm } from "../../leads/lead-form";
import { listActiveLeadSources } from "@/modules/crm/lead-source.service";

function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <AlertTriangle size={22} className="text-rose-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

export default async function NewEnquiryPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context." />;
  }

  try {
    await requirePermission(session.user.id, "crm.lead.create");
  } catch {
    return <GuardState title="Access restricted" description="You do not have permission to create CRM enquiries." />;
  }

  const [employees, customers, leadSources] = await Promise.all([
    db.user.findMany({
      where: { orgId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.crmAccount.findMany({
      where: { orgId },
      select: { id: true, name: true, email: true, phone: true },
      orderBy: { name: "asc" },
    }),
    listActiveLeadSources(orgId),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs p-5">
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Capture a new enquiry directly from CRM and place it into the enquiries queue.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/crm/lead-sources"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200/90 dark:border-slate-800 px-4 py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 transition-colors hover:text-slate-800 dark:hover:text-slate-200"
          >
            Lead Sources
          </Link>
        </div>
      </div>

      <LeadForm
        employees={employees}
        customers={customers}
        leadSources={leadSources.map((source) => source.name)}
        mode="direct-enquiry"
      />
    </div>
  );
}
