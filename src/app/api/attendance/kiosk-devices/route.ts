import { moduleListCollectionHandlers } from "@/lib/module-list-route";
import { KIOSK_DEVICE_MODULE, KioskDeviceConfigSchema } from "@/modules/attendance/kiosk-device-settings";

export const { GET, POST } = moduleListCollectionHandlers(KIOSK_DEVICE_MODULE, KioskDeviceConfigSchema, "attendance.punch.manage");
