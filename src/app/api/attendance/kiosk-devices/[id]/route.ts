import { moduleListItemHandlers } from "@/lib/module-list-route";
import { KIOSK_DEVICE_MODULE, KioskDeviceConfigSchema } from "@/modules/attendance/kiosk-device-settings";

export const { PATCH, DELETE } = moduleListItemHandlers(KIOSK_DEVICE_MODULE, KioskDeviceConfigSchema, "attendance.punch.manage");
