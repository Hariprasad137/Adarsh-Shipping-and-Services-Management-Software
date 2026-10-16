import { z } from "zod";
import { getModuleSettings, upsertModuleSettings } from "@/lib/module-settings";

const MODULE = "attendance.onDuty";

export const OnDutySettingsSchema = z.object({
  allowFullDay: z.boolean(),
  allowHalfDay: z.boolean(),
  allowQuarterDay: z.boolean(),
  allowHourly: z.boolean(),
  enableTypes: z.boolean(),
  types: z.array(z.string().min(1)),
  restrictFutureDates: z.boolean(),
  showDescriptionField: z.boolean(),
  mandatoryDescriptionField: z.boolean(),
  showAttachmentField: z.boolean(),
  mandatoryAttachmentField: z.boolean(),
});
export type OnDutySettingsConfig = z.infer<typeof OnDutySettingsSchema>;

export function defaultOnDutySettings(): OnDutySettingsConfig {
  return {
    allowFullDay: true,
    allowHalfDay: true,
    allowQuarterDay: true,
    allowHourly: true,
    enableTypes: true,
    types: ["Ports", "Client Place", "CFS", "Custom House", "Liner Office / Consol", "Bank", "Other official visits", "Airport"],
    restrictFutureDates: false,
    showDescriptionField: true,
    mandatoryDescriptionField: true,
    showAttachmentField: true,
    mandatoryAttachmentField: false,
  };
}

export const getOnDutySettings = (orgId: string) =>
  getModuleSettings(orgId, MODULE, OnDutySettingsSchema, defaultOnDutySettings);
export const upsertOnDutySettings = (orgId: string, config: OnDutySettingsConfig) =>
  upsertModuleSettings(orgId, MODULE, OnDutySettingsSchema, config);
