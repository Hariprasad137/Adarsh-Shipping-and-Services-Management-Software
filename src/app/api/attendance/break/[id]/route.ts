import { moduleListItemHandlers } from "@/lib/module-list-route";
import { BREAK_MODULE, BreakConfigSchema } from "@/modules/attendance/break-settings";

export const { PATCH, DELETE } = moduleListItemHandlers(BREAK_MODULE, BreakConfigSchema, "attendance.punch.manage");
