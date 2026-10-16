import { z } from "zod";
import { getModuleSettings, upsertModuleSettings } from "@/lib/module-settings";

const MODULE = "attendance.regularization";

export const RegularizationEntryBehaviorSchema = z.enum(["CREATE_NEW_ENTRY", "REPLACE_FIRST_LAST_ENTRY"]);

export const RegularizationSettingsSchema = z.object({
  entryBehavior: RegularizationEntryBehaviorSchema,
  showReasonsList: z.boolean(),
  reasons: z.array(z.string().min(1)),
  requireReason: z.boolean(),
  showDescriptionField: z.boolean(),
  mandatoryDescriptionField: z.boolean(),
  showSupportingDocumentField: z.boolean(),
  mandatorySupportingDocumentField: z.boolean(),
  restrictRaiseWindow: z.boolean(),
  raiseWindowDays: z.number().int().min(0),
  restrictRequestCount: z.boolean(),
  maxRequests: z.number().int().min(0),
  maxRequestsPeriod: z.enum(["week", "month"]),
  allowFutureDates: z.boolean(),
  restrictToApprovedRemoteDays: z.boolean(),
});
export type RegularizationSettingsConfig = z.infer<typeof RegularizationSettingsSchema>;

export function defaultRegularizationSettings(): RegularizationSettingsConfig {
  return {
    entryBehavior: "REPLACE_FIRST_LAST_ENTRY",
    showReasonsList: true,
    reasons: ["Forgot to check-in", "Forgot to check-out", "Network Issue", "Mobile Issue", "Other"],
    requireReason: true,
    showDescriptionField: true,
    mandatoryDescriptionField: false,
    showSupportingDocumentField: true,
    mandatorySupportingDocumentField: false,
    restrictRaiseWindow: true,
    raiseWindowDays: 7,
    restrictRequestCount: true,
    maxRequests: 2,
    maxRequestsPeriod: "month",
    allowFutureDates: true,
    restrictToApprovedRemoteDays: false,
  };
}

export const getRegularizationSettings = (orgId: string) =>
  getModuleSettings(orgId, MODULE, RegularizationSettingsSchema, defaultRegularizationSettings);
export const upsertRegularizationSettings = (orgId: string, config: RegularizationSettingsConfig) =>
  upsertModuleSettings(orgId, MODULE, RegularizationSettingsSchema, config);
