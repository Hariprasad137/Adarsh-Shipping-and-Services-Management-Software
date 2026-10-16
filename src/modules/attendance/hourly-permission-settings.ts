import { z } from "zod";

export const HOURLY_PERMISSION_MODULE = "attendance.hourlyPermission" as const;

export const HourlyPermissionConfigSchema = z.object({
  applicablePeriod: z.enum(["week", "month"]),
  totalAllowedMinutes: z.number().int().min(1),
});
export type HourlyPermissionConfig = z.infer<typeof HourlyPermissionConfigSchema>;

export function defaultHourlyPermissionConfig(): HourlyPermissionConfig {
  return { applicablePeriod: "month", totalAllowedMinutes: 180 };
}
