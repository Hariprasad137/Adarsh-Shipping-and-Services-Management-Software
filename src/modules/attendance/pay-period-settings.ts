import { z } from "zod";

const MODULE = "attendance.payPeriod" as const;
export const PAY_PERIOD_MODULE = MODULE;

export const PayPeriodConfigSchema = z.object({
  cycleStartDay: z.number().int().min(1).max(31),
  cycleEndMode: z.enum(["LAST_DAY_OF_MONTH", "FIXED_DAY"]),
  cycleEndDay: z.number().int().min(1).max(31).optional(),
  processingDayMode: z.enum(["LAST_DAY_OF_MONTH", "FIXED_DAY"]),
  processingDay: z.number().int().min(1).max(31).optional(),
});
export type PayPeriodConfig = z.infer<typeof PayPeriodConfigSchema>;

export function defaultPayPeriodConfig(): PayPeriodConfig {
  return { cycleStartDay: 1, cycleEndMode: "LAST_DAY_OF_MONTH", processingDayMode: "LAST_DAY_OF_MONTH" };
}
