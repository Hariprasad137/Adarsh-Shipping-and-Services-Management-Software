/**
 * Default KPI policy + the starter department KPI catalogue.
 *
 * Consumed by `prisma/seed.ts` (initial org setup), the demo controls, and as
 * the in-memory fallback when an org has no published `KpiPolicyVersion` yet.
 * Everything here is data — changing a KPI never needs a code change (spec §13).
 */

import type {
  BonusRule,
  DeductionConfig,
  PerformanceSlab,
  PointsBasis,
} from "./types";

export const DEFAULT_MONTHLY_TARGET = 20000;
export const DEFAULT_ANNUAL_TARGET = 240000;
export const DEFAULT_APPRAISAL_WEIGHT_SYSTEM = 60;
export const DEFAULT_APPRAISAL_WEIGHT_HUMAN = 40;

/** spec §4 performance bands. */
export const DEFAULT_SLABS: PerformanceSlab[] = [
  { label: "Exceptional / Outperformer", minPoints: 23000, tone: "positive" },
  { label: "Excellent", minPoints: 22000, maxPoints: 22999, tone: "positive" },
  { label: "Meets / Exceeds Standard", minPoints: 20000, maxPoints: 21999, tone: "positive" },
  { label: "Below Standard", minPoints: 18000, maxPoints: 19999, tone: "warning" },
  { label: "Needs Significant Improvement", minPoints: 15000, maxPoints: 17999, tone: "warning" },
  { label: "Serious Performance Concern", minPoints: 0, maxPoints: 14999, tone: "danger" },
];

export const DEFAULT_BONUS_RULES: BonusRule[] = [
  {
    code: "PERFECT_ATTENDANCE",
    label: "Perfect attendance & commitment bonus",
    kpiCode: "ATT_COMMITMENT",
    type: "PERFECT_ATTENDANCE_PCT",
    params: { threshold: 1, pct: 0.1 },
  },
];

export const DEFAULT_DEDUCTIONS: DeductionConfig = {
  // Statutory / company-approved categories are handled by policy, not penalised
  // automatically (spec §15). Matched case-insensitively against LeaveType.name
  // and LeaveType.code.
  exemptLeaveTypes: [
    "ML",
    "Maternity Leave",
    "Paternity Leave",
    "Bereavement Leave",
    "Special Leave",
    "Comp Off",
    "Compensatory Off",
  ],
  rules: [
    { code: "MISSING_WORK_REPORT", label: "Missing work report", perUnitPoints: 500 },
    { code: "UNAPPROVED_LEAVE_DAY", label: "Unapproved leave day", perUnitPoints: 300 },
    { code: "LEAVE_DAY", label: "Leave day", perUnitPoints: 100 },
    { code: "LATE_ARRIVAL", label: "Late arrival", perUnitPoints: 50 },
  ],
};

export type PolicySection = { title: string; body: string };

/** The employee-facing KPI & Performance policy (spec §20). Rendered as a
 *  readable document on /ams/kpi/policy; every published version is retained. */
