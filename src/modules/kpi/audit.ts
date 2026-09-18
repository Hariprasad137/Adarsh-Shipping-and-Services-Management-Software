import { db } from "@/lib/db";

/**
 * Append-only KPI audit trail (spec §21). Never updated or deleted by app code.
 * Failures here must not break the caller's transaction intent, but they are
 * logged — a missing audit row is a serious integrity signal.
 */
export async function writeKpiAudit(entry: {
  orgId: string;
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  periodId?: string | null;
  employeeId?: string | null;
  before?: unknown;
  after?: unknown;
  reason?: string | null;
  source?: "app" | "api" | "system" | "cron";
  ip?: string | null;
  userAgent?: string | null;
  correlationId?: string | null;
}): Promise<void> {
  try {
    await db.kpiAuditLog.create({
      data: {
        orgId: entry.orgId,
        actorId: entry.actorId ?? null,
        actorRole: entry.actorRole ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        periodId: entry.periodId ?? null,
        employeeId: entry.employeeId ?? null,
        before: (entry.before ?? null) as never,
        after: (entry.after ?? null) as never,
        reason: entry.reason ?? null,
        source: entry.source ?? "app",
        ip: entry.ip ?? null,
        userAgent: entry.userAgent ?? null,
        correlationId: entry.correlationId ?? null,
      },
    });
  } catch (error) {
    console.error("[kpi] failed to write audit entry", entry.action, error);
  }
}

export async function raiseAnomalyFlag(flag: {
  orgId: string;
  periodId?: string | null;
  employeeId?: string | null;
  kpiDefinitionId?: string | null;
  type:
    | "DUPLICATE"
    | "BACKDATED"
    | "SPIKE"
    | "BULK"
    | "EXCESSIVE_OVERRIDE"
    | "TIMESTAMP_CONFLICT"
    | "GAMING";
  severity?: "LOW" | "MEDIUM" | "HIGH";
  detail?: unknown;
}): Promise<void> {
  try {
    await db.kpiAnomalyFlag.create({
      data: {
        orgId: flag.orgId,
        periodId: flag.periodId ?? null,
        employeeId: flag.employeeId ?? null,
        kpiDefinitionId: flag.kpiDefinitionId ?? null,
        type: flag.type,
        severity: flag.severity ?? "MEDIUM",
        detail: (flag.detail ?? null) as never,
      },
    });
  } catch (error) {
    console.error("[kpi] failed to raise anomaly flag", flag.type, error);
  }
}
