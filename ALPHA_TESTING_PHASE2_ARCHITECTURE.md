# Monolith Engine — Phase 2 Architecture (Alpha Testing / Virtual Workforce System)

Builds on [ALPHA_TESTING_PHASE1_DISCOVERY.md](ALPHA_TESTING_PHASE1_DISCOVERY.md). No code yet — this is the design that Phases 3-6 implement against.

## Design principle: reuse, don't parallel-build

Monolith already has: dynamic RBAC (`can`/`requirePermission`), a module registry, a notification bus (`notify`/`notifyMany`), a virtual clock (`getClockState`/`setFrozenDate`), a `ConfigAuditEntry` audit pattern, and two Playwright driver scripts. The agent system is a **consumer** of these, not a replacement. A virtual employee is a real `User` row with real `UserRole`s — it logs in through the real `auth()` flow and is bound by the real permission checks every human user hits. This is what makes the alpha test meaningful (spec §3: "Agents must operate under the same permissions and restrictions as equivalent human users").

## 1. Agent identity — real accounts, not a shadow user table

- Virtual users are ordinary `User` rows, seeded (not migrated) with:
  - `email` pattern `agent+<dept>-<tier>@adarshshipping.internal` (never a real domain — spec §25).
  - A marker field so the app and reports can tell agent from human. **New column**: `User.isVirtualAgent Boolean @default(false)` + `User.agentProfileId String?` FK to a new `AgentProfile` table (see §2). Cheaper and more truthful than a side table trying to shadow `User` — every existing RBAC/notification/audit code path already keys off `User.id` and needs zero changes to treat an agent as a user.
  - Real `departmentId`/`divisionId`/`managerId`/`tlId`/`designation`, real `UserRole` rows against the *actual* seeded roles (`Admin, Management, HR, Manager, TL, Director, Employee`) — not invented role names. Five-tier request from the spec maps: Employee→`Employee`, Team Leader→`TL`, Manager→`Manager`, Admin→`Admin`, Management→`Management`/`Director`.
- One `AgentProfile` row per virtual user holds everything that isn't a real HR fact: role-knowledge pack reference, department-knowledge pack reference, goals, decision boundaries, escalation rules, token budget, model. Keeping this off `User` avoids polluting the real employee schema with agent-only fields.

## 2. Schema additions (Phase 3 implements; scoped here)

All new models are additive, org-scoped, follow the `ConfigAuditEntry` pattern (actor, before/after redacted JSON, correlationId).

- `AgentProfile` — id, orgId, userId (1:1 User), department, tier (Employee|TeamLeader|Manager|Admin|Management), rolePackKey, deptPackKey, goals(Json), decisionBoundaries(Json), escalationRules(Json), model, tokenBudgetPerDay, active.
- `SimulationRun` — id, orgId, status (DRAFT|RUNNING|PAUSED|COMPLETED|STOPPED), config(Json: departments/roles/dayCount/speed/workingHours/scenarioSet/tokenBudget/maxActions/autoFixMode/approvalRequirements/failureThresholds), startedAt, simClockAt, realStartedAt, createdByUserId.
- `AgentAction` — id, orgId, simulationRunId?, agentUserId, action, reason, inputSummary(Json, redacted), result (SUCCESS|FAILURE|BLOCKED), relatedRecordType/Id, relatedWorkflow, tool, model, tokensIn, tokensOut, latencyMs, correlationId, createdAt. This *is* the audit trail (spec §21) — one row per autonomous action, mirrors `ConfigAuditEntry` conventions exactly so existing admin-audit UI patterns can be reused.
- `AlphaTestThread` — id, orgId, title, description, category (Bug|FunctionalError|WorkflowGap|VisualUIBug|UXProblem|PerformanceIssue|PermissionIssue|MissingFeature|Enhancement|FeatureRequest|ProcessImprovement|SecurityConcern|Other), priority, severity, module, page, reporterUserId, reporterIsAgent, department, role, status (Open|InProgress|ReadyForVerification|Verified|Closed|Reopened), assignedDeveloperUserId, relatedWorkflow, relatedRecordType/Id, reproSteps, expectedBehavior, actualBehavior, browserInfo(Json?), resolutionDetails, fixReference (commit SHA / branch), verificationStatus, createdAt, updatedAt.
- `AlphaTestComment` — id, threadId, authorUserId, authorIsAgent, body, createdAt.
- `AlphaTestAttachment` — id, threadId, kind (screenshot|log|other), storagePath, createdAt. Reuses the existing `Document` file-storage plumbing rather than a new upload path.
- `AlphaTestEvidence` — id, threadId, url, routePath, consoleErrors(Json?), networkFailures(Json?), stackTrace, reproductionSequence(Json?), agentReasoningSummary, createdAt. Kept separate from the human-facing comment thread so auto-collected debug payloads don't clutter the conversation view.

