Mandatory Monolith UI rules

Before creating, changing, or reviewing any user-facing UI, read:

docs/MONOLITH_UI_DESIGN_SYSTEM.md

docs/engineering/CODE_ORGANIZATION.md when present

docs/engineering/PERFORMANCE.md when present

The current production component implementations and /admin/design-system are authoritative. The dashboard is the composition reference and CHA is the operational reference.

Implement shared UI in the approved owner folders under src/components; implement genuine module compositions under src/modules/<module>/components. src/components/monolith is the public aggregation/catalogue boundary and must not contain a second component implementation.

Do not add new selectors to src/styles/legacy-compatibility.css. Do not claim a route is migrated without current source and runtime verification.

# List-page shell standard (reference: `src/app/(dashboard)/todo/todo-client.tsx`)

The `/todo` page's 2026-10-22 rework is the house pattern for any list/record page (tasks, queues, record tables). Follow it on other pages doing the same kind of layout work; don't reinvent per-page.

- **Page header**: icon (no background, no border, just `text-(--frappe-primary)`, ~20-22px) sitting next to a bold title on the same row — no uppercase eyebrow label above the title. Subtitle goes below, indented to align under the title (not under the icon).
- **Header action buttons**: wrap the row in `flex flex-wrap items-center justify-between gap-4` so buttons stay right-aligned on wide screens and drop to their own line when cramped, instead of folding button text mid-word. Every button gets `whitespace-nowrap`.
- **List shell**: wrap the whole list in `OperationalDataTable` (`src/components/data-display/operational-data-table.tsx`) with `className="p-0 overflow-hidden"` so the shell stays rounded while content controls its own padding per section.
- **List header inside the shell**: plain bold title via `OperationalDataTableHeader` (no eyebrow, no count-in-title, no colored stat-pill badges) with `className="items-center"` so the title baseline matches the actions row. Put the search input + quick-view filter pills together in the `actions` slot, one line, right of the title.
- **Quick views**: pill buttons only — no separate dropdown filters duplicating what quick-view pills already do. Independent toggle filters (e.g. "Reminder on") get their own pill alongside the mutually-exclusive status pills, not a second dropdown.
- **Rows**: `divide-y` list, no horizontal padding on the outer wrapper so rows run edge-to-edge like a datatable, but keep each row's *internal* content in its original card-style detail layout (status icon, badges, title, description, meta line, progress bar, action buttons) — don't flatten rows into literal `<table>` columns unless asked.
- **Buttons on a solid `--frappe-primary` background**: use `text-(--frappe-primary-foreground)`, never hardcoded `text-white`. The foreground token is computed per accent (Light/Night/Violet) in `monolith-app-shell.tsx`; hardcoding white breaks contrast on lighter accents like Violet. This applies to shared primitives too (`OperationalPageButton`, `OperationalFilterOption` active states already fixed).
- **Header lives in the client component, not `page.tsx`**: render the icon+title+subtitle block and the primary action buttons (export, bulk actions, create) in the *same* `section` inside the `"use client"` file, as one `flex flex-wrap items-center justify-between gap-4` row — title block left, all buttons grouped right in one cluster (don't split buttons into multiple sub-groups). `page.tsx` (server component, data fetch only) should just return `<WhateverClient ... />` with no header JSX of its own; reference: `src/app/(dashboard)/notifications/page.tsx` + `notifications-client.tsx` after the 2026-10-22 rework.
- **Every dropdown/select is `DropdownSelect`** (`src/components/ui/dropdown-select.tsx`) — never a native `<select>`. It's the canonical animated dropdown (staggered item entrance/exit, chevron rotate) matching the house reference (21st.dev "Animated Staggered Dropdown"). Swap every native select found on a page you're touching, not just new ones.
- **Secondary/advanced filter field labels**: `text-xs font-medium text-slate-500 dark:text-slate-400`, not the uppercase/bold/tracking-wide eyebrow style (`text-[10px] font-bold tracking-wider uppercase`) — that heavier style is reserved for the page eyebrow, not ordinary field labels inside a filter drawer.
- **"Clear filters" and similar secondary utility buttons**: before keeping as a full labeled button in the primary action row, check whether a quick-view pill already covers the same reset. If the button still does real work (e.g. it also clears fields a pill can't reach, like an advanced-filters drawer), keep it but demote it to a small icon-only button placed next to the control it actually affects (e.g. beside the "Advanced filters" disclosure toggle), not inlined with the page-level action buttons.

# Monolith UI Migration Rules

Read these files before changing UI code:

1. `docs/MONOLITH_UI_DESIGN_SYSTEM.md`
2. `docs/UI_DESIGN_SYSTEM_MIGRATION_STATUS.md`
3. `docs/ui-route-audit.md`
4. `docs/ui-component-and-style-ownership-audit.md`
5. `docs/ui-migration-handoff.md`
6. `docs/engineering/CODE_ORGANIZATION.md` when present
7. `docs/engineering/PERFORMANCE.md` when present

The authoritative visual references are:

- the existing working `/dashboard`
- the current production component implementations in:
  - `src/components/ui`
  - `src/components/layout`
  - `src/components/forms`
  - `src/components/data-display`
  - `src/components/feedback`
  - `src/components/navigation`
  - `src/components/providers`
  - `src/modules/<module>/components`
- the live `/admin/design-system` catalogue

Rules:

- The new design system is the only active UI system.
- Do not apply it as a CSS skin over legacy pages.
- Preserve all business logic, RBAC, server actions, integrations, and validation.
- Back up legacy visual code before removing it.
- Do not redesign the working dashboard.
- Use centralized design tokens and shared production components.
- Use canonical primitives from `src/components/ui`, explicit shared component
  owners under `src/components/{data-display,forms,layout,navigation,feedback,providers}`,
  and module-owned UI under `src/modules/<module>/components`.
- `src/components/monolith` is compatibility/catalogue-only during migration.
  Do not add a second production implementation there.
- `src/components/monolith/index.ts` is the supported public API/barrel.
- `src/components/monolith/catalogue/**` contains typed catalogue entries and live specimens only.
- Do not create one-off buttons, fields, cards, tables, badges, alerts,
  navigation, loading states, or typography.
- Support Light, Night, and Violet themes.
- Do not use inline hex colors when a semantic token exists.
- Do not declare completion until every discovered route is verified.
- Update `docs/UI_DESIGN_SYSTEM_MIGRATION_STATUS.md` after every migration batch.
- Update `docs/ui-migration-handoff.md` before ending an incomplete session.
- Regenerate `docs/ui-route-audit.md` and `docs/ui-component-and-style-ownership-audit.md`
  whenever route/state classification or ownership evidence changes materially.
- Run lint, type checking, and relevant tests after every migration batch.
- Always run Node.js commands with an 8 GB heap by setting
  `NODE_OPTIONS=--max-old-space-size=8192` before execution. In PowerShell, use
  `$env:NODE_OPTIONS='--max-old-space-size=8192'` in the same process that
  launches the command so child processes inherit it.
- Do not compile files inside `OLD UI code`.

# Biz-Dev Agent Pod rules

Module: `src/modules/biz-dev-agents/`, routes under `/biz-dev`. See `docs/biz-dev-agents/inputs.md` for the full requirements history and rationale behind every rule below.

- No LinkedIn scraping or login-automation, ever. Contact discovery is via Firecrawl Alexandria enrichment providers (`fullenrich`, `datalegion`) or ordinary public web-search snippets only.
- No lead or compliance-fact fabrication. Every `BizDevProspect` requires a non-nullable `sourceUrl`; every `BizDevComplianceReport` claim carries a trust tier (VERIFIED | AI_INFERRED | UNVERIFIED). NULL when unknown — never invent an importer, contact, regulation, or HS code.
- Every LLM/enrichment call must check `BizDevStrategyBudget` first (`strategy-budget.ts`). A breached budget fires that strategy (`EXHAUSTED_FIRED`) — it does not silently keep spending.
- Google Ads spend requires a human-set monthly cap and manual enable. This is a deliberate, permanent exception to the module's "no human intervention" default — never make real-money ad spend autonomous.
- `docs/biz-dev-agents/inputs.md` must stay updated with every new instruction for this module — append, never rewrite history.
- Agents are not `User`/RBAC identities (deliberate divergence from the `alpha-testing` module's `AgentProfile`). Scope new agent logic to `orgId`/`campaignId` with a narrow tool allow-list, not a fake employee account.
- Marketing agent (`run-marketing.ts`) drafts outreach only — it must never call `sendCompliantEmail` directly without an explicit human "Send" action. This build environment's own sandbox blocked an autonomous-send version even after explicit user approval; treat that as a standing constraint, not a one-off.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
