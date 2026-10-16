import { z } from "zod";

export const KIOSK_DEVICE_MODULE = "attendance.kioskDevice" as const;

/**
 * Device inventory only — no real login credential is created here. Zoho's
 * reference screen issues an actual email/password sign-in for the kiosk
 * device; that needs its own auth strategy (a device-scoped credential,
 * provisioning flow, revocation) and is out of scope for this settings
 * pass. This just tracks which devices are registered and their locale.
 */
export const KioskDeviceConfigSchema = z.object({
  country: z.string().min(1),
  language: z.string().min(1),
  timezone: z.string().min(1),
});
export type KioskDeviceConfig = z.infer<typeof KioskDeviceConfigSchema>;

export function defaultKioskDeviceConfig(): KioskDeviceConfig {
  return { country: "India", language: "English", timezone: "Asia/Kolkata" };
}
