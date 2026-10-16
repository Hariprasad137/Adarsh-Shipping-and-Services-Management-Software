import { moduleListCollectionHandlers } from "@/lib/module-list-route";
import { REMOTE_WORK_POLICY_MODULE, RemoteWorkPolicyConfigSchema } from "@/modules/attendance/remote-work-policy-settings";

export const { GET, POST } = moduleListCollectionHandlers(REMOTE_WORK_POLICY_MODULE, RemoteWorkPolicyConfigSchema, "attendance.punch.manage");