export const DEFAULT_POLICY_CONTENT: { sections: PolicySection[] } = {
  sections: [
    {
      title: "Purpose",
      body: "This system measures performance from work actually recorded inside the Monolith Engine. It exists to reduce manual reporting, remove unnecessary subjective scoring, and give management reliable, evidence-based information for development and appraisal decisions.",
    },
    {
      title: "Who is covered",
      body: "All employees, Team Leaders and Managers, across every department. Directors and management roles are covered where a KPI set is defined for them.",
    },
    {
      title: "What is measured",
      body: "Attendance and punctuality, working hours, leave, daily work reports, tasks completed and their timeliness, and department work such as leads and follow-ups, quotations, customs jobs and filings, invoices and reconciliations, recruitment turnaround, and appraisal participation. At least 90% of inputs are collected automatically; the remainder is a controlled manual evaluation.",
    },
    {
      title: "How KPIs are calculated",
      body: "Each KPI has a points formula (a fixed allocation reduced by deductions, points per unit of output, or achievement against a target). Automatic KPIs read source records for the month; a KPI whose source has no data is recorded as zero and excluded from the total rather than being awarded full marks. Every figure is itemised in your monthly breakdown.",
    },
    {
      title: "Monthly and annual targets",
      body: `The standard monthly target is ${DEFAULT_MONTHLY_TARGET.toLocaleString()} points (${DEFAULT_ANNUAL_TARGET.toLocaleString()} for the year). An employee at roughly the monthly target is a standard, good performer. Performance above the standard contributes positively toward positional growth, increments and appraisal outcomes.`,
    },
    {
      title: "Performance bands",
      body: "Monthly totals map to bands from “Serious performance concern” through “Meets / exceeds standard” to “Exceptional / outperformer”. The exact ranges are shown above and are configurable per policy version.",
    },
    {
      title: "KPI categories",
      body: "KPIs are grouped as common (everyone), department-specific, and role overlays for Managers and Team Leaders. Managers and Team Leaders also carry team-performance KPIs derived from their reporting employees' results.",
    },
    {
      title: "Department-specific KPIs",
      body: "Departments do fundamentally different work, so their KPIs differ — for example documentation accuracy and filing discipline for Customs Documentation, clearance turnaround and delay rate for Operations, collection follow-up and reconciliation for Accounts, leads and conversion for Sales.",
    },
    {
      title: "Role-specific KPIs",
      body: "Employees are measured mainly on individual productivity, quality, timeliness, attendance and compliance. Team Leaders add task allocation, follow-up management and quality control. Managers add department KPI achievement, team productivity and SLA, employee development and review completion. Employees are never scored against Manager-level responsibilities.",
    },
    {
      title: "Attendance rules",
      body: "Present, absent, late arrival, early departure, working hours and missing attendance are read automatically. The system distinguishes employee-controlled behaviour from approved organisational exceptions. Approved statutory, company-approved, medical and special leave are handled per company policy, not automatically penalised.",
    },
    {
      title: "Leave rules",
      body: "Approved leave in exempt categories does not reduce your score. Non-exempt approved leave carries a small per-day deduction. Unapproved absence carries a larger per-day deduction. Repeated attendance issues are surfaced for review.",
    },
    {
      title: "Work-report rules",
      body: "A working day with no submitted work report is a configurable point deduction. Absent days and approved-leave days are not counted as missing reports.",
    },
    {
      title: "Bonus points",
      body: "Positive behaviour is recognised. A full month of attendance with no unapproved leave earns a commitment bonus against the attendance allocation (currently 10%). The system prevents disproportionate gains from simply avoiding legitimate leave.",
    },
    {
      title: "Deduction rules",
      body: "Deductions are defined in the policy — missing work reports, unapproved leave days, late arrivals and similar — and are always itemised in the monthly breakdown with the count and the per-unit value.",
    },
    {
      title: "Appraisal weightage",
      body: `The final appraisal score is ${DEFAULT_APPRAISAL_WEIGHT_SYSTEM}% system-generated KPI performance and ${DEFAULT_APPRAISAL_WEIGHT_HUMAN}% human evaluation. The calculation is shown in full: system score × ${DEFAULT_APPRAISAL_WEIGHT_SYSTEM}% plus human score × ${DEFAULT_APPRAISAL_WEIGHT_HUMAN}%.`,
    },
    {
      title: "Self-appraisal and reviewer appraisal",
      body: "The 40% human portion is made up of your self-assessment, the reviewer/appraiser evaluation, and the manager/Team-Leader evaluation where applicable. These are entered through the AMS appraisal workflow.",
    },
    {
      title: "Improvement process",
      body: "Consistently below-standard performance triggers a documented improvement plan with monthly checkpoints, and where relevant a training-needs assessment. The system recommends but never makes an employment decision, and never labels an employee as “useless”.",
    },
    {
      title: "Employee of the Month",
      body: "Candidates are calculated automatically from objective KPI data across a small set of categories (overall performer, productivity, customer service, operational excellence). An employee with a confirmed integrity flag is not eligible. HR approves before an announcement is published, and award history is retained.",
    },
    {
      title: "Appeals and corrections",
      body: "If you believe a figure is wrong, raise a correction request with your manager or HR. A locked month can only be changed through the controlled correction workflow, which requires a documented reason and is audited.",
    },
    {
      title: "Data-correction policy",
      body: "Historical monthly results are immutable once the month is locked. Corrections create a new, audited adjustment rather than silently altering the original; the original value always remains visible.",
    },
    {
      title: "Audit procedures",
      body: "Every KPI creation, modification, weightage change, score change, manual adjustment, approval, rejection, policy change, override, lock and reopen is recorded in an append-only audit trail with the user, timestamp, previous and new value, and reason. Anomaly detection flags unusual patterns for HR review.",
    },
    {
      title: "Management override rules",
      body: "Managers and Team Leaders can only influence the manual evaluation portion (at most ~10%). Automatic KPI scores are never directly editable. An override requires a mandatory reason, keeps the original value visible, records who made the change, and is available to HR and management for review.",
    },
  ],
};

