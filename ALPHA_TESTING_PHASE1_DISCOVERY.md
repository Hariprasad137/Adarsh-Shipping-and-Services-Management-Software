# Monolith Engine — Phase 1 Discovery (Alpha Testing / Virtual Workforce System)

Grounded in direct code/schema reads (not the graphify graph — its semantic extraction on this repo is thin; graph queries returned near-empty results for auth/RBAC, so this doc is grep/read-verified). File:line refs throughout are as of 2026-09-19.

## 1. Auth & Session

- NextAuth v5, `src/lib/auth.ts:97-495`. Providers: Credentials (`:132-252`, bcrypt + optional TOTP via `src/lib/mfa/service.ts`) and Google OAuth (`:253-263`, pre-provisioned users only).
- **Hybrid JWT + DB session**: JWT carries `id/orgId/isPlatformAdmin/roleIds/sessionNonce`, but every request re-validates the nonce against a DB `UserSession` row (`validateSession()`, `auth.ts:429-436`) — DB is the real source of truth for revocation/expiry, JWT is just a signed carrier.
- Separate auth surface for external users: `src/modules/customer-portal/auth.ts` (not traced in depth — needed only if customer-portal agents are ever in scope).
- Type augmentation: `src/types/next-auth.d.ts`.

## 2. RBAC

- Fully dynamic, DB-driven — **not enums**: `Role` (schema.prisma:422), `Permission` (437, dot-namespaced keys e.g. `hrms.approvals.manage`, `admin.org.manage`), `RolePermission`/`UserRole` join tables.
- Runtime: `src/lib/rbac.ts` — `can()/canAll()/requirePermission()/loadCaps()` (:388-407), cached via `unstable_cache` + 5-min in-process cache, tag `rbac:user-permissions`.
- **Seeded role names** (`prisma/seed.ts:314-497`): `Admin, Management, HR, Manager, TL, Director, Employee, Legal, Auditor`. No DB rank/level field — hierarchy is only an informal seed-time heuristic (`getRoleForUser()`, seed.ts:688-722: designation/dept string-matching → HR/Admin/Manager/TL/Director/default-Employee).
- Department-conditional grants exist ad hoc for Accounts (`getDepartmentScopedPermissionKeys()`, rbac.ts:199-225) — not a general mechanism.
- **Verdict for agent design**: map virtual-workforce tiers to `Employee → TL → Manager → Director/HR → Admin/Management` by *role name*, not by a level field (none exists). Every action gate should check via `can()`/`requirePermission()` with real permission keys, never assume a role name implies a permission.

## 3. Departments

- `Department` (schema.prisma:391) → `Division` (405) → `User` (via `departmentId`/`divisionId`, both nullable FKs on User).
- **Actual seeded departments** (seed.ts:562-936): **Accounts** (Payable/Receivable), **Custom broker** (Documentation/Operations/Delivery Order), **Delivery Order** (Documentation/Operations), **Freight Forwarding** (Customer Support/Business Development/Sales), **Human Resource** (Operation). Full production list is Excel-import-driven beyond these — no hardcoded canonical list exists.
- These map directly to the spec's requested departments (HR, Accounts, Freight Forwarding Sales & Support, Customs Broker Documentation & Operations, Administration = the `admin` core module, not a `Department` row).

## 4. User/Employee model

- Single `User` model (schema.prisma:460-734), no separate Employee table. HR data (aadhaar/pan/bank/etc.) lives on the same row plus `EmployeeHrmsProfile`/`EmploymentRecord`.
- **Dual hierarchy**: `managerId` (self-relation `ManagerReports`) AND a separate `tlId` (self-relation `TLReports`) — two independent reporting lines, not one generic "reportsTo". Virtual agents need both wired if TL and Manager tiers are to have real reports.
- `designation` is free text, not an enum — role-in-RBAC-sense is entirely separate via `UserRole`.

## 5. Module registry (plug-in point for "Alpha Testing" module)

- `src/modules/core/module-registry/registry.ts` — array of `ModuleManifest` (`id, kind: core|business, dependsOn, routePrefixes, permissionGroups, capabilities, features`). Validated at load (`resolve.ts:44-89`: cycle/dependency checks) and per-org enabled via `src/modules/core/organisation/module-settings.ts` (org-scoped settings keys, cache tags `org:enabled-modules`).
- Existing modules: dashboard, todo, notifications, admin (core, always on); product-catalogue, hrms, payroll(→hrms), attendance, ams, lms, crm, freight-forwarding, communication, expense, cha, accounting, recruit (business, per-org toggle).
- **New "Alpha Testing" module belongs here as a `core` or `business` manifest entry**, gated by a new permission group (e.g. `AlphaTesting`), route prefix `/admin/alpha-testing` or `/alpha-testing`.

