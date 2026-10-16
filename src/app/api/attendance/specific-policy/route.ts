import { moduleListCollectionHandlers } from "@/lib/module-list-route";
import { SPECIFIC_POLICY_MODULE, SpecificPolicyConfigSchema } from "@/modules/attendance/specific-policy-settings";

export const { GET, POST } = moduleListCollectionHandlers(SPECIFIC_POLICY_MODULE, SpecificPolicyConfigSchema, "attendance.punch.manage");
