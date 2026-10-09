# KPI & Performance Management System — Final Audit & Recommendation Report

**Module:** `src/modules/kpi` · **UI:** `/ams/kpi/*` + `/ams/my-performance`
**Implemented:** 2026-09-10 · **Spec:** §1–36 of the KPI & Performance brief

---

## 0. Executive summary

An objective, mostly-automatic performance-scoring layer now sits under the AMS
appraisal engine. ~90% of KPI inputs are collected automatically from nine
existing modules; monthly scores roll up against a configurable 20,000-point
target, lock immutably, feed a transparent 60/40 appraisal score with an
evidence-based recommendation, and drive Employee-of-the-Month recognition. The
architecture is data-driven (KPI behaviour is JSON, not code), org-scoped, and
industry-agnostic.

**Status: production-ready for pilot** on the seeded departments, with the
follow-ups in §7 to be closed before org-wide rollout.

---

## 1. System audit

### Architecture
- New module `src/modules/kpi/` — pure `scoring.ts`, `engine/` (collectors,
  run-period, lock-period, annual, anomaly, resolve-assignments),
  `appraisal-fusion.ts`, `eom.ts`, `pdf/`, `policy.ts`, `service.ts`, `demo.ts`,
  `defaults.ts`, `seed-system.ts`, `access.ts`, `audit.ts`.
- Follows established Monolith patterns: `getSessionOrUnauth` / `requirePermission`
  / `zod` server actions, `PerformanceSection` + `@/modules/performance/components`
  UI barrel, `requireCronSecret` cron, `@react-pdf/renderer` documents (as AMS
  letters), `Announcement` model for publication.
- `architecture:check`, `design-system:verify`, `tsc --noEmit`, ESLint: **all clean.**

### Database
- ~20 additive `Kpi*` models + `KpiAppraisalLink` + `EmployeeOfMonthCategory` /
  `EmployeeOfMonthAward`. **No changes to existing model columns.** Applied via
  `prisma db push` (dev Neon has drifted from migrations); a committed migration
  SQL must be authored before deploy.
- All rows `orgId`-scoped with `onDelete: Cascade`. Unique constraints prevent
  double-counting (`KpiInputFact` dedupeHash, `KpiScore` per period/employee/KPI,
  `KpiMonthlyResult` per period/employee, `EmployeeOfMonthAward` per
  period/category).
- `KpiAuditLog` is append-only (no update/delete path in app code).

### APIs
- Server actions per UI area (definitions, periods, policy, manual, eom, demo,
  integrity, appraisal) — all permission-gated.
- `GET /api/kpi/reports?type=org|employee|annual` → PDF, scoped by
  `kpi.score.view_all` / reporting-chain visibility.
- `GET /api/cron/kpi-monthly` — monthly calculation, DRAFT only, notifies HR;
  **HR locks manually.** Registered in `vercel.pro.json` (⚠ gitignored — not in
  the tracked `vercel.json`).

### Performance
- `runPeriod` rewritten to **delete + bulk `createMany`** (chunked, ranks folded
  in memory) + a 2-pass team rollup: **~3.8 s for 50 employees / 81 KPI
  definitions** (was ~88 s with per-row upserts). Idempotent — re-run produces
  zero duplicate scores.
- `recomputeAnnualPool` and demo seeding likewise bulk-write.

### Permissions / security
- 12 `kpi.*` permissions in group `KPI`; full set → Admin + HR
  (→ `hr@adarshshipping.in`), `kpi.manual.evaluate` → Manager/TL,
  view/integrity/eom → Management/Director. Registered on the `ams` module
  manifest.
- Employees see only their own data (scoped by `userId`); managers see only
  `managerId`/`tlId` reports (`visibleEmployeeIds`).
- Overrides require `kpi.score.override`; every manual entry needs a reason and
  retains the original value.

---

## 2. KPI audit

### Definitions & data sources
- 81 seeded definitions: 7 common (ORG scope, allocations sum to exactly
  20,000), 5 per canonical department, 8 Manager/TL overlays, 5 generic per
  populated department without a specific set.
