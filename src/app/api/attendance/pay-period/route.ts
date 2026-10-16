import { moduleListCollectionHandlers } from "@/lib/module-list-route";
import { PAY_PERIOD_MODULE, PayPeriodConfigSchema } from "@/modules/attendance/pay-period-settings";

export const { GET, POST } = moduleListCollectionHandlers(PAY_PERIOD_MODULE, PayPeriodConfigSchema, "attendance.punch.manage");
