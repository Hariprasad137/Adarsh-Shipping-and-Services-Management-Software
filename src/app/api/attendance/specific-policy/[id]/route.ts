import { moduleListItemHandlers } from "@/lib/module-list-route";
import { SPECIFIC_POLICY_MODULE, SpecificPolicyConfigSchema } from "@/modules/attendance/specific-policy-settings";

export const { PATCH, DELETE } = moduleListItemHandlers(SPECIFIC_POLICY_MODULE, SpecificPolicyConfigSchema, "attendance.punch.manage");
