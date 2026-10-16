import { z } from "zod";
import { getModuleSettings, upsertModuleSettings } from "@/lib/module-settings";

const MODULE = "hrms.travelPolicy";

export const TRAVEL_EXPENSE_CATEGORIES = ["HOTEL", "FOOD", "CAB", "FLIGHT", "OTHER"] as const;
export type TravelExpenseCategory = (typeof TRAVEL_EXPENSE_CATEGORIES)[number];

const CategoryLimitSchema = z.object({
  maxAmount: z.number().min(0), // 0 = no cap
});

export const TravelPolicySettingsSchema = z.object({
  limits: z.object({
    HOTEL: CategoryLimitSchema,
    FOOD: CategoryLimitSchema,
    CAB: CategoryLimitSchema,
    FLIGHT: CategoryLimitSchema,
    OTHER: CategoryLimitSchema,
  }),
});
export type TravelPolicySettingsConfig = z.infer<typeof TravelPolicySettingsSchema>;

export function defaultTravelPolicySettings(): TravelPolicySettingsConfig {
  return {
    limits: {
      HOTEL: { maxAmount: 0 },
      FOOD: { maxAmount: 0 },
      CAB: { maxAmount: 0 },
      FLIGHT: { maxAmount: 0 },
      OTHER: { maxAmount: 0 },
    },
  };
}

export const getTravelPolicySettings = (orgId: string) =>
  getModuleSettings(orgId, MODULE, TravelPolicySettingsSchema, defaultTravelPolicySettings);
export const upsertTravelPolicySettings = (orgId: string, config: TravelPolicySettingsConfig) =>
  upsertModuleSettings(orgId, MODULE, TravelPolicySettingsSchema, config);
