import React from "react";
import { redirect, notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { getDeal } from "@/modules/crm/service";
import { DealForm } from "../../deal-form";
import { AlertTriangle } from "lucide-react";
interface EditDealPageProps {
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

export default async function EditDealPage({ params }: EditDealPageProps) {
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
    return <GuardState title="Access restricted" description="You do not have permission to edit deals." />;
  }

  const { id } = await params;
  const deal = await getDeal(orgId, id);
  if (!deal) notFound();

  // Fetch accounts, contacts, and employees in parallel
  const [accounts, contacts, employees] = await Promise.all([
    db.crmAccount.findMany({
      where: { orgId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
    db.crmContact.findMany({
      where: { orgId },
      select: { id: true, firstName: true, lastName: true },
      orderBy: { lastName: "asc" },
    }),
    db.user.findMany({
      where: { orgId },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const formattedContacts = contacts.map(c => ({
    id: c.id,
    name: `${c.firstName || ""} ${c.lastName}`.trim(),
  }));

  return (
    <div className="space-y-6">
      <DealForm initialData={deal} accounts={accounts} contacts={formattedContacts} employees={employees} />
    </div>
  );
}
