import { moduleListItemHandlers } from "@/lib/module-list-route";
import { ONBOARDING_CHECKLIST_MODULE, OnboardingChecklistConfigSchema } from "@/modules/hrms/onboarding-checklist-settings";

export const { PATCH, DELETE } = moduleListItemHandlers(ONBOARDING_CHECKLIST_MODULE, OnboardingChecklistConfigSchema, "hrms.onboarding.manage");
