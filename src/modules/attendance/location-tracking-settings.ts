import { z } from "zod";
import { getModuleSettings, upsertModuleSettings } from "@/lib/module-settings";

const MODULE = "attendance.locationTracking";

export const LocationTrackingSettingsSchema = z.object({
  captureIntervalMinutes: z.number().int().min(1),
  autoCheckoutOnCaptureFailure: z.boolean(),
  autoCheckoutAfterFailures: z.number().int().min(1),
  triggerNotification: z.boolean(),
  notifyEmployee: z.boolean(),
  notifyReportingManager: z.boolean(),
  notifySpecificUsers: z.boolean(),
  restrictOutOfGeoRange: z.boolean(),
});
export type LocationTrackingSettingsConfig = z.infer<typeof LocationTrackingSettingsSchema>;

export function defaultLocationTrackingSettings(): LocationTrackingSettingsConfig {
  return {
    captureIntervalMinutes: 60,
    autoCheckoutOnCaptureFailure: true,
    autoCheckoutAfterFailures: 4,
    triggerNotification: true,
    notifyEmployee: true,
    notifyReportingManager: true,
    notifySpecificUsers: false,
    restrictOutOfGeoRange: false,
  };
}

export const getLocationTrackingSettings = (orgId: string) =>
  getModuleSettings(orgId, MODULE, LocationTrackingSettingsSchema, defaultLocationTrackingSettings);
export const upsertLocationTrackingSettings = (orgId: string, config: LocationTrackingSettingsConfig) =>
  upsertModuleSettings(orgId, MODULE, LocationTrackingSettingsSchema, config);