- **9 collectors**: `attendance`, `leave` (leave-days + HR requests-actioned),
  `work-report`, `task`, `crm` (leads / follow-ups / quotations / conversion /
  tickets / escalations), `cha` (jobs handled / closed / delayed / filed),
  `accounting` (invoices / payments / reconciliations), `recruit` (requisition
  TAT / onboardings), `ams` (appraisals progressed / reviews submitted).
- **Automatic vs manual:** of the seeded catalogue, ~82% of KPIs are automatic.
  Every employee in a populated department clears the spec §8 minimum
  (≥10 KPIs, ≥8 automatic). Verified: `belowMin = 0` for all populated
  departments.

### Policy visibility (spec §20)
- The employee-facing policy is a 22-section document (purpose, coverage, what is
  measured, calculation, targets, bands, categories, department / role KPIs,
  attendance / leave / work-report rules, bonuses, deductions, 60/40 weightage,
  self & reviewer appraisal, improvement process, Employee of the Month, appeals,
  data-correction, audit, override rules). It renders in-app at
  `/ams/kpi/policy` for **every employee**, with version history visible to all.
  Only managers see the draft / publish controls. Published directly from AMS.

### Calculation & weightages
- `scoring.ts` is pure and unit-tested against the spec worked examples:
  §14 `20,000 − 2×500 − 4×100 = 18,600`; §15 perfect-attendance `+500` bonus;
  the six §4 performance bands.
- Formula modes: allocation-minus-deduction, points-per-unit (capped),
  target-ratio, boolean-bonus, threshold-bands. Weightage, thresholds, min/max,
  effective dates, and department/role/employee scope are all per-definition and
  editable in the UI with no deploy.
- Policy (`monthlyTargetPoints`, `annualTargetPoints`, slabs, bonus rules,
  deduction rules, 60/40 split) is versioned; only one PUBLISHED version is
  active; previous versions are retained.

### Anti-inflation (key correctness control)
An automatic KPI whose source module has no collector, or that produced no fact,
is **UNMEASURED** — recorded as 0 with a "No data collected" note and **excluded
from the monthly total** and the measured-KPI count. It never silently earns its
full allocation. Surfaced as `run.unmeasuredKpis` and per-employee warnings.

### Department / role fairness
- Department KPIs differ by department (spec §9); Manager/TL overlays add
  team-performance KPIs computed from reports' scores in a second pass (spec §10)
  — managers are not judged solely on individual output.
- Employees are never evaluated against Manager-level KPIs.

---

## 3. Workflow gap analysis (spec §31)

| Gap | KPI impact | Recommended change |
|---|---|---|
| `Unassigned` department — 9 employees with no `departmentId` | Only common KPIs apply → below the 10-KPI minimum | HRMS data fix: assign these users to a department |
| Manager team-KPI 2-pass rollup ignores sub-managers' own reports (one level deep) | Multi-tier managers under-credited for skip-level teams | Extend the rollup to the transitive report tree |
| CHA documentation turnaround / error-rate, and "collection follow-up" | Kept as manual KPIs — no clean source model | Add timestamped stage events to CHA docs / a receivables follow-up entity, then collectors |
| `WorkReport` "missing day" = every working day with no row | Roles that don't file daily reports are penalised | Per-role "daily work report required" flag; collector reads it |
| Attendance KPIs depend on the attendance module's nightly status job | A stale job makes a month read as absent/missing | `runPeriod` should check attendance-job freshness and warn |
| CRM and HRMS have parallel `incentives` modules | Possible double-count once revenue KPIs are added | Reconcile incentive KPIs against `IncentiveEntry` first |
| No `effectiveTo` auto-handling when a KPI is replaced mid-year | Historical months could re-score differently on re-run | Snapshot the definition set into the locked month (partly mitigated by lock) |

---

## 4. Integrity audit (spec §21–22)

