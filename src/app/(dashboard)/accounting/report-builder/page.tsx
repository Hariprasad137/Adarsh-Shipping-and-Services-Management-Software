import Link from "next/link";
import { requireAccountingRouteAccess } from "@/modules/accounting/operational-auth";
import { getAccountingReportBuilderWorkspace } from "@/modules/accounting/phase9-workspaces";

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

export default async function AccountingReportBuilderPage() {
  const { orgId } = await requireAccountingRouteAccess("/accounting/report-builder", [
    "accounting.reports.view",
    "accounting.settings.manage",
  ]);
  const workspace = await getAccountingReportBuilderWorkspace(orgId);

  return (
    <div className="space-y-4">
      <AccountingSection
        eyebrow="Report builder"
        title="Report catalog and export coverage"
        description="Map the implemented live accounting reports to saved export profiles so reporting, delivery, and portal publication stay governed."
        actions={
          <Link href="/api/accounting/reports/catalog" className={linkClass}>
            API
          </Link>
        }
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Report</th>
              <th>Code</th>
              <th>Saved profiles</th>
              <th>Route</th>
            </tr>
          </thead>
          <tbody>
            {workspace.catalog.map((report) => (
              <tr key={report.code}>
                <td>{report.name}</td>
                <td>{report.code}</td>
                <td>{report.profileCount}</td>
                <td>
                  <Link href={report.route} className={linkClass}>
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingSection
        eyebrow="Saved exports"
        title="Export profile register"
        description="Each profile preserves reporting parameters, file format, and delivery intent for recurring or controlled dispatch."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Name</th>
              <th>Report</th>
              <th>Format</th>
              <th>Delivery</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {workspace.exportProfiles.map((profile) => (
              <tr key={profile.id}>
                <td>{profile.name}</td>
                <td>{profile.reportCode}</td>
                <td>{profile.exportFormat}</td>
                <td>{profile.deliveryMode}</td>
                <td>{profile.isActive ? "Active" : "Inactive"}</td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>
      <AccountingSection
        eyebrow="Close evidence"
        title="Latest close-run lineage for reporting"
        description="Recent close runs provide the period boundary context that downstream management and statutory reporting should reference."
      >
        <AccountingTable>
          <thead>
            <tr>
              <th>Legal entity</th>
              <th>Status</th>
              <th>Close date</th>
            </tr>
          </thead>
          <tbody>
            {workspace.latestCloseRuns.map((run) => (
              <tr key={run.id}>
                <td>{run.legalEntity}</td>
                <td>{run.status}</td>
                <td>{new Date(run.closeDate).toLocaleDateString("en-IN")}</td>
              </tr>
            ))}
          </tbody>
        </AccountingTable>
      </AccountingSection>
    </div>
  );
}