type CatalogueKpi = {
  code: string;
  name: string;
  description: string;
  sourceModule: string;
  sourceFunction: string;
  sourceActivity: string;
  measurement: "COUNT" | "SUM" | "RATIO" | "DURATION_AVG" | "BOOLEAN" | "MANUAL";
  unit: string;
  direction: "POSITIVE" | "NEGATIVE";
  isAutomatic: boolean;
  weightage: number;
  pointsBasis: PointsBasis;
  /** existing AppraisalCriterion codes/labels this maps to (best-effort). */
  criteria: string[];
};

/**
 * Cross-department KPIs applied to everyone (attendance / reports / tasks).
 * Base allocations here sum to ~11,000; department KPIs below carry the rest of
 * the 20,000 monthly target.
 */
export const COMMON_KPIS: CatalogueKpi[] = [
  {
    code: "ATT_COMMITMENT",
    name: "Attendance & commitment",
    description: "Allocation scales with the share of working days present. A full month with no unapproved leave also earns the 10% commitment bonus (applied by policy).",
    sourceModule: "attendance",
    sourceFunction: "Attendance",
    sourceActivity: "present-days-ratio",
    measurement: "RATIO",
    unit: "ratio",
    direction: "POSITIVE",
    isAutomatic: true,
    weightage: 1,
    pointsBasis: { mode: "TARGET_RATIO", allocationPoints: 5000, target: 1, cap: 1 },
    criteria: ["Accountability & Attendance"],
  },
  {
    code: "PUNCTUALITY",
    name: "Punctuality",
    description: "Allocation reduced for each late arrival / early departure in the month.",
    sourceModule: "attendance",
    sourceFunction: "Attendance",
    sourceActivity: "late-early-count",
    measurement: "COUNT",
    unit: "instances",
    direction: "NEGATIVE",
    isAutomatic: true,
    weightage: 1,
    pointsBasis: { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 2000, deductionPerUnit: 100 },
    criteria: ["Accountability & Attendance", "Professionalism & Communication"],
  },
  {
    code: "WORK_REPORTS",
    name: "Work report discipline",
    description: "Allocation reduced for each working day without a submitted work report.",
    sourceModule: "work-report",
    sourceFunction: "Daily Work Report",
    sourceActivity: "missing-report-days",
    measurement: "COUNT",
    unit: "days",
    direction: "NEGATIVE",
    isAutomatic: true,
    weightage: 1,
    pointsBasis: { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 4000, deductionPerUnit: 500 },
    criteria: ["Accountability & Attendance", "Core Performance & Efficiency"],
  },
  {
    code: "TASK_COMPLETION",
    name: "Task completion",
    description: "Points per task completed in the period, capped.",
    sourceModule: "task",
    sourceFunction: "Task Management",
    sourceActivity: "tasks-completed",
    measurement: "COUNT",
    unit: "tasks",
    direction: "POSITIVE",
    isAutomatic: true,
    weightage: 1,
    pointsBasis: { mode: "POINTS_PER_UNIT", pointsPerUnit: 400, cap: 6000 },
    criteria: ["Core Performance & Efficiency"],
  },
  {
    code: "TASK_TIMELINESS",
    name: "Task timeliness",
    description: "Allocation reduced for each task completed after its due date.",
    sourceModule: "task",
    sourceFunction: "Task Management",
    sourceActivity: "tasks-overdue",
    measurement: "COUNT",
    unit: "tasks",
    direction: "NEGATIVE",
    isAutomatic: true,
    weightage: 1,
    pointsBasis: { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 3000, deductionPerUnit: 300 },
    criteria: ["Core Performance & Efficiency", "Client & Stakeholder Satisfaction"],
  },
  {
    code: "LEAVE_DISCIPLINE",
    name: "Leave impact",
    description: "Non-exempt approved leave days reduce the monthly total (spec §14). Statutory / approved categories are exempt (spec §15).",
    sourceModule: "leave",
    sourceFunction: "Leave Management",
    sourceActivity: "non-exempt-leave-days",
    measurement: "COUNT",
    unit: "days",
    direction: "NEGATIVE",
    isAutomatic: true,
    weightage: 1,
    pointsBasis: { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 0, deductionPerUnit: 100, floorZero: false },
    criteria: ["Accountability & Attendance"],
  },
  {
    code: "ABSENCE_IMPACT",
    name: "Unapproved absence impact",
    description: "Absent days with no approved leave reduce the monthly total.",
    sourceModule: "attendance",
    sourceFunction: "Attendance",
    sourceActivity: "unapproved-absence-days",
    measurement: "COUNT",
    unit: "days",
    direction: "NEGATIVE",
    isAutomatic: true,
    weightage: 1,
    pointsBasis: { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 0, deductionPerUnit: 300, floorZero: false },
    criteria: ["Accountability & Attendance"],
  },
];

