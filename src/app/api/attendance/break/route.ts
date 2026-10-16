import { moduleListCollectionHandlers } from "@/lib/module-list-route";
import { BREAK_MODULE, BreakConfigSchema } from "@/modules/attendance/break-settings";

export const { GET, POST } = moduleListCollectionHandlers(BREAK_MODULE, BreakConfigSchema, "attendance.punch.manage");
