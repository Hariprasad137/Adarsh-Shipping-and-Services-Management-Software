import Link from "next/link";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingIntegrationWorkspace } from "@/modules/accounting/phase9-workspaces";

const cardClass =
  "bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs";
const linkClass =
  "inline-flex items-center rounded-lg border border-slate-200/90 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800";

function AccountingSection({
  actions,
  children,
  description,
  eyebrow,
  title,
}: {
  actions?: React.ReactNode;
  children: React.ReactNode;
  description: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <section className={`${cardClass} p-5 space-y-4`}>
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-(--frappe-primary)">
            {eyebrow}
          </p>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{description}</p>
        </div>
        {actions}
      </div>
      {children}
    </section>
  );
}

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

export default async function AccountingIntegrationsPage() {
  const { orgId } = await requireAccountingRouteAccess("/accounting/integrations", [
    "accounting.audit.read",
    "accounting.outbox.retry",
    "accounting.integration.manual-review",
  ]);
  const workspace = await getAccountingIntegrationWorkspace(orgId);

  return (
    <div className="space-y-4">
      <AccountingSection
        eyebrow="API and integrations"
        title="Source-mapping and event-delivery hub"
        description="Review accounting source mappings, inbox and outbox health, and posting attempts without bypassing the canonical posting boundary."
        actions={
          <Link href="/accounting/outbox" className={linkClass}>
            Open outbox
          </Link>
        }
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Source system</th>
              <th>Source type</th>
              <th>Target document</th>
              <th>Target module</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {workspace.sourceMappings.map((mapping) => (
              <tr key={mapping.id}>
                <td>{mapping.sourceSystem}</td>
                <td>{mapping.sourceType}</td>
                <td>{mapping.targetDocumentType}</td>
                <td>{mapping.targetModule}</td>
                <td>{mapping.isActive ? "Active" : "Inactive"}</td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingSection
        eyebrow="Integration inbox"
        title="Inbound evidence register"
        description="Recent inbound snapshots and posting attempts show whether upstream payloads are landing cleanly before canonical document preparation."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Inbox status</th>
              <th>Source system</th>
              <th>Source type</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {workspace.inbox.map((entry) => (
              <tr key={entry.id}>
                <td>{entry.status}</td>
                <td>{entry.sourceSystem}</td>
                <td>{entry.messageType}</td>
                <td>{new Date(entry.createdAt).toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingSection
        eyebrow="Outbox"
        title="Recent publication attempts"
        description="These events and posting attempts back the external API and integration surface without directly posting to outside systems."
        actions={
          <Link href="/api/accounting/integrations" className={linkClass}>
            API
          </Link>
        }
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Event</th>
              <th>Destination</th>
              <th>Status</th>
              <th>Attempts</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {workspace.outbox.map((entry) => (
              <tr key={entry.id}>
                <td>{entry.eventType}</td>
                <td>{entry.destination}</td>
                <td>{entry.status}</td>
                <td>{entry.attemptCount}</td>
                <td>{new Date(entry.createdAt).toLocaleString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>
    </div>
  );
}
