import { z } from "zod";
import { db } from "@/lib/db";

/**
 * Attendance "Check In and Check Out" settings — Zoho-parity source
 * permissions and display preferences for web/mobile punching.
 */
export const SourcePermissionSchema = z.object({
  web: z.boolean(),
  mobile: z.boolean(),
});
export type SourcePermission = z.infer<typeof SourcePermissionSchema>;

export const AttendanceCheckSettingsSchema = z.object({
  enableCheckInOut: SourcePermissionSchema,
  mandatoryLocationSharing: SourcePermissionSchema,
  allowBreaksWhenEntriesDisabled: SourcePermissionSchema,
  captureEmployeePhoto: SourcePermissionSchema,
  trackAndShowLocation: z.boolean(),
  showAllCheckEntries: z.boolean(),
  restrictCheckoutToCheckInSource: z.boolean(),
  restrictIosAssistantEntries: z.boolean(),
  restrictEntriesOnApprovedLeave: z.boolean(),
  showCurrentInOutStatus: z.boolean(),
  showEarlyLateInfo: z.boolean(),
});
export type AttendanceCheckSettingsConfig = z.infer<typeof AttendanceCheckSettingsSchema>;

export function defaultAttendanceCheckSettings(): AttendanceCheckSettingsConfig {
  return {
    enableCheckInOut: { web: true, mobile: true },
    mandatoryLocationSharing: { web: true, mobile: true },
    allowBreaksWhenEntriesDisabled: { web: false, mobile: false },
    captureEmployeePhoto: { web: false, mobile: true },
    trackAndShowLocation: true,
    showAllCheckEntries: true,
    restrictCheckoutToCheckInSource: false,
    restrictIosAssistantEntries: false,
    restrictEntriesOnApprovedLeave: false,
    showCurrentInOutStatus: true,
    showEarlyLateInfo: true,
  };
}

export async function getAttendanceCheckSettings(orgId: string): Promise<AttendanceCheckSettingsConfig> {
  const row = await db.attendanceCheckSettings.findUnique({ where: { orgId } });
  if (!row) return defaultAttendanceCheckSettings();
  return AttendanceCheckSettingsSchema.parse(row.config);
}

export async function upsertAttendanceCheckSettings(orgId: string, config: AttendanceCheckSettingsConfig) {
  const parsed = AttendanceCheckSettingsSchema.parse(config);
  await db.attendanceCheckSettings.upsert({
    where: { orgId },
    create: { orgId, config: parsed },
    update: { config: parsed },
  });
  return parsed;
}
