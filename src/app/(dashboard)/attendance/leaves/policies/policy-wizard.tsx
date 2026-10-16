"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/modules/notifications/client";
import { Button } from "@/components/ui/button";
import { NeonCheckbox } from "@/components/ui/neon-checkbox";
import { Input } from "@/components/ui/input";
import { DropdownSelect } from "@/components/ui/dropdown-select";
import type {
  LeavePolicyConfig,
  EntitlementConfig,
  ApprovalRoute,
} from "@/modules/leave/policy-config.schema";

type ApplicabilityDimension = "BRANCH" | "DEPARTMENT" | "DIVISION" | "DESIGNATION" | "EMPLOYMENT_TYPE" | "EMPLOYEE";
type ApplicabilityRule = { mode: "INCLUDE" | "EXCLUDE"; dimension: ApplicabilityDimension; value: string };

type Option = { id: string; name: string };

/** What an edit/clone flow loads to prefill the wizard. Shaped like the
 * GET /api/leave/policies/[id] response plus the parent LeaveType's
 * name/code/icon/color. */
export interface InitialPolicy {
  /** The policy VERSION id this wizard edits. For a draft, submit PATCHes
   * this id in place. For a published version, the caller must have
   * already cloned it (POST .../clone) and passed the clone's draft id
   * here instead — this component never publishes-then-edits in place. */
  versionId: string;
  leaveTypeId: string;
  name: string;
  code: string;
  icon: string | null;
  color: string | null;
  classification: "PAID" | "UNPAID" | "ON_DUTY" | "RESTRICTED_HOLIDAY" | "PARTIALLY_PAID";
  unit: "DAY" | "HOUR";
  effectiveFrom: string;
  configuration: LeavePolicyConfig;
  applicabilityRules: ApplicabilityRule[];
}

export interface PolicyWizardProps {
  leaveTypes: { id: string; name: string }[];
  departments: Option[];
  branches: Option[];
  divisions: Option[];
  designations: string[];
  employmentTypes: string[];
  employees: Option[];
  roles: Option[];
  onClose: () => void;
  /** Present when editing an existing draft (or a clone made from a
   * published version) instead of creating a brand-new leave type. */
  initialPolicy?: InitialPolicy;
  /** Preset from the "Add Leave Policy" type-picker modal (screen 1 of the
   * Zoho-style flow). Ignored when initialPolicy is set. */
  initialEntitlementModel?: EntitlementConfig["model"];
}

const STEP_LABELS = ["Details & Entitlement", "Applicability", "Restrictions"];

const ICON_OPTIONS = ["🌴", "🤒", "🏖️", "🍼", "👨‍👦", "🏠", "⏰", "📅", "🎖️", "⚖️"];
const COLOR_OPTIONS = ["#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#a855f7", "#06b6d4", "#ec4899", "#64748b"];

function defaultConfig(initialModel?: EntitlementConfig["model"]): LeavePolicyConfig {
  const entitlement: EntitlementConfig =
    initialModel === "EXPERIENCE_BASED"
      ? { model: "EXPERIENCE_BASED", creditFrequency: "MONTHLY", tiers: [{ minServiceMonths: 0, maxServiceMonths: null, amount: 12 }] }
      : initialModel === "GRANT_BASED"
        ? { model: "GRANT_BASED", maxGrantsPerYear: null, requiresApproval: true }
        : initialModel === "ATTENDANCE_BASED"
          ? { model: "ATTENDANCE_BASED", metric: "WORKED_DAYS", creditFrequency: "MONTHLY", ratio: 1 }
          : { model: "FIXED", amount: 12, creditFrequency: "MONTHLY" };
  return {
    entitlement,
    proration: { strategy: "START_OF_POLICY", rounding: "NEAREST" },
    reset: { cadence: "CALENDAR_YEAR" },
    carryForward: { mode: "FIXED_MAX", fixedMax: 5, expiryAfterDays: 90 },
    encashment: { mode: "DISABLED", minBalanceRetained: 0 },
    negativeLeave: { mode: "CONVERT_EXCESS_TO_LOP" },
    maxBalance: null,
    effectiveAfterServiceMonths: 0,
    partialPaySlabs: [],
    restrictions: {
      allowPastDated: false,
      allowSameDay: true,
      allowDuringProbation: true,
      waitingPeriodAfterJoiningDays: 0,
      minBalanceRequired: 0,
      requireAttachment: "NEVER",
      requireReason: true,
    },
    sandwich: { enabled: false, includeWeekends: true, includeHolidays: true, activationThresholdUnits: 0 },
    clubbingRules: [],
    approvalRouting: {
      autoApprove: false,
      routes: [{ criteria: {}, steps: [{ sequence: 1, approverType: "MANAGER" }] }],
      mandatoryApprovalComment: false,
      mandatoryRejectionComment: true,
    },
    availabilityStatus: "OUT_OF_OFFICE",
  };
}

const DIMENSION_LABELS: Record<ApplicabilityDimension, string> = {
  BRANCH: "Branch",
  DEPARTMENT: "Department",
  DIVISION: "Division",
  DESIGNATION: "Designation",
  EMPLOYMENT_TYPE: "Employment type",
  EMPLOYEE: "Named employee",
};

/**
 * Full 9-step policy wizard (spec §5). Every step edits a slice of the same
 * LeavePolicyConfig object kept in this component's state; step 9 submits.
 * With no `initialPolicy`, submit POSTs a brand-new leave type + draft
 * version. With `initialPolicy` set (Edit or Clone-then-edit), submit
 * PATCHes that draft version in place instead — name/code are then
 * read-only since they belong to an already-existing LeaveType.
 */
