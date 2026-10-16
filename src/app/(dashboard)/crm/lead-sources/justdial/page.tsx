import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import { getJustdialConfig } from "@/modules/crm/lead-source.service";
import { db } from "@/lib/db";
import { AlertTriangle } from "lucide-react";
import { JustdialForm } from "./justdial-form";

function GuardState({ title, description }: { title: string; description: string }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-10 flex flex-col items-center text-center">
      <AlertTriangle size={22} className="text-rose-500 mb-2" />
      <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{description}</p>
    </div>
  );
}

export default async function JustdialConfigPage() {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context." />;
  }

  // Permission Guard
  try {
    await requirePermission(session.user.id, "crm.leadSource.manage");
  } catch {
    return <GuardState title="Access restricted" description="You do not have permission to configure CRM Lead Sources." />;
  }

  // Fetch employees list
  const employees = await db.user.findMany({
    where: { orgId, active: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" }
  });

  // Roles the admin can point the sales/hot-lead pools at — whichever ones
  // they've named "Sales", "Customer Support", etc. Nothing here assumes a
  // fixed name.
  const roles = await db.role.findMany({
    where: { orgId },
    select: { id: true, name: true },
    orderBy: { name: "asc" }
  });

  const config = await getJustdialConfig(orgId);

  return (
    <div className="space-y-6">
      <JustdialForm initialConfig={config} employees={employees} roles={roles} />
    </div>
  );
}
