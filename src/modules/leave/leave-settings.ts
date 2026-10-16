import { z } from "zod";
import { db } from "@/lib/db";

/**
 * Who may cancel a leave request, and when — Zoho-parity "Leave Request"
 * settings. Each actor role gets independent booleans for three date
 * windows relative to "now":
 *  - pastWithinCurrentPeriod: request's fromDate is before today but within
 *    the current calendar month (there's no generic leave pay-period
 *    concept yet, so "period" = calendar month, same simplification used
 *    elsewhere in this module)
 *  - currentAndUpcoming: fromDate is today or later
 *  - pastWithinCalendarYear: fromDate is before this month but still in
 *    the current calendar year
 * A request whose fromDate is in a past calendar year is never cancellable
 * through this matrix (matches Zoho's own default and avoids reopening
 * closed payroll periods).
 */
export const CancellationRuleSchema = z.object({
  pastWithinCurrentPeriod: z.boolean(),
  currentAndUpcoming: z.boolean(),
  pastWithinCalendarYear: z.boolean(),
});
export type CancellationRule = z.infer<typeof CancellationRuleSchema>;

export const CancellationPermissionsSchema = z.object({
  EMPLOYEE: CancellationRuleSchema,
  MANAGER: CancellationRuleSchema,
  APPROVER: CancellationRuleSchema,
});
export type CancellationPermissions = z.infer<typeof CancellationPermissionsSchema>;

export const LeaveModuleSettingsSchema = z.object({
  cancellationPermissions: CancellationPermissionsSchema,
  requireCancellationReason: z.boolean(),
});
export type LeaveModuleSettingsConfig = z.infer<typeof LeaveModuleSettingsSchema>;

export function defaultLeaveModuleSettings(): LeaveModuleSettingsConfig {
  return {
    cancellationPermissions: {
      EMPLOYEE: { pastWithinCurrentPeriod: false, currentAndUpcoming: true, pastWithinCalendarYear: false },
      MANAGER: { pastWithinCurrentPeriod: false, currentAndUpcoming: false, pastWithinCalendarYear: false },
      APPROVER: { pastWithinCurrentPeriod: true, currentAndUpcoming: true, pastWithinCalendarYear: false },
    },
    requireCancellationReason: true,
  };
}

export async function getLeaveModuleSettings(orgId: string): Promise<LeaveModuleSettingsConfig> {
  const row = await db.leaveModuleSettings.findUnique({ where: { orgId } });
  if (!row) return defaultLeaveModuleSettings();
  return LeaveModuleSettingsSchema.parse({
    cancellationPermissions: row.cancellationPermissions,
    requireCancellationReason: row.requireCancellationReason,
  });
}

export async function upsertLeaveModuleSettings(orgId: string, config: LeaveModuleSettingsConfig) {
  const parsed = LeaveModuleSettingsSchema.parse(config);
  await db.leaveModuleSettings.upsert({
    where: { orgId },
    create: {
      orgId,
      cancellationPermissions: parsed.cancellationPermissions,
      requireCancellationReason: parsed.requireCancellationReason,
    },
    update: {
      cancellationPermissions: parsed.cancellationPermissions,
      requireCancellationReason: parsed.requireCancellationReason,
    },
  });
  return parsed;
}

export type CancellationActorRole = "EMPLOYEE" | "MANAGER" | "APPROVER";

function dateWindow(fromDate: Date, now: Date): "PAST_YEAR" | "PAST_PERIOD" | "CURRENT_OR_UPCOMING" {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (fromDate >= todayStart) return "CURRENT_OR_UPCOMING";
  const periodStart = new Date(now.getFullYear(), now.getMonth(), 1);
  if (fromDate >= periodStart) return "PAST_PERIOD";
  if (fromDate.getFullYear() === now.getFullYear()) return "PAST_YEAR";
  return "PAST_YEAR"; // request.ts's own transition rules already guard prior-year edits; treat as the most restrictive bucket
}

/** Whether `role` may cancel a request whose leave starts on `fromDate`,
 * under the org's configured cancellation permission matrix. A request
 * dated before the current calendar year is never cancellable here. */
export function canCancelLeaveRequest(
  settings: LeaveModuleSettingsConfig,
  role: CancellationActorRole,
  fromDate: Date,
  now: Date = new Date(),
): boolean {
  if (fromDate.getFullYear() < now.getFullYear()) return false;
  const rule = settings.cancellationPermissions[role];
  const window = dateWindow(fromDate, now);
  if (window === "CURRENT_OR_UPCOMING") return rule.currentAndUpcoming;
  if (window === "PAST_PERIOD") return rule.pastWithinCurrentPeriod;
  return rule.pastWithinCalendarYear;
}
