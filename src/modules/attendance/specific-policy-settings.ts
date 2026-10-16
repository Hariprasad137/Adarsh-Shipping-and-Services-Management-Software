import { z } from "zod";

export const SPECIFIC_POLICY_MODULE = "attendance.specificPolicy" as const;

export const TotalHoursCalculationSchema = z.enum(["FIRST_LAST_PUNCH", "ALL_PUNCHES_SUM"]);

export const SpecificPolicyConfigSchema = z.object({
  totalHoursCalculation: TotalHoursCalculationSchema,
  webCheckInOutEnabled: z.boolean(),
});
export type SpecificPolicyConfig = z.infer<typeof SpecificPolicyConfigSchema>;

export function defaultSpecificPolicyConfig(): SpecificPolicyConfig {
  return { totalHoursCalculation: "FIRST_LAST_PUNCH", webCheckInOutEnabled: true };
}
