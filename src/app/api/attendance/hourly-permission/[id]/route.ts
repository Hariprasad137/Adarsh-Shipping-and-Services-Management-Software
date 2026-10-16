import { moduleListItemHandlers } from "@/lib/module-list-route";
import { HOURLY_PERMISSION_MODULE, HourlyPermissionConfigSchema } from "@/modules/attendance/hourly-permission-settings";

export const { PATCH, DELETE } = moduleListItemHandlers(HOURLY_PERMISSION_MODULE, HourlyPermissionConfigSchema, "attendance.punch.manage");