/**
 * Department-specific KPIs (spec §9). Each department gets ≥5 here → ≥10 total
 * with the 5 common KPIs, of which ≥8 are automatic (spec §8). Data sources
 * marked `isAutomatic:false` are the ≤10% manual portion until a reliable
 * system signal exists.
 */
export const DEPARTMENT_KPIS: Record<string, CatalogueKpi[]> = {
  HR: [
    mk("HR_RECRUIT_TAT", "Recruitment turnaround", "recruit", "Recruitment", "requisition-to-offer-days", "DURATION_AVG", "days", "NEGATIVE", true, { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 2500, deductionPerUnit: 100 }, ["Core Performance & Efficiency"]),
    mk("HR_ONBOARDING", "Onboarding completion", "recruit", "Onboarding", "onboardings-completed", "COUNT", "joiners", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 600, cap: 3000 }, ["Organizational Contribution & Engagement"]),
    mk("HR_QUERY_RESOLUTION", "Employee query resolution", "task", "HR Helpdesk", "hr-tickets-closed", "COUNT", "tickets", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 200, cap: 3000 }, ["Client & Stakeholder Satisfaction"]),
    mk("HR_ATT_PROCESSING", "Attendance & leave processing", "leave", "Leave Management", "leave-requests-actioned", "COUNT", "requests", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 150, cap: 3000 }, ["Compliance & Risk Management"]),
    mk("HR_APPRAISAL_COMPLETION", "Appraisal completion", "ams", "Appraisals", "appraisals-progressed", "COUNT", "appraisals", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 300, cap: 3000 }, ["Organizational Contribution & Engagement"]),
    mk("HR_POLICY_COMPLIANCE", "Policy & compliance completion", "manual", "Compliance", "compliance-items", "MANUAL", "items", "POSITIVE", false, { mode: "POINTS_PER_UNIT", pointsPerUnit: 500, cap: 2000 }, ["Compliance & Risk Management"]),
  ],
  Accounts: [
    mk("ACC_INVOICE_PROCESSING", "Invoice processing", "accounting", "Invoicing", "invoices-processed", "COUNT", "invoices", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 120, cap: 3500 }, ["Core Performance & Efficiency"]),
    mk("ACC_PAYMENT_ACCURACY", "Payment entry accuracy", "accounting", "Payments", "payment-entries", "COUNT", "entries", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 120, cap: 3000 }, ["Compliance & Risk Management"]),
    mk("ACC_COLLECTIONS", "Collection follow-up", "accounting", "Receivables", "collection-followups", "COUNT", "followups", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 150, cap: 3000 }, ["Client & Stakeholder Satisfaction"]),
    mk("ACC_RECONCILIATION", "Bank / vendor reconciliation", "accounting", "Reconciliation", "reconciliations-completed", "COUNT", "reconciliations", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 500, cap: 2500 }, ["Compliance & Risk Management"]),
    mk("ACC_COMPLIANCE_DEADLINE", "Compliance deadlines met", "manual", "Statutory", "deadlines-met", "MANUAL", "deadlines", "POSITIVE", false, { mode: "POINTS_PER_UNIT", pointsPerUnit: 700, cap: 2100 }, ["Compliance & Risk Management"]),
  ],
  "Freight Forwarding – Sales": [
    mk("SALES_LEADS", "Leads generated", "crm", "Leads", "leads-created", "COUNT", "leads", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 150, cap: 3000 }, ["Business Development"]),
    mk("SALES_FOLLOWUPS", "Follow-ups completed", "crm", "Sales Follow-up", "followups-completed", "COUNT", "followups", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 100, cap: 3000 }, ["Sales Discipline"]),
    mk("SALES_QUOTATIONS", "Quotations generated", "crm", "Quotations", "quotations-created", "COUNT", "quotations", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 200, cap: 3000 }, ["Conversion Efficiency"]),
    mk("SALES_CONVERSION", "Conversion rate", "crm", "Leads", "conversion-ratio", "RATIO", "ratio", "POSITIVE", true, { mode: "TARGET_RATIO", allocationPoints: 3000, target: 0.15, cap: 1.5 }, ["Revenue Performance", "Conversion Efficiency"]),
    mk("SALES_CRM_HYGIENE", "CRM data completeness", "manual", "CRM", "crm-completeness", "MANUAL", "ratio", "POSITIVE", false, { mode: "TARGET_RATIO", allocationPoints: 2000, target: 1, cap: 1 }, ["Sales Discipline"]),
    // Both derived from the lead record itself (call recordings + timeline
    // events) — no manual entry required, so reps who never log time manually
    // still get scored on real engagement instead of a blank "no signal".
    mk("SALES_RESPONSE_TIME", "Lead response time", "crm", "Leads", "lead-response-hours", "DURATION_AVG", "hours", "NEGATIVE", true, { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 2000, deductionPerUnit: 100 }, ["Client & Stakeholder Satisfaction", "Sales Discipline"]),
    mk("SALES_ENGAGED_HOURS", "Lead engagement hours", "crm", "Leads", "engaged-work-hours", "SUM", "hours", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 60, cap: 2500 }, ["Sales Discipline", "Core Performance & Efficiency"]),
  ],
  "Customer Support": [
    mk("CS_CASES_RESOLVED", "Tickets resolved", "crm", "Support Tickets", "tickets-resolved", "COUNT", "tickets", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 150, cap: 4000 }, ["Client & Stakeholder Satisfaction"]),
    mk("CS_ESCALATIONS", "Urgent escalations open", "crm", "Support Tickets", "tickets-escalated", "COUNT", "tickets", "NEGATIVE", true, { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 3000, deductionPerUnit: 300 }, ["Problem-Solving & Crisis Management"]),
    mk("CS_FOLLOWUPS", "Customer follow-ups completed", "crm", "Activities", "followups-completed", "COUNT", "activities", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 120, cap: 3000 }, ["Client & Stakeholder Satisfaction"]),
    // First reply (by anyone other than the raiser) on a ticket this employee
    // is assigned — real timestamps from CrmTicketComment, no manual entry.
    mk("CS_RESPONSE_TIME", "First response time", "crm", "Support Tickets", "ticket-response-hours", "DURATION_AVG", "hours", "NEGATIVE", true, { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 3000, deductionPerUnit: 200 }, ["Client & Stakeholder Satisfaction"]),
    mk("CS_CSAT", "Customer satisfaction", "manual", "CSAT", "csat-score", "MANUAL", "score", "POSITIVE", false, { mode: "TARGET_RATIO", allocationPoints: 2000, target: 4.7, cap: 1.06 }, ["Client & Stakeholder Satisfaction"]),
  ],
  "Customs Broker – Documentation": [
    mk("DOC_PROCESSED", "Jobs handled", "cha", "Documentation", "jobs-handled", "COUNT", "jobs", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 200, cap: 3500 }, ["Documentation Accuracy"]),
    mk("DOC_TAT", "Documentation turnaround", "manual", "Documentation", "avg-doc-tat-hours", "MANUAL", "hours", "NEGATIVE", false, { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 3000, deductionPerUnit: 150 }, ["Turnaround Time"]),
    mk("DOC_ERRORS", "Documentation error / rework rate", "manual", "Documentation", "doc-errors", "MANUAL", "errors", "NEGATIVE", false, { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 3000, deductionPerUnit: 400 }, ["Error Prevention", "Documentation Accuracy"]),
    mk("DOC_FILING", "Filing completion", "cha", "Filing", "filings-completed", "COUNT", "filings", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 300, cap: 3000 }, ["Filing Discipline"]),
    mk("DOC_COMPLIANCE", "Regulatory compliance adherence", "manual", "Compliance", "compliance-checks", "MANUAL", "checks", "POSITIVE", false, { mode: "POINTS_PER_UNIT", pointsPerUnit: 500, cap: 2000 }, ["Regulatory Compliance"]),
  ],
  "Customs Broker – Operations": [
    mk("OPS_JOBS_HANDLED", "Shipment / job handling", "cha", "Operations", "jobs-handled", "COUNT", "jobs", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 200, cap: 3500 }, ["Core Performance & Efficiency"]),
    mk("OPS_CLEARANCE_TAT", "Clearance turnaround", "manual", "Operations", "avg-clearance-days", "MANUAL", "days", "NEGATIVE", false, { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 3000, deductionPerUnit: 200 }, ["Turnaround Time"]),
    mk("OPS_DELAYS", "Delay rate", "cha", "Operations", "delayed-jobs", "COUNT", "jobs", "NEGATIVE", true, { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 2500, deductionPerUnit: 300 }, ["Problem-Solving & Crisis Management"]),
    mk("OPS_JOB_CLOSURE", "Job closure", "cha", "Operations", "jobs-closed", "COUNT", "jobs", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 250, cap: 3000 }, ["Core Performance & Efficiency"]),
    mk("OPS_CUSTOMER_UPDATES", "Customer update compliance", "manual", "Operations", "update-compliance", "MANUAL", "ratio", "POSITIVE", false, { mode: "TARGET_RATIO", allocationPoints: 2000, target: 1, cap: 1 }, ["Client & Stakeholder Satisfaction"]),
  ],
  Administration: [
    mk("ADM_TASKS", "Administrative task completion", "task", "Admin Tasks", "admin-tasks-completed", "COUNT", "tasks", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 200, cap: 3500 }, ["Core Performance & Efficiency"]),
    mk("ADM_PROCUREMENT", "Procurement processing", "task", "Procurement", "procurement-requests-closed", "COUNT", "requests", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 250, cap: 3000 }, ["Organizational Contribution & Engagement"]),
    mk("ADM_MAINTENANCE", "Maintenance requests handled", "task", "Facilities", "maintenance-closed", "COUNT", "requests", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 200, cap: 2500 }, ["Client & Stakeholder Satisfaction"]),
    mk("ADM_RESPONSE_TIME", "Internal service response time", "task", "Facilities", "avg-response-hours", "DURATION_AVG", "hours", "NEGATIVE", true, { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 2500, deductionPerUnit: 150 }, ["Client & Stakeholder Satisfaction"]),
    mk("ADM_COST_CONTROL", "Cost-control activities", "manual", "Administration", "cost-control-actions", "MANUAL", "actions", "POSITIVE", false, { mode: "POINTS_PER_UNIT", pointsPerUnit: 600, cap: 1800 }, ["Innovation & Continuous Improvement"]),
  ],
};

