import React, { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { requirePermission } from "@/lib/rbac";
import {
  getAccount,
  getNotes,
  getAttachments,
  listActivities,
  getTimelineEvents,
  listInvoices,
  listAccounts,
} from "@/modules/crm/service";
import { AccountDetailWrapper } from "./account-detail-wrapper";
import { AlertTriangle } from "lucide-react";
interface AccountDetailPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ search?: string }>;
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

export default async function AccountDetailPage({ params, searchParams }: AccountDetailPageProps) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const orgId = session.user.orgId;
  if (!orgId) {
    return <GuardState title="Configuration required" description="Missing organisation context." />;
  }

  // Permission check
  try {
    await requirePermission(session.user.id, "crm.contact.manage");
  } catch {
    return <GuardState title="Access restricted" description="You do not have permission to view CRM accounts." />;
  }

  const { id } = await params;
  const awaitedSearchParams = await searchParams;
  const search = awaitedSearchParams.search || "";

  // Fetch account and related details in parallel, including the list of all accounts
  const [account, notes, attachments, activities, timeline, invoices, accounts] = await Promise.all([
    getAccount(orgId, id),
    getNotes(orgId, "ACCOUNT", id),
    getAttachments(orgId, "ACCOUNT", id),
    listActivities(orgId, { relatedToType: "ACCOUNT", relatedToId: id }),
    getTimelineEvents(orgId, "ACCOUNT", id),
    listInvoices(orgId, { customerId: id }),
    listAccounts(orgId, { search }),
  ]);

  if (!account) notFound();

  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-slate-500 dark:text-slate-400 animate-pulse">Loading Customer Profile...</div>}>
      <AccountDetailWrapper
        account={account}
        notes={notes}
        attachments={attachments}
        activities={activities}
        timeline={timeline}
        invoices={invoices}
        accounts={accounts as any}
        search={search}
      />
    </Suspense>
  );
}