No password/token/secret field is ever written into any Alpha Testing table — enforced by a redaction helper (`redactSecrets()`) run on any `Json` blob before insert (spec §10/§25).

## 3. Event-driven runtime (spec §19) — extend `notify()`, don't poll

Every workflow module already funnels state changes through `notify()`/`notifyMany()` (Phase 1 §7). The agent scheduler subscribes at that single choke point instead of building a parallel event bus:

```
notify(userId, kind, payload) [existing]
        │
        ├── existing: writes Notification row, realtime SSE push
        └── new: if recipient.isVirtualAgent and an active SimulationRun covers them
                 → enqueue AgentWakeEvent { agentUserId, kind, payload, notificationId }
```

`AgentWakeEvent` is a lightweight in-process/DB queue (a `pending` table or reuse of a job queue if one exists — check `src/modules/core/jobs` in Phase 3 before adding a new queue mechanism). A scheduler worker drains it, loads only that agent's `AgentProfile` + the single triggering event + a compact recent-action summary (spec §18 — never the full codebase or full history), and invokes the agent's decision step.

Deterministic checks stay in code, never in the LLM call (spec §18): expense-limit comparisons, approval-route selection (`MANAGER_THEN_ACCOUNTS` vs `DIRECT_ACCOUNTS` is already a DB field — read it, don't ask a model), status-transition legality. The LLM is invoked only for the reasoning/communication step (what to say in a rework comment, how to prioritize a task list).

## 4. Simulation clock — extend the existing one, add a scale factor

`src/lib/clock.ts` + `/api/admin/simulation` already provides freeze/set/get. Extend rather than duplicate:
- Add `speedMultiplier` to `SimulationRun.config` and a `advanceSimClock(runId, realElapsedMs)` helper that maps real time → simulated time and calls the existing `setFrozenDate()`.
- Any cron/date-dependent job that should participate in the simulation (KPI monthly, appraisal daily, leave accrual) must read `getNow()` — confirm each one already does before wiring it in; the existing consumer is AMS-only (Phase 1 §8), so this is an audit task in Phase 3, not a rewrite.
- Real chronological dependency ordering (spec §7 — "employee should not approve before manager submits") falls out naturally from the event-driven design in §3: an agent can only act on events it has actually received, so causality is enforced by the queue, not by a separate scheduler asserting order.

## 5. Alpha Testing module — where it plugs in

New `module-registry` entry:
```
{ id: "alpha-testing", label: "Alpha Testing", kind: "business",
  dependsOn: [], routePrefixes: ["/admin/alpha-testing"],
  permissionGroups: ["AlphaTesting"] }
```
New permission keys: `alpha_testing.thread.create`, `alpha_testing.thread.manage` (assign/close/reopen), `alpha_testing.simulation.control` (start/pause/stop — admin-tier only), `alpha_testing.developer_agent.act`. Seeded onto `Admin`/`Management` by default; `Employee`/`TL`/`Manager` get `thread.create` + comment rights on their own threads only.

UI surface (Phase 3 build): `/admin/alpha-testing` (thread list + filters), `/admin/alpha-testing/[id]` (thread detail — comments, evidence, status), `/admin/alpha-testing/simulation` (the Admin Panel control surface from spec §8: start/pause/resume/stop, day-count presets, department/role selection, speed, token budget, approval requirements, failure thresholds), `/admin/alpha-testing/dashboard` (spec §22 metrics).

## 6. Developer Agent — separate identity, separate authority

- One dedicated `AgentProfile` with `tier: DeveloperAgent` (distinct from the five departmental tiers), no `UserRole` in the business RBAC sense at all — its authority is defined entirely by its own tool allowlist, not by Monolith permission keys, because its job (write code) has no equivalent in the human permission model.
- Tool boundary (spec §11/§14): departmental agents get an API/action-calling toolset scoped to their own `AgentProfile.tier` and department (create thread, submit work, approve within their real RBAC limits). Only the Developer Agent gets filesystem write, git, and test-runner tools. This is enforced at the tool-registration layer (Phase 4), not by prompt instruction alone — a departmental agent's tool list simply does not contain a code-edit tool.
- Workflow (spec §13): `AlphaTestThread` status machine `Open → InProgress (Developer Agent claims) → ReadyForVerification → Verified/Closed` or `→ Reopened → InProgress`. Safe-bug-fix vs needs-human-approval classification (spec §14) is a field on the thread (`category` + a derived `autoFixEligible` boolean: `true` only for `Bug`/`FunctionalError`/`WorkflowGap` with `severity != critical`; `Enhancement`/`FeatureRequest`/`ProcessImprovement`/`SecurityConcern` always require human approval regardless of admin setting).
- Isolation: git worktree per fix attempt (repo already has no existing worktree-per-agent convention — Phase 3 introduces `scripts/agent-worktree.mjs` wrapping `git worktree add`), never a shared working tree across concurrent Developer Agent runs.
- Verification (spec §15): reuses existing `npm test`, `test:playwright:kpi`-style scripts as the template for new Playwright drivers per module, plus direct reproduction of the original thread's repro steps before marking `ReadyForVerification`.

## 7. Token efficiency & audit (spec §18/§21)

- `AgentAction` rows carry `tokensIn`/`tokensOut`/`model`/`latencyMs` per action — the admin dashboard (§22) aggregates from this table, no separate cost-tracking system.
- Per-agent daily token budget enforced in the scheduler (§3) before invoking a model call — a budget-exceeded agent is skipped and logged as `BLOCKED`, not silently degraded.
- Context assembly rule: an agent invocation payload is capped to {trigger event, own `AgentProfile`, last N `AgentAction` rows for this agent (default 5), the specific record(s) the event references}. Never the schema, never other agents' history, never prior conversation turns beyond that.

## 8. Security boundaries (spec §25)

- Isolated DB: extend `scripts/staging-db.ps1`'s pattern (already proven for accounting rehearsal) into a general `alpha` environment rather than reusing the accounting-specific staging DB — separate `.env.alpha.local`, separate Postgres instance/port.
- External side effects (email send, Google Chat, SMS, payment/invoice creation) are intercepted at the existing integration layer (`src/modules/google-chat`, `src/app/api/communication/mail/*`) via an env-gated mock mode when `SimulationRun` is active — Phase 3 must audit each external-effect call site and wrap it, not assume a global kill switch exists today.
- Irreversible financial actions (payroll finalize → GL posting, invoice send) are hard-blocked for any `isVirtualAgent` user at the RBAC layer regardless of assigned role — add a check in `requirePermission()`'s call sites for those specific actions, or a dedicated `assertNotVirtualAgent()` guard at the payroll-finalize / invoice-send entry points.

## 6b. LLM wiring — Claude Code subagents, not a metered API key (revised 2026-09-19)

§6/§3 above describe calling `client.messages.create()` directly from application backend code with a standalone `ANTHROPIC_API_KEY`. That was built (`src/modules/alpha-testing/agent-runtime/run-*.ts`, `anthropic-client.ts`) and works standalone, but the owner does not want a separate metered Anthropic API key — agent reasoning should run under the existing Claude Code subscription instead. Revised architecture:

- **`scripts/agent-act.ts`** is the real execution path now: a CLI executor that does only the deterministic part (load agent, check RBAC gate, call the real service function, write the `AgentAction` audit row) and takes the *decision itself* as a `--input` JSON argument. It never calls any LLM.
- **The reasoning step is a Claude Code subagent** (spawned via the Agent/Task tool from an orchestrating Claude Code session), briefed with the same role-pack/dept-pack context the old `run-*.ts` system prompts had, told to read the real record from the DB, decide, then run `agent-act.ts` with its decision. This is billed under the session's own subscription, not a separate API key.
- The old `run-*.ts` + `anthropic-client.ts` files are left in place (still correct, still lint/typecheck-clean) as a standalone fallback for whoever eventually wants unattended 24/7 operation without a human-orchestrated Claude Code session driving it — that's the real tradeoff: subagents require *something* to spawn them (a running session, or Phase 7's scheduler doing so on a cadence), whereas a metered API key lets a cron job call it directly with no session needed. Revisit which mode Phase 7's scheduler uses once it's built.
- Verified 2026-09-19: real `LeaveRequest` approved directly; real `WorkReport` and `ChaExpenseRequest` decisions executed via actual spawned subagents acting as the Accounts Manager and Customs Broker Manager virtual agents respectively.

