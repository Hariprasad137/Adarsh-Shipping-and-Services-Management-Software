import { z } from "zod";
import { getModuleSettings, upsertModuleSettings } from "@/lib/module-settings";

const MODULE = "attendance.kiosk";

export const KioskSettingsSchema = z.object({
  kioskName: z.string().min(1),
  active: z.boolean(),
});
export type KioskSettingsConfig = z.infer<typeof KioskSettingsSchema>;

export function defaultKioskSettings(): KioskSettingsConfig {
  return { kioskName: "", active: true };
}

export const getKioskSettings = (orgId: string) => getModuleSettings(orgId, MODULE, KioskSettingsSchema, defaultKioskSettings);
export const upsertKioskSettings = (orgId: string, config: KioskSettingsConfig) => upsertModuleSettings(orgId, MODULE, KioskSettingsSchema, config);