## 6. Workflow modules — state machines & approval chains found

| Module | Core entity | Status field | Approval chain |
|---|---|---|---|
| Leave | `LeaveRequest` (1059) | free string: pending/approved/rejected/cancelled/draft/submitted/pending_approval/cancel_pending/extension_pending/withdrawn/expired | Multi-step `LeaveApprovalStep` (1204): sequence + `approverType ∈ MANAGER/MANAGERS_MANAGER/DEPARTMENT_HEAD/ROLE/NAMED_USER/HR`. **Gap: approverType→actual user resolution not traced — needed before "approve as manager" bot.** |
| HRMS (WorkReport/OT/Travel/Regularization) | various | — | Single gateway `POST /api/hrms/approvals` (`type ∈ LEAVE/REGULARIZATION/OT/TRAVEL/TIMESHEET/WORKREPORT`, `decision ∈ APPROVED/REJECTED`), gated by permission `hrms.approvals.manage`, dispatches to `executeApprovalDecision()` in `hrms/service.ts`. |
| CRM Lead | `CrmLead` (2629) | NEW/CONTACTED/QUALIFIED/LOST | — |
| CRM Service Enquiry | `CrmServiceEnquiry` (2679, real enum) | NEW→ASSIGNMENT_PENDING→ASSIGNED→PRICING_IN_PROGRESS→RATES_REQUESTED→RATES_RECEIVED→PRICING_COMPLETED→QUOTE_DRAFT→QUOTED→CUSTOMER_ACCEPTED/REJECTED→JOB_READY→JOB_CREATED (term. LOST/CANCELLED) | Routed to Freight Forwarding or Customs team by `serviceType` (`service-enquiry-routing.service.ts:346`). |
| CRM Quotation | `Quotation` (7169) | DRAFT/PENDING_APPROVAL/SENT/ACCEPTED/DECLINED/EXPIRED/PARTIALLY_CONVERTED/CONVERTED/CANCELLED | `crm/approval-workflow.ts`: routed to `selectedManager`, approve/reject/rework/decline notify chain (:771-1186). SLA-breach cron notifications exist (`SALES_ORDER_SLA_BREACH`, `QUOTE_SLA_BREACH`). |
| CHA Job | `ChaJob` (8017) | stage: DOCUMENT_COLLECTION→CHECKLIST_PREPARATION→CHECKLIST_APPROVAL→FILING→FILED; separate status ACTIVE/ON_HOLD/CANCELLED/COMPLETED | Checklist: internal approve/reject → optional customer approve/reject → owner-override path (permission `cha.checklist.owner_approve`). Manager approve auto-creates a filing `TodoTask` assigned to the job's FILING/OPERATIONS assignee. |
| CHA Expense | `ChaExpenseRequest` (9174) | UNDER_REVIEW→ACCOUNTS_REVIEW→CLARIFICATION_REQUIRED→APPROVED→READY_FOR_DISBURSEMENT→PAID (+QUERY_RAISED/RECEIPT_ACKNOWLEDGED/REJECTED/CANCELLED) | `approvalRoute ∈ MANAGER_THEN_ACCOUNTS / DIRECT_ACCOUNTS`, full audit trail via `ChaExpenseStatusHistory`. |
| Payroll | `PayrollBatch` (7055) | DRAFT→FINALIZED→PAID; type REGULAR/OFF_CYCLE/TERMINATION/BULK_TERMINATION | Finalize posts to GL as an "immutable, hash-verified boundary" (schema comment 7086-7093). Approval UI exists (`payroll/approvals/page.tsx`) but backing action not located — likely a server action, needs follow-up. |
| Appraisal (AMS/KPI) | `Appraisal` (1467) | 9-stage: DUE_NOTIFIED→REVIEWERS_ASSIGNED→SELF_ASSESSMENT_OPEN→REVIEWER_RATING→MANAGEMENT_REVIEW→MEETING_PENDING→MEETING_LIVE→HIKE_FINALISATION→CLOSED | One API route per stage transition under `/api/ams/appraisals/[id]/*`. Monthly KPI cron (`cron/kpi-monthly`) scores but **never auto-locks** — HR must manually lock from `/ams/kpi/periods`. |
| **Freight Forwarding** | — | Only literal found: `"DRAFT"` | **No state machine, no approval chain, zero `notify()` calls anywhere in the module. Genuinely a stub relative to CHA** — do not assume a Booking→Confirmed→Shipped lifecycle exists. |