/** Manager / TL overlay KPIs (spec §10) applied on top of the department set. */
export const ROLE_LEVEL_KPIS: Record<"MANAGER" | "TL", CatalogueKpi[]> = {
  MANAGER: [
    mk("MGR_TEAM_TARGET", "Department KPI achievement", "kpi", "Team Rollup", "team-target-ratio", "RATIO", "ratio", "POSITIVE", true, { mode: "TARGET_RATIO", allocationPoints: 5000, target: 1, cap: 1.15 }, ["Collaboration & Leadership"]),
    mk("MGR_TEAM_SLA", "Team SLA / timeliness", "kpi", "Team Rollup", "team-timeliness-ratio", "RATIO", "ratio", "POSITIVE", true, { mode: "TARGET_RATIO", allocationPoints: 3000, target: 0.95, cap: 1.05 }, ["Collaboration & Leadership"]),
    mk("MGR_REVIEW_COMPLETION", "Performance review completion", "ams", "Appraisals", "reviews-submitted", "COUNT", "reviews", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 400, cap: 2000 }, ["Collaboration & Leadership"]),
    mk("MGR_PEOPLE_DEV", "Employee development", "manual", "People", "development-actions", "MANUAL", "actions", "POSITIVE", false, { mode: "POINTS_PER_UNIT", pointsPerUnit: 500, cap: 2000 }, ["Collaboration & Leadership"]),
  ],
  TL: [
    mk("TL_TEAM_TARGET", "Team productivity", "kpi", "Team Rollup", "team-target-ratio", "RATIO", "ratio", "POSITIVE", true, { mode: "TARGET_RATIO", allocationPoints: 4000, target: 1, cap: 1.15 }, ["Collaboration & Leadership"]),
    mk("TL_ALLOCATION", "Task allocation & follow-up", "task", "Task Management", "tasks-assigned", "COUNT", "tasks", "POSITIVE", true, { mode: "POINTS_PER_UNIT", pointsPerUnit: 100, cap: 2500 }, ["Collaboration & Leadership"]),
    mk("TL_REPORTING", "Reporting discipline", "work-report", "Daily Work Report", "missing-report-days", "COUNT", "days", "NEGATIVE", true, { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 2000, deductionPerUnit: 400 }, ["Accountability & Attendance"]),
    mk("TL_COACHING", "Coaching / support", "manual", "People", "coaching-sessions", "MANUAL", "sessions", "POSITIVE", false, { mode: "POINTS_PER_UNIT", pointsPerUnit: 400, cap: 1600 }, ["Collaboration & Leadership"]),
  ],
};

