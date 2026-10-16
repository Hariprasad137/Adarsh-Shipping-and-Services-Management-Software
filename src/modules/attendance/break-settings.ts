import { z } from "zod";

export const BREAK_MODULE = "attendance.break" as const;

export const BreakConfigSchema = z.object({
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  paid: z.boolean(),
});
export type BreakConfig = z.infer<typeof BreakConfigSchema>;

export function defaultBreakConfig(): BreakConfig {
  return { startTime: "13:00", endTime: "13:30", paid: false };
}
