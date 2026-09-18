import Link from "next/link";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingCommunicationWorkspace } from "@/modules/accounting/phase9-workspaces";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";

function AccountingTable({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200/90 dark:border-slate-800">
      <table
        className={
          "w-full min-w-[720px] border-collapse text-sm " +
          "[&_thead_th]:bg-slate-50 [&_thead_th]:px-3 [&_thead_th]:py-2 [&_thead_th]:text-left [&_thead_th]:text-xs [&_thead_th]:font-medium [&_thead_th]:uppercase [&_thead_th]:tracking-wide [&_thead_th]:text-slate-500 " +
          "dark:[&_thead_th]:bg-slate-800/40 dark:[&_thead_th]:text-slate-400 " +
          "[&_tbody_td]:border-t [&_tbody_td]:border-slate-200/90 [&_tbody_td]:px-3 [&_tbody_td]:py-2.5 [&_tbody_td]:align-top [&_tbody_td]:text-slate-700 " +
          "dark:[&_tbody_td]:border-slate-800 dark:[&_tbody_td]:text-slate-300"
        }
      >
        {children}
      </table>
    </div>
  );
}

export default async function AccountingCommunicationsPage() {
  const { orgId } = await requireAccountingRouteAccess("/accounting/communications", [
    "accounting.reports.view",
    "accounting.audit.read",
    "accounting.settings.manage",
  ]);
  const workspace = await getAccountingCommunicationWorkspace(orgId);

  return (
    <div className="space-y-4">
      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
              Communications
            </p>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Portal and delivery operations
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {workspace.activePortalUsers} active portal users, {workspace.portalPublishedQuotations}{" "}
              live portal-published quotations, and {workspace.queuedAccountingEmails} queued
              Accounting emails are currently in play.
            </p>
          </div>
          <Link
            href="/api/accounting/communications"
            className="inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            API
          </Link>
        </div>
        <AccountingTable>
          <thead>
            <tr>
              <th>Export profile</th>
              <th>Report</th>
              <th>Format</th>
              <th>Delivery</th>
              <th>Portal</th>
            </tr>
          </thead>
          <tbody>
            {workspace.exportProfiles.map((profile) => (
              <tr key={profile.id}>
                <td>{profile.name}</td>
                <td>{profile.reportCode}</td>
                <td>{profile.exportFormat}</td>
                <td>{profile.deliveryMode}</td>
                <td>{profile.isPortalVisible ? "Visible" : "Hidden"}</td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </section>
      <section className={`${cardClass} p-5 space-y-4`}>
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            Portal publication
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Customer-facing publication rules
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            These publication profiles determine which accounting documents can be surfaced
            through the customer portal and how long they remain visible.
          </p>
        </div>
        <AccountingTable>
          <thead>
            <tr>
              <th>Document</th>
              <th>Audience</th>
              <th>Delivery</th>
              <th>Export profile</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {workspace.portalProfiles.map((profile) => (
              <tr key={profile.id}>
                <td>{profile.documentType}</td>
                <td>{profile.audienceType}</td>
                <td>{profile.deliveryMode}</td>
                <td>{profile.exportProfile || "—"}</td>
                <td>{profile.isActive ? "Active" : "Inactive"}</td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </section>
    </div>
  );
}
