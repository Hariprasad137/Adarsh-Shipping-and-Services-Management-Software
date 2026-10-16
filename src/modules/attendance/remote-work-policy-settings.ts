import { z } from "zod";

export const REMOTE_WORK_POLICY_MODULE = "attendance.remoteWorkPolicy" as const;

export const RemoteWorkPolicyConfigSchema = z.object({
  limitPeriod: z.enum(["week", "month"]),
  maxRemoteDays: z.number().int().min(1),
});
export type RemoteWorkPolicyConfig = z.infer<typeof RemoteWorkPolicyConfigSchema>;

export function defaultRemoteWorkPolicyConfig(): RemoteWorkPolicyConfig {
  return { limitPeriod: "week", maxRemoteDays: 2 };
}