- **Immutability:** locking a month snapshots every `KpiMonthlyResult` (+ scores)
  into an immutable `snapshot` JSON, freezes `KpiInputFact`, and blocks re-runs.
  Reopening requires `kpi.period.manage` + a mandatory reason and is audited.
- **Audit trail:** append-only `KpiAuditLog` records definition CRUD, weightage
  changes, period run/lock/reopen, manual entries/overrides/decisions, policy
  publish, criterion mapping, EOM decisions, anomaly decisions, appraisal fusion.
  Viewable at `/ams/kpi/integrity`.
- **Anomaly detection** (post-calculation): SPIKE (month > 140% of the employee's
  trailing 3-month average and +4,000), EXCESSIVE_OVERRIDE (>3 manual entries on
  one employee), BULK (6+ manual entries by one submitter within 10 minutes),
  BACKDATED (manual entry created > 14 days after period close). Flags go to an
  HR review queue (Confirm / Dismiss); a CONFIRMED flag excludes the employee
  from Employee-of-the-Month.
- **Override control:** managers/TLs can only touch the manual portion. Automatic
  scores are never directly editable; an override keeps the original value
  visible, requires a reason, and is HR-auditable.
- **Timestamp integrity:** dedupeHash on facts; collectors ignore source rows
  created after period-close + grace.

**Residual risks:** location/IP evidence is captured for app/API audit rows but
not yet for cron-sourced changes; the anomaly thresholds are currently
hard-coded (should move to the KPI policy).

---

## 5. UI/UX audit

- 11 pages under `/ams/kpi` + `/ams/my-performance`, all on the AMS
  `PerformanceWorkspaceFrame` with route metadata, `PerformanceSection`
  primitives, dark/light theme, responsive tables (`overflow-x` shells).
- Empty / loading / error / validation states present (banners on every action
  form; "no period / no data" fallbacks on every read page).
- `design-system:verify` (primitive usage, coverage, style boundary): **pass**,
  0 raw-control violations.
- **QA sweep (Playwright, this pass):** all 25 KPI + AMS appraisal routes
  crawled as HR, Manager and Employee — every page returns 200, renders real
  content, no console errors, no error boundaries, no horizontal overflow, no
  failed requests. Employee and Manager are correctly redirected away from
  `/ams/kpi/definitions`, `/periods`, `/demo`; their own performance and the
  policy load fine. Two bugs found and fixed — see §7.
- Accessibility: forms use `Label` + named inputs; tables use semantic
  `thead`/`th`. Not yet screen-reader tested — recommend an Accessibility
  Auditor pass before org-wide rollout.
- Known cosmetic: the AMS layout renders an outer route header plus the page's
  own section header (pre-existing pattern, matches sibling AMS pages).

---

## 6. Testing audit

- **Unit (vitest, 31 tests):** `scoring.ts` (formula modes, spec worked
  examples, slab resolution, consistency/trend), `resolve-assignments.ts`
  (scope + effective-dating + §8 coverage), `appraisal-fusion.ts`
  (recommendation bands, never "useless"/termination).
- **Engine e2e (throwaway scripts, run this session):** demo seed → score → lock
  → re-run blocked → reopen → teardown → audit; idempotency (0 duplicate scores);
  perf (~3.8 s / 50 employees); coverage (`belowMin = 0`); team rollup produces
  non-zero manager scores; EOM compute → approve → publish → `Announcement`
  created with the spec §19 wording; all three PDF reports return
  `200 application/pdf`.
- **Playwright workflow suite** — `npm run test:playwright:kpi`
  (`scripts/playwright-kpi-workflows.mjs`): HR login → dashboard (no console
  errors) → create KPI definition → reopen-if-locked → demo seed+score → scores
  populated → **lock** → **locked-blocks-rerun** → policy draft+publish → EOM
  compute → integrity → org PDF → demo teardown; plus optional employee negative
  path. **14/14 passing.** ⚠ writes a KPI definition + a policy version — run
  against a disposable DB.
- **Route/role crawl** — `scripts/_kpi-qa-crawl.mjs` / `_kpi-qa-roles.mjs`:
  25 routes × 3 roles, asserting status, console cleanliness, content presence,
  overflow and permission gating.