**Cross-cutting**: CRM and CHA have almost no REST surface — mutations are Next.js server actions (`crm/actions.ts`, `cha/service.ts` ~14k lines), not `/api/crm/*` or `/api/cha/*` routes. HRMS/Leave/Attendance/Notifications/Payroll do have real REST trees. **A driving harness must call server actions directly (or drive the UI) for CRM/CHA, and can use REST for HRMS/Leave/Attendance/Notifications.** Status fields are mostly untyped `String` columns (comment-documented, not DB-enforced) except CHA customs sub-flow and CrmServiceEnquiry, which use real Prisma enums.

## 7. Notifications

- Central service `src/modules/notifications/service.ts`: `notify()/notifyMany()/createNotification()` (free-text `kind`, not enum-validated at call site — grep is the only enumeration). Realtime via SSE (`api/notifications/stream`, `modules/notifications/realtime.ts`). Email digest flush cron (`cron/email-flush`). Offline-user escalation (`intimateAdminsOffline`).
- Every workflow module above fires its own `kind` strings through this shared service — this is the natural hook point for event-driven agent wake-up (spec section 19): subscribe to `notify()` calls or poll `Notification` rows per user instead of polling the whole DB.

## 8. Existing simulation/time primitives

- `src/lib/clock.ts` + `POST/PATCH /api/admin/simulation` — a virtual-clock freeze (`getClockState/setFrozenDate/getNow`), gated by `admin.org.manage`, currently wired only to `runAppraisalDailyJob`. **This is a real, reusable time-acceleration primitive for the 5-workday alpha test** — extend its consumers rather than building a second clock.

## 9. Existing test/automation infra (build on this, don't duplicate)

- No `tests/`/`e2e/` dir — all test code lives in `scripts/` + colocated `__tests__/`.
- Playwright installed; two runnable driver scripts already exist: `scripts/playwright-kpi-workflows.mjs` (`npm run test:playwright:kpi`) and `scripts/playwright-performance-security.mjs`. These are the closest existing precedent for how this codebase already drives multi-step authenticated browser workflows — read them before writing new agent browser-driving code.
- Vitest primary runner (`npm test` = `tsx scripts/run-with-staging-env.ts vitest run`), scoped configs (`vitest.mona.config.ts`, `.ui.`, `.unit.`). `security:test` runs a named list of RBAC/tenant/auth unit tests — good reference for "authenticated as role X" test scaffolding patterns already in use.
- Seed scripts of direct value: `scripts/seed-demo-users.ts`, `scripts/create-test-portal-user.ts`, `scripts/bootstrap-cha-test-admin.ts`, `scripts/bootstrap-special-accounts.ts`, `kpi:seed`.
- **Isolated DB precedent**: `scripts/staging-db.ps1` + `.env.staging.local` spins up a local Postgres (`monolith_accounting_staging` db, port 56432) — currently scoped to accounting rehearsal, but the pattern (isolated local Postgres, generated secrets, health checks) is directly reusable for an alpha-test-isolated database (spec section 25 requirement).

## 10. Identified risks / gaps for Phase 2 design

1. **Freight Forwarding module is a stub** — no workflow to simulate yet. Either scope FF agents down to CRUD-only realism, or flag this as a Developer Agent enhancement target early.
2. **Leave approverType→user resolution** and **Payroll approval backing action** not located — must trace before writing Manager-tier approval logic for those two modules.
3. **No DB-enforced status enums** on Lead/Quotation/ChaJob — agents must not assume Prisma will reject invalid transitions; validate application-side against the comment-documented vocab.
4. **RBAC has no explicit hierarchy/level field** — the Employee/TL/Manager/Admin/Management ladder must be encoded in the agent config layer (Phase 2), not read off the DB.
5. Notification `kind` strings are free-text and scattered — Phase 2's event-driven wake system needs a maintained registry of kinds actually in use (can be grepped/generated, not hand-maintained).
6. `admin/simulation` clock is currently single-purpose (AMS only) — extending it to gate all cron/date-dependent jobs during the alpha test needs care to not break existing AMS-only callers.

## Open follow-ups before Phase 2 finalizes agent/tool design

- Trace `LeaveApprovalStep.approverType` resolution.
- Locate payroll approval server action.
- Glob `src/app/api/cha/**` fully for expense-specific routes (partial coverage only).
- Read `cron/appraisal-trigger` to confirm auto-advance vs reminder-only.
