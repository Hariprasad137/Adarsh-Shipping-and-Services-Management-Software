import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import {
  PerformanceSection,
  PerformanceSectionHeader,
  PerformanceSummary,
  PerformanceSummaryGrid,
  PerformanceTable,
  PerformanceTableBody,
  PerformanceTableCell,
  PerformanceTableHead,
  PerformanceTableHeader,
  PerformanceTableRow,
} from "@/modules/performance/components";
import { KPI_PERMISSIONS } from "@/modules/kpi/access";
import { listAnomalies, listKpiAuditLog } from "@/modules/kpi/service";
import { AnomalyRow } from "./anomaly-row";

export const metadata = { title: "KPI Integrity | AMS | Adarsh Shipping" };

export default async function KpiIntegrityPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  await requirePermission(session.user.id, KPI_PERMISSIONS.integrityView);
  const orgId = session.user.orgId!;

  const [flags, audit] = await Promise.all([
    listAnomalies(orgId),
    listKpiAuditLog(orgId, 80),
  ]);
  const empIds = [...new Set(flags.map((f) => f.employeeId).filter(Boolean) as string[])];
  const users = empIds.length
    ? await db.user.findMany({ where: { id: { in: empIds } }, select: { id: true, name: true } })
    : [];
  const nameOf = new Map(users.map((u) => [u.id, u.name]));

  const open = flags.filter((f) => f.status === "OPEN").length;
  const confirmed = flags.filter((f) => f.status === "CONFIRMED").length;

  return (
    <PerformanceSection>
      <PerformanceSectionHeader
        eyebrow="KPI performance"
        title="Audit & integrity"
        description="Anti-manipulation heuristics and the append-only KPI audit trail. Flags never change a score — they surface patterns for review (spec §21–22)."
      />
      <div className="px-5 pb-6 space-y-8">
        <PerformanceSummaryGrid>
          <PerformanceSummary label="Open flags" value={open} />
          <PerformanceSummary label="Confirmed" value={confirmed} />
          <PerformanceSummary label="Total flags" value={flags.length} />
          <PerformanceSummary label="Audit entries (recent)" value={audit.length} />
        </PerformanceSummaryGrid>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Anomaly flags</h3>
          <PerformanceTable>
            <PerformanceTableHeader>
              <PerformanceTableRow>
                <PerformanceTableHead>Type</PerformanceTableHead>
                <PerformanceTableHead>Severity</PerformanceTableHead>
                <PerformanceTableHead>Employee</PerformanceTableHead>
                <PerformanceTableHead>Detail</PerformanceTableHead>
                <PerformanceTableHead>Status</PerformanceTableHead>
                <PerformanceTableHead />
              </PerformanceTableRow>
            </PerformanceTableHeader>
            <PerformanceTableBody>
              {flags.map((f) => (
                <AnomalyRow
                  key={f.id}
                  flag={{
                    id: f.id,
                    type: f.type,
                    severity: f.severity,
                    status: f.status,
                    employeeName: f.employeeId ? nameOf.get(f.employeeId) ?? f.employeeId : null,
                    detail: JSON.stringify(f.detail),
                    createdAt: f.createdAt.toISOString(),
                  }}
                />
              ))}
              {flags.length === 0 && (
                <PerformanceTableRow>
                  <PerformanceTableCell colSpan={6}>No anomaly flags — nothing suspicious detected.</PerformanceTableCell>
                </PerformanceTableRow>
              )}
            </PerformanceTableBody>
          </PerformanceTable>
        </section>

        <section className="space-y-3">
          <h3 className="text-sm font-semibold">Audit trail (latest 80)</h3>
          <PerformanceTable>
            <PerformanceTableHeader>
              <PerformanceTableRow>
                <PerformanceTableHead>When</PerformanceTableHead>
                <PerformanceTableHead>Action</PerformanceTableHead>
                <PerformanceTableHead>Entity</PerformanceTableHead>
                <PerformanceTableHead>Source</PerformanceTableHead>
                <PerformanceTableHead>Reason</PerformanceTableHead>
              </PerformanceTableRow>
            </PerformanceTableHeader>
            <PerformanceTableBody>
              {audit.map((a) => (
                <PerformanceTableRow key={a.id}>
                  <PerformanceTableCell>{a.createdAt.toISOString().replace("T", " ").slice(0, 16)}</PerformanceTableCell>
                  <PerformanceTableCell>{a.action}</PerformanceTableCell>
                  <PerformanceTableCell>{a.entityType}</PerformanceTableCell>
                  <PerformanceTableCell>{a.source}</PerformanceTableCell>
                  <PerformanceTableCell>{a.reason ?? "—"}</PerformanceTableCell>
                </PerformanceTableRow>
              ))}
            </PerformanceTableBody>
          </PerformanceTable>
        </section>
      </div>
    </PerformanceSection>
  );
}
