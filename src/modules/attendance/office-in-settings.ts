import { z } from "zod";
import { getModuleSettings, upsertModuleSettings } from "@/lib/module-settings";

const MODULE = "attendance.officeInRemoteIn";

export const OfficeInSourcesSchema = z.object({
  biometricDevices: z.boolean(),
  attendanceApi: z.boolean(),
  ftpPlugin: z.boolean(),
  importedEntries: z.boolean(),
  onDutyEntries: z.boolean(),
  hourlyPermissionEntries: z.boolean(),
  regularizationRequest: z.boolean(),
  kioskDevices: z.boolean(),
});

export const OfficeInRemotePreferenceSchema = z.enum([
  "AT_LEAST_ONE_OFFICE_PUNCH",
  "AT_LEAST_ONE_REMOTE_PUNCH",
  "OFFICE_HOURS_THRESHOLD",
  "MOST_HOURS_LOGGED",
  "FIRST_PUNCH_SOURCE",
  "LAST_PUNCH_SOURCE",
]);

export const OfficeInSettingsSchema = z.object({
  markOfficeInVia: OfficeInSourcesSchema,
  applicableIpRanges: z.boolean(),
  applicableGeoRanges: z.boolean(),
  preference: OfficeInRemotePreferenceSchema,
  officeHoursThresholdMinutes: z.number().int().min(0),
  officeInDisplayName: z.string().min(1),
  remoteInDisplayName: z.string().min(1),
});
export type OfficeInSettingsConfig = z.infer<typeof OfficeInSettingsSchema>;

export function defaultOfficeInSettings(): OfficeInSettingsConfig {
  return {
    markOfficeInVia: {
      biometricDevices: true,
      attendanceApi: false,
      ftpPlugin: false,
      importedEntries: false,
      onDutyEntries: false,
      hourlyPermissionEntries: false,
      regularizationRequest: false,
      kioskDevices: true,
    },
    applicableIpRanges: false,
    applicableGeoRanges: true,
    preference: "AT_LEAST_ONE_OFFICE_PUNCH",
    officeHoursThresholdMinutes: 0,
    officeInDisplayName: "Office In",
    remoteInDisplayName: "Remote In",
  };
}

export const getOfficeInSettings = (orgId: string) =>
  getModuleSettings(orgId, MODULE, OfficeInSettingsSchema, defaultOfficeInSettings);
export const upsertOfficeInSettings = (orgId: string, config: OfficeInSettingsConfig) =>
  upsertModuleSettings(orgId, MODULE, OfficeInSettingsSchema, config);