- **Not yet:** load test at multi-thousand-employee scale; regression suite in
  CI; security test of the report endpoints for IDOR beyond the reporting-scope
  check (which is present).

---

## 7. Final recommendations

### Fixed during this QA pass
- **Number formatting hydration mismatch.** KPI client components used
  `Number.toLocaleString()` with no locale; the server (Node `en-IN`) grouped
  `240000` as `2,40,000` while some browsers rendered `240,000`, aborting
  hydration of that subtree — which left server-action forms (e.g. **Lock**)
  non-functional. All KPI number and date formatting is now pinned to a fixed
  locale / UTC on both server and client.
- **`lockPeriod` P2025 race.** The lock loop `findMany`-then-`update`d each
  monthly result; a concurrent / leftover `runPeriod` (delete-first) could
  remove a row mid-loop, throwing "no record found" and leaving the period
  unlocked. It now flips the period to `LOCKED` **first** (so `runPeriod`
  refuses to touch it), loads all scores in one query, tolerates a vanished row,
  and has an `updateMany` safety net.

### Production-ready now
- KPI engine, scoring, monthly lock/immutability, audit trail.
- Attendance / leave / work-report / task / CRM / CHA / accounting / recruit /
  AMS collectors.
- Policy centre with versioning + publish; dynamic KPI definition builder.
- 60/40 appraisal fusion + recommendation engine (read-only; does not touch the
  AMS hike engine).
- Employee of the Month → Announcements.
- Integrity dashboard + anomaly detection.
- PDF reports (org monthly, employee monthly, annual summary).

### Requires work before org-wide rollout
1. **Author a committed Prisma migration** for the `Kpi*` / EOM tables and run it
   on staging/production (dev used `db push`).
2. **Add the `kpi-monthly` cron to the tracked `vercel.json`** (currently only in
   the gitignored `vercel.pro.json`).
3. **Fix the `Unassigned` employees** — assign departments in HRMS.
4. **Move anomaly thresholds and the system-score cap into the KPI policy** so
   they are configurable without a deploy.
5. **Accessibility audit** of the 11 KPI pages.
6. **CI**: wire `vitest` KPI suite + a disposable-DB Playwright run into the
   pipeline.

### Remaining risks
- Un-instrumented KPIs are safely excluded, but a department scored before its
  collectors exist will show artificially low totals — **do not run real
  periods for Accounts/HR-heavy months until their managers confirm coverage.**
- The 2-pass team rollup is one level deep.
- `demo.ts` and `runPeriod` write outside a single transaction (bulk inserts are
  chunked); a mid-run failure leaves the period in `CALCULATING` then reset to
  `OPEN`/`REOPENED` by the catch — re-run is safe (delete-first), but a
  monitoring alert on periods stuck in `CALCULATING` is advisable.

### Recommended policy changes
- Define exempt leave categories explicitly per company policy (currently a
  sensible default list in `defaults.ts`).
- Decide the review window for the 60/40 fusion (currently the trailing 12
  months ending in the appraisal's due month) and the system-score cap
  (currently 110%).
- Confirm the six performance bands and the 20,000/240,000 targets, or adjust in
  a new policy version.

### Recommended workflow changes
- CHA: emit timestamped documentation stage-transition events so turnaround and
  error-rate KPIs can be automated.
- Accounts: add a receivables follow-up entity for the "collection follow-up" KPI.
- HRMS: add a per-role "files a daily work report" flag.
- Attendance: expose a "last successful status job" timestamp the KPI run can
  check.

---

## 8. Fundamental principle check

> *If the work happens inside Monolith Engine, the system should be able to
> measure it wherever technically feasible.*

Nine modules are instrumented; un-instrumented activities are explicitly flagged
as unmeasured rather than guessed; new KPIs and policy changes need no deploy;
every automatic figure is itemised and traceable to source records; and the
final appraisal number is transparent and auditable. The remaining gaps in §3
and §7 are workflow-data gaps, not architectural limits.