function mk(
  code: string,
  name: string,
  sourceModule: string,
  sourceFunction: string,
  sourceActivity: string,
  measurement: CatalogueKpi["measurement"],
  unit: string,
  direction: CatalogueKpi["direction"],
  isAutomatic: boolean,
  pointsBasis: PointsBasis,
  criteria: string[],
): CatalogueKpi {
  return {
    code,
    name,
    description: name,
    sourceModule,
    sourceFunction,
    sourceActivity,
    measurement,
    unit,
    direction,
    isAutomatic,
    weightage: 1,
    pointsBasis,
    criteria,
  };
}

export const DEPARTMENT_KEYS = Object.keys(DEPARTMENT_KPIS);

/**
 * KPI codes that used to be in the catalogue and have since been replaced.
 * The seeder deactivates these (it never deletes — history is preserved).
 */
export const RETIRED_KPI_CODES = ["CS_SLA"];

/**
 * Generic operational KPIs seeded into any populated department that has no
 * department-specific KPIs, so every employee clears the 10-KPI / 8-automatic
 * minimum (spec §8). Codes are suffixed with the department code by the seeder.
 * All source from `task` (universally instrumented).
 */
export const GENERIC_DEPT_KPIS: Array<{
  suffix: string;
  name: string;
  sourceModule: string;
  sourceActivity: string;
  direction: "POSITIVE" | "NEGATIVE";
  isAutomatic: boolean;
  pointsBasis: PointsBasis;
  criteria: string[];
}> = [
  { suffix: "TASKS", name: "Task completion", sourceModule: "task", sourceActivity: "tasks-completed", direction: "POSITIVE", isAutomatic: true, pointsBasis: { mode: "POINTS_PER_UNIT", pointsPerUnit: 250, cap: 3500 }, criteria: ["Core Performance & Efficiency"] },
  { suffix: "ASSIGNED", name: "Workload handled", sourceModule: "task", sourceActivity: "tasks-assigned", direction: "POSITIVE", isAutomatic: true, pointsBasis: { mode: "POINTS_PER_UNIT", pointsPerUnit: 120, cap: 3000 }, criteria: ["Organizational Contribution & Engagement"] },
  { suffix: "TIMELINESS", name: "Task timeliness", sourceModule: "task", sourceActivity: "tasks-overdue", direction: "NEGATIVE", isAutomatic: true, pointsBasis: { mode: "ALLOCATION_MINUS_DEDUCTION", allocationPoints: 3000, deductionPerUnit: 300 }, criteria: ["Core Performance & Efficiency", "Client & Stakeholder Satisfaction"] },
  { suffix: "QUALITY", name: "Work quality", sourceModule: "manual", sourceActivity: "quality-score", direction: "POSITIVE", isAutomatic: false, pointsBasis: { mode: "TARGET_RATIO", allocationPoints: 2000, target: 1, cap: 1 }, criteria: ["Innovation & Continuous Improvement"] },
  { suffix: "PROCESS", name: "Process adherence", sourceModule: "manual", sourceActivity: "process-adherence", direction: "POSITIVE", isAutomatic: false, pointsBasis: { mode: "TARGET_RATIO", allocationPoints: 1500, target: 1, cap: 1 }, criteria: ["Compliance & Risk Management"] },
];