export function PolicyWizard({
  leaveTypes,
  departments,
  branches,
  divisions,
  designations,
  employmentTypes,
  employees,
  roles,
  onClose,
  initialPolicy,
  initialEntitlementModel,
}: PolicyWizardProps) {
  const router = useRouter();
  const isEditing = Boolean(initialPolicy);
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const [name, setName] = useState(initialPolicy?.name ?? "");
  const [code, setCode] = useState(initialPolicy?.code ?? "");
  const [icon, setIcon] = useState(initialPolicy?.icon ?? ICON_OPTIONS[0]);
  const [color, setColor] = useState(initialPolicy?.color ?? COLOR_OPTIONS[0]);
  const [classification, setClassification] = useState<
    "PAID" | "UNPAID" | "ON_DUTY" | "RESTRICTED_HOLIDAY" | "PARTIALLY_PAID"
  >(initialPolicy?.classification ?? "PAID");
  const [unit, setUnit] = useState<"DAY" | "HOUR">(initialPolicy?.unit ?? "DAY");
  const [effectiveFrom, setEffectiveFrom] = useState(
    initialPolicy?.effectiveFrom.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
  );
  const [publishNow, setPublishNow] = useState(true);

  const [config, setConfig] = useState<LeavePolicyConfig>(
    initialPolicy?.configuration ?? defaultConfig(initialEntitlementModel),
  );
  const [applicabilityRules, setApplicabilityRules] = useState<ApplicabilityRule[]>(
    initialPolicy?.applicabilityRules ?? [],
  );

  function patchConfig(patch: Partial<LeavePolicyConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }));
  }

  const canGoNext = (() => {
    if (step === 0) return name.trim().length > 0 && code.trim().length > 0;
    return true;
  })();

  function addApplicabilityRule() {
    setApplicabilityRules((prev) => [...prev, { mode: "INCLUDE", dimension: "DEPARTMENT", value: "" }]);
  }
  function updateApplicabilityRule(index: number, patch: Partial<ApplicabilityRule>) {
    setApplicabilityRules((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }
  function removeApplicabilityRule(index: number) {
    setApplicabilityRules((prev) => prev.filter((_, i) => i !== index));
  }

  function applicabilityValueOptions(dimension: ApplicabilityDimension): { value: string; label: string }[] {
    switch (dimension) {
      case "BRANCH":
        return branches.map((b) => ({ value: b.id, label: b.name }));
      case "DEPARTMENT":
        return departments.map((d) => ({ value: d.id, label: d.name }));
      case "DIVISION":
        return divisions.map((d) => ({ value: d.id, label: d.name }));
      case "DESIGNATION":
        return designations.map((d) => ({ value: d, label: d }));
      case "EMPLOYMENT_TYPE":
        return employmentTypes.map((t) => ({ value: t, label: t }));
      case "EMPLOYEE":
        return employees.map((e) => ({ value: e.id, label: e.name }));
    }
  }

  function addClubbingRule() {
    patchConfig({
      clubbingRules: [...config.clubbingRules, { otherLeaveTypeId: leaveTypes[0]?.id ?? "", mode: "FORBID_COMBINE" }],
    });
  }
  function updateClubbingRule(index: number, patch: Partial<LeavePolicyConfig["clubbingRules"][number]>) {
    patchConfig({
      clubbingRules: config.clubbingRules.map((r, i) => (i === index ? { ...r, ...patch } : r)),
    });
  }
  function removeClubbingRule(index: number) {
    patchConfig({ clubbingRules: config.clubbingRules.filter((_, i) => i !== index) });
  }

  function addApprovalRoute() {
    const route: ApprovalRoute = { criteria: {}, steps: [{ sequence: 1, approverType: "MANAGER" }] };
    patchConfig({ approvalRouting: { ...config.approvalRouting, routes: [...config.approvalRouting.routes, route] } });
  }
  function updateApprovalRoute(index: number, patch: Partial<ApprovalRoute>) {
    patchConfig({
      approvalRouting: {
        ...config.approvalRouting,
        routes: config.approvalRouting.routes.map((r, i) => (i === index ? { ...r, ...patch } : r)),
      },
    });
  }
  function removeApprovalRoute(index: number) {
    patchConfig({
      approvalRouting: { ...config.approvalRouting, routes: config.approvalRouting.routes.filter((_, i) => i !== index) },
    });
  }
  function addApprovalStep(routeIndex: number) {
    const route = config.approvalRouting.routes[routeIndex];
    if (!route || route.steps.length >= 10) return;
    updateApprovalRoute(routeIndex, {
      steps: [...route.steps, { sequence: route.steps.length + 1, approverType: "MANAGER" }],
    });
  }
  function updateApprovalStep(routeIndex: number, stepIndex: number, patch: Partial<ApprovalRoute["steps"][number]>) {
    const route = config.approvalRouting.routes[routeIndex];
    if (!route) return;
    updateApprovalRoute(routeIndex, {
      steps: route.steps.map((s, i) => (i === stepIndex ? { ...s, ...patch } : s)),
    });
  }
  function removeApprovalStep(routeIndex: number, stepIndex: number) {
    const route = config.approvalRouting.routes[routeIndex];
    if (!route || route.steps.length <= 1) return;
    updateApprovalRoute(routeIndex, {
      steps: route.steps.filter((_, i) => i !== stepIndex).map((s, i) => ({ ...s, sequence: i + 1 })),
    });
  }

  async function submit() {
    setSubmitting(true);
    try {
      const res = isEditing
        ? await fetch(`/api/leave/policies/${initialPolicy!.versionId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              classification,
              unit,
              effectiveFrom: new Date(effectiveFrom).toISOString(),
              configuration: config,
              applicabilityRules: applicabilityRules.filter((r) => r.value),
            }),
          })
        : await fetch("/api/leave/policies", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name,
              code,
              icon,
              color,
              classification,
              unit,
              effectiveFrom: new Date(effectiveFrom).toISOString(),
              configuration: config,
              applicabilityRules: applicabilityRules.filter((r) => r.value),
              publishImmediately: publishNow,
            }),
          });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error?.message ?? body.error ?? `Failed to ${isEditing ? "update" : "create"} policy`);
      }
      const body = await res.json().catch(() => ({}));
      const warnings: string[] | undefined = body?.version?.warnings ?? body?.warnings;
      toast.success(isEditing ? "Leave policy updated" : "Leave policy created");
      if (warnings?.length) {
        for (const w of warnings) toast.warning(w);
      }
      router.refresh();
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Failed to ${isEditing ? "update" : "create"} policy`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-5 py-4">
      <nav aria-label="Policy wizard steps" className="flex flex-wrap gap-2 text-xs">
        {STEP_LABELS.map((label, i) => (
          // eslint-disable-next-line no-restricted-syntax -- step pill, not an action button: needs the two-state pill shape Button doesn't offer
          <button
            key={label}
            type="button"
            onClick={() => setStep(i)}
            aria-current={i === step ? "step" : undefined}
            className={
              i === step
                ? "rounded-full bg-blue-500 px-3 py-1 font-medium text-slate-900 dark:text-slate-100"
                : "rounded-full border border-slate-200 dark:border-slate-800 px-3 py-1 text-slate-500 dark:text-slate-400"
            }
          >
            {i + 1}. {label}
          </button>
        ))}
      </nav>

      {step === 0 && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="wiz-name" className="text-xs font-medium text-slate-900 dark:text-slate-100">Name</label>
              <Input id="wiz-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Annual Leave" disabled={isEditing} />
              {isEditing && <p className="text-xs text-slate-500 dark:text-slate-400">Name can&apos;t change on an existing leave type.</p>}
            </div>
            <div className="space-y-1">
              <label htmlFor="wiz-code" className="text-xs font-medium text-slate-900 dark:text-slate-100">Code</label>
              <Input id="wiz-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="AL" disabled={isEditing} />
            </div>
            <div className="space-y-1">
              <label htmlFor="wiz-classification" className="text-xs font-medium text-slate-900 dark:text-slate-100">Classification</label>
              <DropdownSelect
                id="wiz-classification"
                value={classification}
                onValueChange={(v) => setClassification(v as typeof classification)}
                options={[
                  { value: "PAID", label: "Paid" },
                  { value: "UNPAID", label: "Unpaid / LOP" },
                  { value: "ON_DUTY", label: "On Duty" },
                  { value: "RESTRICTED_HOLIDAY", label: "Restricted Holiday" },
                  { value: "PARTIALLY_PAID", label: "Partially Paid" },
                ]}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="wiz-unit" className="text-xs font-medium text-slate-900 dark:text-slate-100">Unit</label>
              <DropdownSelect
                id="wiz-unit"
                value={unit}
                onValueChange={(v) => setUnit(v as typeof unit)}
                options={[
                  { value: "DAY", label: "Day" },
                  { value: "HOUR", label: "Hour (no automatic hour-level duration calc yet — see §8)" },
                ]}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="wiz-effective-from" className="text-xs font-medium text-slate-900 dark:text-slate-100">Effective from</label>
              <Input id="wiz-effective-from" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-900 dark:text-slate-100">Icon</p>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Leave type icon">
              {ICON_OPTIONS.map((opt) => (
                // eslint-disable-next-line no-restricted-syntax -- swatch-shaped radio button, not an action button
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={icon === opt}
                  onClick={() => setIcon(opt)}
                  className={
                    icon === opt
                      ? "flex h-8 w-8 items-center justify-center rounded-lg border-2 border-blue-500 text-base"
                      : "flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-base"
                  }
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-900 dark:text-slate-100">Color</p>
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Leave type color">
              {COLOR_OPTIONS.map((opt) => (
                // eslint-disable-next-line no-restricted-syntax -- swatch-shaped radio button, not an action button
                <button
                  key={opt}
                  type="button"
                  role="radio"
                  aria-checked={color === opt}
                  aria-label={opt}
                  onClick={() => setColor(opt)}
                  style={{ backgroundColor: opt }}
                  className={color === opt ? "h-8 w-8 rounded-lg ring-2 ring-offset-2 ring-blue-500" : "h-8 w-8 rounded-lg"}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {step === 0 && (
        <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-3">
          <div className="space-y-1">
            <label htmlFor="wiz-entitlement-model" className="text-xs font-medium text-slate-900 dark:text-slate-100">Entitlement model</label>
            <DropdownSelect
              id="wiz-entitlement-model"
              value={config.entitlement.model}
              onValueChange={(v) => {
                const model = v as EntitlementConfig["model"];
                if (model === "FIXED") patchConfig({ entitlement: { model, amount: 12, creditFrequency: "MONTHLY" } });
                else if (model === "EXPERIENCE_BASED")
                  patchConfig({
                    entitlement: { model, creditFrequency: "MONTHLY", tiers: [{ minServiceMonths: 0, maxServiceMonths: null, amount: 12 }] },
                  });
                else if (model === "GRANT_BASED")
                  patchConfig({ entitlement: { model, maxGrantsPerYear: null, requiresApproval: true } });
                else
                  patchConfig({ entitlement: { model, metric: "WORKED_DAYS", creditFrequency: "MONTHLY", ratio: 1 } });
              }}
              options={[
                { value: "FIXED", label: "Fixed annual amount" },
                { value: "EXPERIENCE_BASED", label: "Experience-based tiers" },
                { value: "GRANT_BASED", label: "Manual grants only" },
                { value: "ATTENDANCE_BASED", label: "Attendance-based (manual crediting — no auto-accrual engine yet)" },
              ]}
            />
          </div>

          {config.entitlement.model === "FIXED" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="wiz-fixed-amount" className="text-xs font-medium text-slate-900 dark:text-slate-100">Annual amount (days)</label>
                <Input
                  id="wiz-fixed-amount"
                  type="number"
                  min="0"
                  value={config.entitlement.amount}
                  onChange={(e) => {
                    if (config.entitlement.model !== "FIXED") return;
                    patchConfig({ entitlement: { ...config.entitlement, amount: Number(e.target.value) || 0 } });
                  }}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="wiz-fixed-frequency" className="text-xs font-medium text-slate-900 dark:text-slate-100">Credit frequency</label>
                <DropdownSelect
                  id="wiz-fixed-frequency"
                  value={config.entitlement.creditFrequency}
                  onValueChange={(v) => {
                    if (config.entitlement.model !== "FIXED") return;
                    patchConfig({ entitlement: { ...config.entitlement, creditFrequency: v as "INSTANT" | "MONTHLY" | "QUARTERLY" | "YEARLY" } });
                  }}
                  options={[
                    { value: "INSTANT", label: "Instant (granted in full immediately)" },
                    { value: "MONTHLY", label: "Monthly" },
                    { value: "QUARTERLY", label: "Quarterly" },
                    { value: "YEARLY", label: "Yearly" },
                  ]}
                />
              </div>
            </div>
          )}

          {config.entitlement.model === "EXPERIENCE_BASED" && (
            <div className="space-y-3">
              <div className="space-y-1 sm:w-64">
                <label htmlFor="wiz-exp-frequency" className="text-xs font-medium text-slate-900 dark:text-slate-100">Credit frequency</label>
                <DropdownSelect
                  id="wiz-exp-frequency"
                  value={config.entitlement.creditFrequency}
                  onValueChange={(v) => {
                    if (config.entitlement.model !== "EXPERIENCE_BASED") return;
                    patchConfig({ entitlement: { ...config.entitlement, creditFrequency: v as "MONTHLY" | "YEARLY" } });
                  }}
                  options={[
                    { value: "MONTHLY", label: "Monthly" },
                    { value: "YEARLY", label: "Yearly" },
                  ]}
                />
              </div>
              <p className="text-xs font-medium text-slate-900 dark:text-slate-100">Service tiers</p>
              {config.entitlement.tiers.map((tier, i) => (
                <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-4 sm:items-end">
                  <div className="space-y-1">
                    <label className="text-xs text-slate-500 dark:text-slate-400">Min service (months)</label>
                    <Input
                      type="number"
                      min="0"
                      value={tier.minServiceMonths}
                      onChange={(e) => {
                        if (config.entitlement.model !== "EXPERIENCE_BASED") return;
                        const tiers = [...config.entitlement.tiers];
                        tiers[i] = { ...tier, minServiceMonths: Number(e.target.value) || 0 };
                        patchConfig({ entitlement: { ...config.entitlement, tiers } });
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-slate-500 dark:text-slate-400">Max service (blank = no cap)</label>
                    <Input
                      type="number"
                      min="0"
                      value={tier.maxServiceMonths ?? ""}
                      placeholder="No cap"
                      onChange={(e) => {
                        if (config.entitlement.model !== "EXPERIENCE_BASED") return;
                        const tiers = [...config.entitlement.tiers];
                        tiers[i] = { ...tier, maxServiceMonths: e.target.value ? Number(e.target.value) : null };
                        patchConfig({ entitlement: { ...config.entitlement, tiers } });
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-slate-500 dark:text-slate-400">Annual amount</label>
                    <Input
                      type="number"
                      min="0"
                      value={tier.amount}
                      onChange={(e) => {
                        if (config.entitlement.model !== "EXPERIENCE_BASED") return;
                        const tiers = [...config.entitlement.tiers];
                        tiers[i] = { ...tier, amount: Number(e.target.value) || 0 };
                        patchConfig({ entitlement: { ...config.entitlement, tiers } });
                      }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (config.entitlement.model !== "EXPERIENCE_BASED" || config.entitlement.tiers.length <= 1) return;
                      patchConfig({ entitlement: { ...config.entitlement, tiers: config.entitlement.tiers.filter((_, idx) => idx !== i) } });
                    }}
                  >
                    Remove tier
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  if (config.entitlement.model !== "EXPERIENCE_BASED") return;
                  const lastTier = config.entitlement.tiers[config.entitlement.tiers.length - 1];
                  patchConfig({
                    entitlement: {
                      ...config.entitlement,
                      tiers: [...config.entitlement.tiers, { minServiceMonths: (lastTier?.maxServiceMonths ?? 0), maxServiceMonths: null, amount: lastTier?.amount ?? 12 }],
                    },
                  });
                }}
              >
                + Add tier
              </Button>
            </div>
          )}

          {config.entitlement.model === "GRANT_BASED" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="wiz-grant-max" className="text-xs font-medium text-slate-900 dark:text-slate-100">Max grants per year (blank = unlimited)</label>
                <Input
                  id="wiz-grant-max"
                  type="number"
                  min="0"
                  value={config.entitlement.maxGrantsPerYear ?? ""}
                  onChange={(e) => {
                    if (config.entitlement.model !== "GRANT_BASED") return;
                    patchConfig({ entitlement: { ...config.entitlement, maxGrantsPerYear: e.target.value ? Number(e.target.value) : null } });
                  }}
                />
              </div>
              <div className="self-end pb-2">
                <NeonCheckbox
                  id="wiz-grant-approval"
                  checked={config.entitlement.requiresApproval}
                  onChange={(e) => {
                    if (config.entitlement.model !== "GRANT_BASED") return;
                    patchConfig({ entitlement: { ...config.entitlement, requiresApproval: e.target.checked } });
                  }}
                  label="Grants require approval"
                />
              </div>
            </div>
          )}

          {config.entitlement.model === "ATTENDANCE_BASED" && (
            <div className="space-y-3">
              <p role="alert" className="rounded-lg border border-amber-600 dark:border-amber-400 bg-amber-500 p-3 text-xs text-slate-900 dark:text-slate-100">
                ⚠ No automatic attendance-linked accrual engine exists yet. This model&apos;s metric/ratio are recorded but
                balances under this policy will not increase unless credited manually via a leave grant or ledger
                adjustment — the same warning is shown again when you publish this policy.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1">
                  <label htmlFor="wiz-att-metric" className="text-xs font-medium text-slate-900 dark:text-slate-100">Metric</label>
                  <DropdownSelect
                    id="wiz-att-metric"
                    value={config.entitlement.metric}
                    onValueChange={(v) => {
                      if (config.entitlement.model !== "ATTENDANCE_BASED") return;
                      patchConfig({ entitlement: { ...config.entitlement, metric: v as "PAYABLE_DAYS" | "WORKED_DAYS" | "PAYABLE_HOURS" | "OVERTIME_HOURS" } });
                    }}
                    options={[
                      { value: "PAYABLE_DAYS", label: "Payable days" },
                      { value: "WORKED_DAYS", label: "Worked days" },
                      { value: "PAYABLE_HOURS", label: "Payable hours" },
                      { value: "OVERTIME_HOURS", label: "Overtime hours" },
                    ]}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="wiz-att-frequency" className="text-xs font-medium text-slate-900 dark:text-slate-100">Credit frequency</label>
                  <DropdownSelect
                    id="wiz-att-frequency"
                    value={config.entitlement.creditFrequency}
                    onValueChange={(v) => {
                      if (config.entitlement.model !== "ATTENDANCE_BASED") return;
                      patchConfig({ entitlement: { ...config.entitlement, creditFrequency: v as "WEEKLY" | "MONTHLY" | "QUARTERLY" | "YEARLY" } });
                    }}
                    options={[
                      { value: "WEEKLY", label: "Weekly" },
                      { value: "MONTHLY", label: "Monthly" },
                      { value: "QUARTERLY", label: "Quarterly" },
                      { value: "YEARLY", label: "Yearly" },
                    ]}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="wiz-att-ratio" className="text-xs font-medium text-slate-900 dark:text-slate-100">Ratio (units credited per metric unit)</label>
                  <Input
                    id="wiz-att-ratio"
                    type="number"
                    min="0"
                    step="0.01"
                    value={config.entitlement.ratio}
                    onChange={(e) => {
                      if (config.entitlement.model !== "ATTENDANCE_BASED") return;
                      patchConfig({ entitlement: { ...config.entitlement, ratio: Number(e.target.value) || 0 } });
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Proration & reset</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="wiz-proration-strategy" className="text-xs font-medium text-slate-900 dark:text-slate-100">Proration strategy</label>
              <DropdownSelect
                id="wiz-proration-strategy"
                value={config.proration.strategy}
                onValueChange={(v) => patchConfig({ proration: { ...config.proration, strategy: v as "NONE" | "START_OF_POLICY" | "START_AND_END" } })}
                options={[
                  { value: "NONE", label: "None — full entitlement regardless of join date" },
                  { value: "START_OF_POLICY", label: "Prorate from policy start" },
                  { value: "START_AND_END", label: "Prorate at both start and exit" },
                ]}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="wiz-proration-rounding" className="text-xs font-medium text-slate-900 dark:text-slate-100">Proration rounding</label>
              <DropdownSelect
                id="wiz-proration-rounding"
                value={config.proration.rounding}
                onValueChange={(v) => patchConfig({ proration: { ...config.proration, rounding: v as "NEAREST" | "UP" | "DOWN" } })}
                options={[
                  { value: "NEAREST", label: "Nearest" },
                  { value: "UP", label: "Round up" },
                  { value: "DOWN", label: "Round down" },
                ]}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="wiz-reset-cadence" className="text-xs font-medium text-slate-900 dark:text-slate-100">Reset cadence</label>
              <DropdownSelect
                id="wiz-reset-cadence"
                value={config.reset.cadence}
                onValueChange={(v) => patchConfig({ reset: { ...config.reset, cadence: v as LeavePolicyConfig["reset"]["cadence"] } })}
                options={[
                  { value: "CALENDAR_YEAR", label: "Calendar year (Jan 1)" },
                  { value: "FINANCIAL_YEAR", label: "Financial year" },
                  { value: "ANNIVERSARY", label: "Employee join-date anniversary" },
                  { value: "MONTHLY", label: "Monthly" },
                  { value: "NONE", label: "Never resets" },
                ]}
              />
            </div>
            {config.reset.cadence === "FINANCIAL_YEAR" && (
              <div className="space-y-1">
                <label htmlFor="wiz-fy-start" className="text-xs font-medium text-slate-900 dark:text-slate-100">Financial year start month</label>
                <Input
                  id="wiz-fy-start"
                  type="number"
                  min="1"
                  max="12"
                  value={config.reset.financialYearStartMonth ?? 4}
                  onChange={(e) => patchConfig({ reset: { ...config.reset, financialYearStartMonth: Number(e.target.value) || 4 } })}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Carry-forward & encashment</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="wiz-cf-mode" className="text-xs font-medium text-slate-900 dark:text-slate-100">Carry-forward mode</label>
              <DropdownSelect
                id="wiz-cf-mode"
                value={config.carryForward.mode}
                onValueChange={(v) => patchConfig({ carryForward: { ...config.carryForward, mode: v as LeavePolicyConfig["carryForward"]["mode"] } })}
                options={[
                  { value: "NONE", label: "No carry-forward" },
                  { value: "ALL", label: "Carry forward everything" },
                  { value: "FIXED_MAX", label: "Fixed max units" },
                  { value: "PERCENTAGE", label: "Percentage of balance" },
                ]}
              />
            </div>
            {config.carryForward.mode === "FIXED_MAX" && (
              <div className="space-y-1">
                <label htmlFor="wiz-cf-fixed-max" className="text-xs font-medium text-slate-900 dark:text-slate-100">Max units</label>
                <Input
                  id="wiz-cf-fixed-max"
                  type="number"
                  min="0"
                  value={config.carryForward.fixedMax ?? 0}
                  onChange={(e) => patchConfig({ carryForward: { ...config.carryForward, fixedMax: Number(e.target.value) || 0 } })}
                />
              </div>
            )}
            {config.carryForward.mode === "PERCENTAGE" && (
              <div className="space-y-1">
                <label htmlFor="wiz-cf-percentage" className="text-xs font-medium text-slate-900 dark:text-slate-100">Percentage</label>
                <Input
                  id="wiz-cf-percentage"
                  type="number"
                  min="0"
                  max="100"
                  value={config.carryForward.percentage ?? 0}
                  onChange={(e) => patchConfig({ carryForward: { ...config.carryForward, percentage: Number(e.target.value) || 0 } })}
                />
              </div>
            )}
            {config.carryForward.mode !== "NONE" && (
              <div className="space-y-1">
                <label htmlFor="wiz-cf-expiry" className="text-xs font-medium text-slate-900 dark:text-slate-100">Expiry after (days, blank = never)</label>
                <Input
                  id="wiz-cf-expiry"
                  type="number"
                  min="0"
                  value={config.carryForward.expiryAfterDays ?? ""}
                  placeholder="Never"
                  onChange={(e) => patchConfig({ carryForward: { ...config.carryForward, expiryAfterDays: e.target.value ? Number(e.target.value) : null } })}
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="wiz-enc-mode" className="text-xs font-medium text-slate-900 dark:text-slate-100">Encashment mode</label>
              <DropdownSelect
                id="wiz-enc-mode"
                value={config.encashment.mode}
                onValueChange={(v) => patchConfig({ encashment: { ...config.encashment, mode: v as LeavePolicyConfig["encashment"]["mode"] } })}
                options={[
                  { value: "DISABLED", label: "Disabled" },
                  { value: "EMPLOYEE_INITIATED", label: "Employee can request anytime" },
                  { value: "AUTO_AT_RESET", label: "Automatic at reset" },
                  { value: "HR_INITIATED", label: "HR-initiated only" },
                  { value: "ON_EXIT", label: "On exit only" },
                ]}
              />
            </div>
            {config.encashment.mode !== "DISABLED" && (
              <>
                <div className="space-y-1">
                  <label htmlFor="wiz-enc-max" className="text-xs font-medium text-slate-900 dark:text-slate-100">Max encashable units (blank = no cap)</label>
                  <Input
                    id="wiz-enc-max"
                    type="number"
                    min="0"
                    value={config.encashment.maxEncashableUnits ?? ""}
                    onChange={(e) => patchConfig({ encashment: { ...config.encashment, maxEncashableUnits: e.target.value ? Number(e.target.value) : undefined } })}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="wiz-enc-min-retained" className="text-xs font-medium text-slate-900 dark:text-slate-100">Min balance retained</label>
                  <Input
                    id="wiz-enc-min-retained"
                    type="number"
                    min="0"
                    value={config.encashment.minBalanceRetained}
                    onChange={(e) => patchConfig({ encashment: { ...config.encashment, minBalanceRetained: Number(e.target.value) || 0 } })}
                  />
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="wiz-negative-mode" className="text-xs font-medium text-slate-900 dark:text-slate-100">Negative-balance handling</label>
              <DropdownSelect
                id="wiz-negative-mode"
                value={config.negativeLeave.mode}
                onValueChange={(v) => patchConfig({ negativeLeave: { ...config.negativeLeave, mode: v as LeavePolicyConfig["negativeLeave"]["mode"] } })}
                options={[
                  { value: "REJECT", label: "Reject the request" },
                  { value: "ALLOW_UNLIMITED", label: "Allow unlimited negative balance" },
                  { value: "ALLOW_WITHIN_LIMIT", label: "Allow up to a limit" },
                  { value: "CONVERT_EXCESS_TO_LOP", label: "Convert excess to loss-of-pay" },
                ]}
              />
            </div>
            {config.negativeLeave.mode === "ALLOW_WITHIN_LIMIT" && (
              <div className="space-y-1">
                <label htmlFor="wiz-negative-limit" className="text-xs font-medium text-slate-900 dark:text-slate-100">Negative limit</label>
                <Input
                  id="wiz-negative-limit"
                  type="number"
                  min="0"
                  value={config.negativeLeave.limit ?? 0}
                  onChange={(e) => patchConfig({ negativeLeave: { ...config.negativeLeave, limit: Number(e.target.value) || 0 } })}
                />
              </div>
            )}
            <div className="space-y-1">
              <label htmlFor="wiz-max-balance" className="text-xs font-medium text-slate-900 dark:text-slate-100">Max balance cap (blank = no cap)</label>
              <Input
                id="wiz-max-balance"
                type="number"
                min="0"
                value={config.maxBalance ?? ""}
                onChange={(e) => patchConfig({ maxBalance: e.target.value ? Number(e.target.value) : null })}
              />
            </div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No rules = applies to everyone in the org. INCLUDE rules within the same dimension are OR&apos;d together;
            different dimensions with at least one INCLUDE rule must all match (AND). Any EXCLUDE match disqualifies
            regardless of INCLUDE matches.
          </p>
          {applicabilityRules.map((rule, i) => (
            <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-4 sm:items-end">
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-slate-400">Mode</label>
                <DropdownSelect
                  value={rule.mode}
                  onValueChange={(v) => updateApplicabilityRule(i, { mode: v as "INCLUDE" | "EXCLUDE" })}
                  options={[
                    { value: "INCLUDE", label: "Include" },
                    { value: "EXCLUDE", label: "Exclude" },
                  ]}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-slate-400">Dimension</label>
                <DropdownSelect
                  value={rule.dimension}
                  onValueChange={(v) => updateApplicabilityRule(i, { dimension: v as ApplicabilityDimension, value: "" })}
                  options={Object.entries(DIMENSION_LABELS).map(([value, label]) => ({ value, label }))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-slate-400">Value</label>
                <DropdownSelect
                  value={rule.value}
                  onValueChange={(v) => updateApplicabilityRule(i, { value: v })}
                  options={applicabilityValueOptions(rule.dimension)}
                />
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => removeApplicabilityRule(i)}>
                Remove
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addApplicabilityRule}>
            + Add rule
          </Button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Record-level restrictions</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label htmlFor="wiz-r-max-consecutive" className="text-xs font-medium text-slate-900 dark:text-slate-100">Max consecutive units</label>
              <Input
                id="wiz-r-max-consecutive"
                type="number"
                min="0"
                value={config.restrictions.maxConsecutiveUnits ?? ""}
                onChange={(e) => patchConfig({ restrictions: { ...config.restrictions, maxConsecutiveUnits: e.target.value ? Number(e.target.value) : undefined } })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="wiz-r-max-occurrences" className="text-xs font-medium text-slate-900 dark:text-slate-100">Max occurrences per year</label>
              <Input
                id="wiz-r-max-occurrences"
                type="number"
                min="0"
                value={config.restrictions.maxOccurrencesPerYear ?? ""}
                onChange={(e) => patchConfig({ restrictions: { ...config.restrictions, maxOccurrencesPerYear: e.target.value ? Number(e.target.value) : undefined } })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="wiz-r-min-notice" className="text-xs font-medium text-slate-900 dark:text-slate-100">Minimum notice (days)</label>
              <Input
                id="wiz-r-min-notice"
                type="number"
                min="0"
                value={config.restrictions.minNoticeDays ?? ""}
                onChange={(e) => patchConfig({ restrictions: { ...config.restrictions, minNoticeDays: e.target.value ? Number(e.target.value) : undefined } })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="wiz-r-max-advance" className="text-xs font-medium text-slate-900 dark:text-slate-100">Max advance booking (days)</label>
              <Input
                id="wiz-r-max-advance"
                type="number"
                min="0"
                value={config.restrictions.maxAdvanceBookingDays ?? ""}
                onChange={(e) => patchConfig({ restrictions: { ...config.restrictions, maxAdvanceBookingDays: e.target.value ? Number(e.target.value) : undefined } })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="wiz-r-waiting-period" className="text-xs font-medium text-slate-900 dark:text-slate-100">Waiting period after joining (days)</label>
              <Input
                id="wiz-r-waiting-period"
                type="number"
                min="0"
                value={config.restrictions.waitingPeriodAfterJoiningDays}
                onChange={(e) => patchConfig({ restrictions: { ...config.restrictions, waitingPeriodAfterJoiningDays: Number(e.target.value) || 0 } })}
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="wiz-r-attachment" className="text-xs font-medium text-slate-900 dark:text-slate-100">Require attachment</label>
              <DropdownSelect
                id="wiz-r-attachment"
                value={config.restrictions.requireAttachment}
                onValueChange={(v) => patchConfig({ restrictions: { ...config.restrictions, requireAttachment: v as "NEVER" | "ALWAYS" | "ABOVE_THRESHOLD" } })}
                options={[
                  { value: "NEVER", label: "Never" },
                  { value: "ALWAYS", label: "Always" },
                  { value: "ABOVE_THRESHOLD", label: "Above a threshold" },
                ]}
              />
            </div>
            {config.restrictions.requireAttachment === "ABOVE_THRESHOLD" && (
              <div className="space-y-1">
                <label htmlFor="wiz-r-attachment-threshold" className="text-xs font-medium text-slate-900 dark:text-slate-100">Attachment threshold (units)</label>
                <Input
                  id="wiz-r-attachment-threshold"
                  type="number"
                  min="0"
                  value={config.restrictions.attachmentThresholdUnits ?? ""}
                  onChange={(e) => patchConfig({ restrictions: { ...config.restrictions, attachmentThresholdUnits: e.target.value ? Number(e.target.value) : undefined } })}
                />
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-4">
            <NeonCheckbox
              id="wiz-r-past-dated"
              checked={config.restrictions.allowPastDated}
              onChange={(e) => patchConfig({ restrictions: { ...config.restrictions, allowPastDated: e.target.checked } })}
              label="Allow past-dated requests"
            />
            <NeonCheckbox
              id="wiz-r-same-day"
              checked={config.restrictions.allowSameDay}
              onChange={(e) => patchConfig({ restrictions: { ...config.restrictions, allowSameDay: e.target.checked } })}
              label="Allow same-day requests"
            />
            <NeonCheckbox
              id="wiz-r-probation"
              checked={config.restrictions.allowDuringProbation}
              onChange={(e) => patchConfig({ restrictions: { ...config.restrictions, allowDuringProbation: e.target.checked } })}
              label="Allow during probation"
            />
            <NeonCheckbox
              id="wiz-r-reason"
              checked={config.restrictions.requireReason}
              onChange={(e) => patchConfig({ restrictions: { ...config.restrictions, requireReason: e.target.checked } })}
              label="Require a reason"
            />
          </div>

          <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
            <NeonCheckbox
              id="wiz-sandwich-enabled"
              checked={config.sandwich.enabled}
              onChange={(e) => patchConfig({ sandwich: { ...config.sandwich, enabled: e.target.checked } })}
              label="Enable sandwich rule (non-working days between/adjacent to leave count as leave)"
            />
            {config.sandwich.enabled && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <NeonCheckbox
                  id="wiz-sandwich-weekends"
                  checked={config.sandwich.includeWeekends}
                  onChange={(e) => patchConfig({ sandwich: { ...config.sandwich, includeWeekends: e.target.checked } })}
                  label="Include weekends"
                />
                <NeonCheckbox
                  id="wiz-sandwich-holidays"
                  checked={config.sandwich.includeHolidays}
                  onChange={(e) => patchConfig({ sandwich: { ...config.sandwich, includeHolidays: e.target.checked } })}
                  label="Include holidays"
                />
                <div className="space-y-1">
                  <label htmlFor="wiz-sandwich-threshold" className="text-xs font-medium text-slate-900 dark:text-slate-100">Activation threshold (units)</label>
                  <Input
                    id="wiz-sandwich-threshold"
                    type="number"
                    min="0"
                    value={config.sandwich.activationThresholdUnits}
                    onChange={(e) => patchConfig({ sandwich: { ...config.sandwich, activationThresholdUnits: Number(e.target.value) || 0 } })}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Clubbing policy</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Controls how this leave type interacts with requests of OTHER leave types nearby in date. FORBID_COMBINE
            blocks an overlapping request; FORBID_ADJACENT blocks a request separated from the other type only by
            non-working days; REQUIRE_APPROVAL_IF_COMBINED flags it for manual review instead of hard-blocking.
          </p>
          {config.clubbingRules.map((rule, i) => (
            <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:items-end">
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-slate-400">Other leave type</label>
                <DropdownSelect
                  value={rule.otherLeaveTypeId}
                  onValueChange={(v) => updateClubbingRule(i, { otherLeaveTypeId: v })}
                  options={leaveTypes.map((lt) => ({ value: lt.id, label: lt.name }))}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-slate-400">Rule</label>
                <DropdownSelect
                  value={rule.mode}
                  onValueChange={(v) => updateClubbingRule(i, { mode: v as LeavePolicyConfig["clubbingRules"][number]["mode"] })}
                  options={[
                    { value: "FORBID_COMBINE", label: "Forbid overlapping" },
                    { value: "FORBID_ADJACENT", label: "Forbid adjacent" },
                    { value: "REQUIRE_APPROVAL_IF_COMBINED", label: "Flag for approval if combined" },
                  ]}
                />
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => removeClubbingRule(i)}>
                Remove
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" size="sm" onClick={addClubbingRule} disabled={leaveTypes.length === 0}>
            + Add clubbing rule
          </Button>
          {leaveTypes.length === 0 && (
            <p className="text-xs text-slate-500 dark:text-slate-400">No other leave types exist yet to club against.</p>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4 border-t border-slate-200 dark:border-slate-800 pt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Approval routing</p>
          <NeonCheckbox
            id="wiz-auto-approve"
            checked={config.approvalRouting.autoApprove}
            onChange={(e) => patchConfig({ approvalRouting: { ...config.approvalRouting, autoApprove: e.target.checked } })}
            label="Auto-approve (skip manual approval entirely)"
          />

          {!config.approvalRouting.autoApprove && (
            <div className="space-y-4">
              {config.approvalRouting.routes.map((route, ri) => (
                <div key={ri} className="space-y-2 rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100">Route {ri + 1}</p>
                    {config.approvalRouting.routes.length > 1 && (
                      <Button type="button" variant="outline" size="sm" onClick={() => removeApprovalRoute(ri)}>
                        Remove route
                      </Button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 dark:text-slate-400">Applies when units &le;</label>
                      <Input
                        type="number"
                        min="0"
                        value={route.criteria.maxUnits ?? ""}
                        placeholder="Any"
                        onChange={(e) => updateApprovalRoute(ri, { criteria: { ...route.criteria, maxUnits: e.target.value ? Number(e.target.value) : undefined } })}
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-slate-500 dark:text-slate-400">Applies when units &ge;</label>
                      <Input
                        type="number"
                        min="0"
                        value={route.criteria.minUnits ?? ""}
                        placeholder="Any"
                        onChange={(e) => updateApprovalRoute(ri, { criteria: { ...route.criteria, minUnits: e.target.value ? Number(e.target.value) : undefined } })}
                      />
                    </div>
                    <div className="self-end pb-2">
                      <NeonCheckbox
                        checked={route.criteria.requiresLop ?? false}
                        onChange={(e) => updateApprovalRoute(ri, { criteria: { ...route.criteria, requiresLop: e.target.checked } })}
                        label="Only when LOP is involved"
                      />
                    </div>
                  </div>

                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">Steps (in sequence)</p>
                  {route.steps.map((s, si) => (
                    <div key={si} className="grid grid-cols-1 gap-2 sm:grid-cols-4 sm:items-end">
                      <div className="space-y-1">
                        <label className="text-xs text-slate-500 dark:text-slate-400">Step {s.sequence}: approver type</label>
                        <DropdownSelect
                          value={s.approverType}
                          onValueChange={(v) => updateApprovalStep(ri, si, { approverType: v as LeavePolicyConfig["approvalRouting"]["routes"][number]["steps"][number]["approverType"], roleId: undefined, userId: undefined })}
                          options={[
                            { value: "MANAGER", label: "Direct manager" },
                            { value: "MANAGERS_MANAGER", label: "Manager's manager" },
                            { value: "DEPARTMENT_HEAD", label: "Department head" },
                            { value: "ROLE", label: "Anyone with a specific role" },
                            { value: "NAMED_USER", label: "Named employee" },
                            { value: "HR", label: "HR" },
                          ]}
                        />
                      </div>
                      {s.approverType === "ROLE" && (
                        <div className="space-y-1">
                          <label className="text-xs text-slate-500 dark:text-slate-400">Role</label>
                          <DropdownSelect
                            value={s.roleId ?? ""}
                            onValueChange={(v) => updateApprovalStep(ri, si, { roleId: v })}
                            options={roles.map((r) => ({ value: r.id, label: r.name }))}
                          />
                        </div>
                      )}
                      {s.approverType === "NAMED_USER" && (
                        <div className="space-y-1">
                          <label className="text-xs text-slate-500 dark:text-slate-400">Employee</label>
                          <DropdownSelect
                            value={s.userId ?? ""}
                            onValueChange={(v) => updateApprovalStep(ri, si, { userId: v })}
                            options={employees.map((e) => ({ value: e.id, label: e.name }))}
                          />
                        </div>
                      )}
                      {route.steps.length > 1 && (
                        <Button type="button" variant="outline" size="sm" onClick={() => removeApprovalStep(ri, si)}>
                          Remove step
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={() => addApprovalStep(ri)} disabled={route.steps.length >= 10}>
                    + Add step
                  </Button>
                </div>
              ))}
              <Button type="button" variant="outline" size="sm" onClick={addApprovalRoute}>
                + Add another route (different criteria, e.g. a separate route for large requests)
              </Button>

              <div className="flex flex-wrap items-end gap-4 border-t border-slate-200 dark:border-slate-800 pt-3">
                <NeonCheckbox
                  id="wiz-mandatory-approval-comment"
                  checked={config.approvalRouting.mandatoryApprovalComment}
                  onChange={(e) => patchConfig({ approvalRouting: { ...config.approvalRouting, mandatoryApprovalComment: e.target.checked } })}
                  label="Require a comment on approval"
                />
                <NeonCheckbox
                  id="wiz-mandatory-rejection-comment"
                  checked={config.approvalRouting.mandatoryRejectionComment}
                  onChange={(e) => patchConfig({ approvalRouting: { ...config.approvalRouting, mandatoryRejectionComment: e.target.checked } })}
                  label="Require a comment on rejection"
                />
                <div className="space-y-1">
                  <label htmlFor="wiz-sla-hours" className="text-xs font-medium text-slate-900 dark:text-slate-100">SLA (hours, blank = none)</label>
                  <Input
                    id="wiz-sla-hours"
                    type="number"
                    min="0"
                    value={config.approvalRouting.slaHours ?? ""}
                    onChange={(e) => patchConfig({ approvalRouting: { ...config.approvalRouting, slaHours: e.target.value ? Number(e.target.value) : undefined } })}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-3 border-t border-slate-200 dark:border-slate-800 pt-4">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-xs text-slate-900 dark:text-slate-100">
            <p className="mb-2 font-medium">
              <span className="mr-1" style={{ color }}>{icon}</span>
              {name || "(unnamed)"} ({code || "?"}) — {classification}, unit {unit}
            </p>
            <p>Entitlement: {config.entitlement.model}</p>
            <p>Proration: {config.proration.strategy}, rounding {config.proration.rounding}</p>
            <p>Reset: {config.reset.cadence}</p>
            <p>Carry-forward: {config.carryForward.mode}{config.carryForward.expiryAfterDays != null ? `, expires after ${config.carryForward.expiryAfterDays}d` : ""}</p>
            <p>Encashment: {config.encashment.mode}</p>
            <p>Negative balance: {config.negativeLeave.mode}</p>
            <p>Applicability rules: {applicabilityRules.filter((r) => r.value).length || "none — applies to everyone"}</p>
            <p>Sandwich rule: {config.sandwich.enabled ? "enabled" : "disabled"}</p>
            <p>Clubbing rules: {config.clubbingRules.length}</p>
            <p>Approval: {config.approvalRouting.autoApprove ? "auto-approve" : `${config.approvalRouting.routes.length} route(s)`}</p>
          </div>
          {!isEditing && (
            <NeonCheckbox
              id="wiz-publish-now"
              checked={publishNow}
              onChange={(e) => setPublishNow(e.target.checked)}
              label="Publish immediately (uncheck to save as draft for further review)"
            />
          )}
          {isEditing && (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Saves back into this draft version. Publish it from the policies table when ready.
            </p>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 pt-3">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <div className="flex gap-2">
          {step > 0 && (
            <Button type="button" variant="outline" onClick={() => setStep((s) => s - 1)}>
              Back
            </Button>
          )}
          {step < STEP_LABELS.length - 1 ? (
            <Button type="button" onClick={() => setStep((s) => s + 1)} disabled={!canGoNext}>
              Next
            </Button>
          ) : (
            <Button type="button" onClick={submit} disabled={submitting}>
              {isEditing ? "Save changes" : publishNow ? "Create & Publish" : "Save as Draft"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
