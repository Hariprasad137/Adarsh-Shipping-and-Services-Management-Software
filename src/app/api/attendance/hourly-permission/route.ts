import { moduleListCollectionHandlers } from "@/lib/module-list-route";
import { HOURLY_PERMISSION_MODULE, HourlyPermissionConfigSchema } from "@/modules/attendance/hourly-permission-settings";

export const { GET, POST } = moduleListCollectionHandlers(HOURLY_PERMISSION_MODULE, HourlyPermissionConfigSchema, "attendance.punch.manage");
