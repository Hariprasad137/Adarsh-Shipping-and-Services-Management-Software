import { z } from "zod";

export const ONBOARDING_CHECKLIST_MODULE = "hrms.onboardingChecklist" as const;

/**
 * Checklist template library. Scoped to the template itself — applying a
 * template to a live new-hire onboarding (src/modules/hrms/service.ts
 * getOnboardingStatus/submitOnboardingDetails, which today is purely
 * profile-field-completion based) is a separate, larger integration not
 * done here.
 */
export const OnboardingChecklistConfigSchema = z.object({
  tasks: z.array(z.string().min(1)),
  assignBuddy: z.boolean(),
});
export type OnboardingChecklistConfig = z.infer<typeof OnboardingChecklistConfigSchema>;

export function defaultOnboardingChecklistConfig(): OnboardingChecklistConfig {
  return { tasks: ["Collect ID proof", "Issue laptop", "HR orientation", "Bank account setup"], assignBuddy: false };
}