## 8b. Phase 3 build notes (verified 2026-09-19)

- New toggleable modules (module-registry `kind: "business"`) default **disabled** for any org that already has a stored `enabled_modules` setting row — `parseStoredEnabledModules()` filters unknown ids out rather than treating them as newly-available. Every existing dev/prod org will need `alpha-testing` explicitly enabled via `PATCH /api/admin/modules` (real code path, `admin.modules.manage` permission) after this ships. Only orgs provisioned after this change get it enabled by default.
- Any client component that imports from a service module which itself imports `@/lib/db` or `@/lib/rbac` will pull Prisma/next-cache into the browser bundle and hard-fail at compile time. Shared enum/constant arrays needed by both server service code and client components must live in a separate `constants.ts` with zero server-only imports (see `src/modules/alpha-testing/constants.ts`).

## 9. Phase ordering from here

Per TAST.md §26: Phase 3 (Alpha Testing module: schema + UI + API, no agents yet) → Phase 4 (agent runtime: `AgentProfile`, role/department knowledge packs, scheduler, event subscription) → Phase 5 (wire agents to real workflows) → Phase 6 (Developer Agent pipeline) → Phase 7 (5-day run) → Phase 8 (hardening + report).

Proceeding to Phase 3 next: Alpha Testing module schema + UI, since it has no dependency on the agent runtime and is independently useful (humans can file threads immediately).
