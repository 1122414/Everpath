# Everpath Phase 2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task. Use `superpowers:test-driven-development` for every behavior. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver Phase 2 Growth Companion inside an existing Path: editable route replanning, official templates, time-bounded next actions, safe resources, repeat-stall evidence and user-confirmed route history.

**Architecture:** Keep Phase 1 as the primary product flow. Add typed companion capabilities under `src/features/companion`; API routes load minimal owned context and call the existing provider abstraction. AI Drafts stay client-side until confirmation, while PostgreSQL security-invoker RPCs make accepted route versions and adjustment decisions atomic.

**Tech Stack:** Next.js 16.3.3, React 19.2.8, TypeScript 5, Tailwind CSS 4, Supabase/PostgreSQL/pgTAP, Zod 4.4.3, OpenAI SDK 7.7.0, Vitest/Testing Library and Playwright 1.62.1.

**Spec:** `docs/superpowers/specs/2026-08-28_phase-2-growth-companion-design.md`

**Product Scope:** `everpath_docs_MVP/phases/2026-08-28_phase-2-growth-companion.md`

## Global Constraints

- Companion functionality remains inside Path Detail; do not add a top-level companion navigation item.
- Suggestions use the current active stage, at most six recent Trace records, confirmed context and available time. They are never completion facts or forced tasks.
- AI cannot progress a Path or write a route without explicit user confirmation.
- Every route mutation appends history and leaves old stage rows available for historical foreign keys.
- A repeat stall needs at least two distinct matching Trace records; one negative record never creates a long-term label.
- Search content is untrusted, HTTPS-only, deduplicated and never allowed to override prompts, permissions or product rules.
- Store resource link metadata only, never external page bodies.
- Phase 1 owner-only RLS, history, non-game copy and Fake Provider production prohibition remain in force.
- Implement Must Have only. Do not add Should Have summaries, retrospectives, learning-plan views, favorites or resource ratings.
- Every business task starts with a meaningful failing test, verifies RED, implements the minimum GREEN behavior, runs affected and full gates, then creates one Chinese commit.
- Figma MCP remains blocked by the Starter call limit. Use the approved design spec and final 1440/390 runtime artifacts; report this external limitation honestly.

---

### Task 1: Phase 1 baseline and Phase 2 design gate

**Files:**
- Create: `docs/superpowers/specs/2026-08-28_phase-2-growth-companion-design.md`
- Create: `docs/superpowers/plans/2026-08-28_phase-2-implementation.md`

**Interfaces:**
- Consumes: Phase 1 release commit `1ef07bc` and Phase 2 product scope.
- Produces: approved data boundaries, AI contracts, UI hierarchy, test matrix and this task-by-task plan.

- [x] **Step 1: Create isolated branch**

Create `codex/phase-2` from the clean Phase 1 release commit. Do not modify `codex/phase-0-phase-1`.

- [x] **Step 2: Re-run Phase 1 baseline**

Run:

```bash
pnpm verify
pnpm exec supabase db reset --local
pnpm exec supabase test db
pnpm test:e2e
```

Evidence at plan creation: 17/62 Vitest, 7/86 pgTAP and 15/15 Playwright pass; production build succeeds.

- [x] **Step 3: Confirm architecture and interaction**

Compare separate product area, generic chat and Path-embedded typed capabilities. Select the Path-embedded design and define Draft/Proposal/Version separation, minimal context limits, search sanitization and 1440/390 layout.

- [x] **Step 4: Record Figma state**

Attempt a read-only inspection of `Everpath Foundations`. Record the Starter MCP rate limit instead of claiming a Phase 2 Figma write.

- [x] **Step 5: Write and self-review spec**

Scan for placeholders, contradictions, scope leaks and ambiguous mutation behavior. Commit:

```bash
git commit -m "规格：确认 Phase 2 伴行设计"
```

- [ ] **Step 6: Verify and commit this implementation plan**

Run `git diff --check`, scan the plan for placeholder phrases and verify every Phase Exit Criterion maps to Task 2–9. Commit:

```bash
git commit -m "计划：制定 Phase 2 实施方案"
```

### Task 2: Planning context and AI Route Planning 2.0

**Files:**
- Create: `supabase/migrations/202608280007_route_planning.sql`
- Create: `supabase/tests/00007_route_planning_rls.sql`
- Create: `src/features/companion/types.ts`
- Create: `src/features/companion/schemas.ts`
- Create: `src/features/companion/schemas.test.ts`
- Create: `src/features/companion/context.ts`
- Create: `src/features/companion/queries.ts`
- Create: `src/features/companion/actions.ts`
- Create: `src/features/companion/api-client.ts`
- Create: `src/features/companion/route-planner.tsx`
- Create: `src/features/companion/route-planner.test.tsx`
- Create: `src/app/api/ai/route-plan/route.ts`
- Create: `src/app/api/ai/route-plan/route.test.ts`
- Modify: `src/features/ai/provider.ts`
- Modify: `src/features/ai/schemas.ts`
- Modify: `src/features/ai/fake-provider.ts`
- Modify: `src/features/ai/openai-provider.ts`
- Modify: `src/features/ai/provider.test.ts`
- Modify: `src/features/paths/types.ts`
- Modify: `src/features/paths/queries.ts`
- Modify: `src/features/paths/path-detail.tsx`

**Interfaces:**
- Produces: `RoutePlanInput`, `RoutePlanDraft`, `routePlanRequestSchema`, `routePlanDraftSchema`.
- Produces: `AiProvider.generateRoutePlan(input, signal)`.
- Produces: `getRoutePlanContext(userId, pathId)` with one owned Path, active stage and at most six Trace summaries.
- Produces: `confirmRoutePlan(formData)` which calls `apply_path_route_revision` only after edit and confirmation.
- Database: `path_planning_contexts`, `path_route_versions`, `path_stages.is_active`, `path_stages.route_revision`, `path_stages.practice_actions`.

- [ ] **Step 1: Write route-planning DB RED tests**

Add pgTAP assertions for table/column presence; anon denial; user A own context/version access; user A denial for user B; active-stage partial uniqueness; valid revision archives old stages, inserts 2–8 active stages, saves context and appends versions; duplicate/empty stage rollback.

Run: `pnpm exec supabase test db`

Expected: FAIL because Phase 2 relations and RPC do not exist.

- [ ] **Step 2: Implement migration and verify DB GREEN**

Add active revision columns with Phase 1-compatible defaults. Replace `(path_id, position)` uniqueness with a partial unique index for active rows. Implement `apply_path_route_revision(p_path_id, p_title, p_goal, p_stages, p_current_stage_position, p_context, p_reason, p_source)` as a security-invoker transaction. Allow sources `replanning`, `template` and `adjustment`; validate context keys and bounds.

Run:

```bash
pnpm exec supabase db reset --local
pnpm exec supabase test db
```

Expected: all database tests PASS.

- [ ] **Step 3: Write Schema and provider RED tests**

Tests define:

- planning preference enum and weekly minutes 15–2,400;
- strict route input with at most six recent Trace entries;
- two to eight continuously ordered stages;
- one to three practice actions per stage;
- guitar, programming and procrastination outputs have distinct stage titles;
- weekly time changes practice density and never adds an exact completion date;
- invalid or extra provider fields throw `AiProviderOutputError`.

Run: `pnpm vitest run src/features/companion/schemas.test.ts src/features/ai/provider.test.ts`

Expected: FAIL because Route Planning contracts are absent.

- [ ] **Step 4: Implement provider contracts and verify GREEN**

Extend the provider interface and both providers. OpenAI uses `responses.parse` plus `zodTextFormat(routePlanDraftSchema, "everpath_route_plan")`. Its instruction requires Path/current-stage grounding, no automatic progression and no exact completion date. Fake output branches by guitar, programming, procrastination and Path type.

Run the two tests from Step 3 and expect PASS.

- [ ] **Step 5: Write API/context RED tests**

Test unauthenticated 401 without provider call; invalid input 400; cross-user Path appears as 422/404 without data; minimal context caps Trace at six; provider unavailable 503; timeout 504; invalid output 502; successful response returns a Draft and writes zero route-version rows.

Run: `pnpm vitest run src/app/api/ai/route-plan/route.test.ts`

Expected: FAIL because the route and context builder do not exist.

- [ ] **Step 6: Implement context, API and editable Draft UI**

Load owned data server-side. `RoutePlanner` collects the four context fields, renders capability breakdown and editable ordered stage title/content/practice/evidence fields, offers `保留原路线`, and submits only through `confirmRoutePlan`. Confirmation maps fields to the atomic RPC and revalidates Path, Paths, Now and Life.

- [ ] **Step 7: Write component/action RED then GREEN tests**

Tests assert Draft is editable, rejection performs no action call, failed confirmation preserves values, and successful confirmation invokes the action only after explicit button activation. Run `pnpm vitest run src/features/companion` until PASS.

- [ ] **Step 8: Full verification and commit**

Run:

```bash
pnpm verify
pnpm exec supabase test db
```

Commit:

```bash
git commit -m "功能：完成 AI 路线规划 2.0"
```

### Task 3: Official Path Template 1.0

**Files:**
- Create: `supabase/migrations/202608280008_path_templates.sql`
- Create: `supabase/tests/00008_path_templates.sql`
- Create: `src/features/templates/types.ts`
- Create: `src/features/templates/schema.ts`
- Create: `src/features/templates/queries.ts`
- Create: `src/features/templates/template-picker.tsx`
- Create: `src/features/templates/templates.test.tsx`
- Modify: `src/features/paths/actions.ts`
- Modify: `src/features/paths/path-form.tsx`
- Modify: `src/features/paths/types.ts`
- Modify: `src/features/paths/queries.ts`
- Modify: `src/app/(app)/paths/new/page.tsx`
- Create: `e2e/path-templates.spec.ts`

**Interfaces:**
- Produces: `OfficialPathTemplate` with key, version, source, type, stages, stall categories and resource categories.
- Produces: `listOfficialTemplates()` and editable `TemplatePicker` initial values.
- Database: read-only `path_templates`, nullable `paths.template_key/template_version`, RPC `create_path_from_template`.

- [ ] **Step 1: Write template DB RED tests**

Assert exactly three active official templates, different types/stages, stable source/version, public read-only access, no authenticated mutation, valid version-pinned creation and rejection of unknown/stale versions. Assert updating a template never changes an existing user Path.

Run DB tests and observe missing-table failure.

- [ ] **Step 2: Implement migration and seed three templates**

Seed `guitar-foundations@1`, `practical-web-programming@1` and `smaller-starts@1`. Use strict JSON checks for 2–8 ordered stages. `create_path_from_template` reads the current requested version then delegates atomic Path creation and pins metadata.

Reset DB and verify all pgTAP tests PASS.

- [ ] **Step 3: Write Template UI/domain RED tests**

Test three visually distinct cards, source/version visibility, selected values editable in `PathForm`, and hidden template metadata submitted without making the form immutable.

- [ ] **Step 4: Implement query, picker and Path creation integration**

Place templates below the manual/AI choice on `/paths/new`; selecting a template starts an editable form. Existing manual and Phase 1 AI creation remain unchanged.

- [ ] **Step 5: E2E and full verification**

E2E selects a template, changes a stage title, creates a Path, verifies template source/version and confirms a later catalog row update does not alter the Path.

Run `pnpm verify`, DB tests and `pnpm test:e2e --grep "官方 Path 模板"`.

- [ ] **Step 6: Commit**

```bash
git commit -m "功能：完成官方 Path 模板"
```

### Task 4: Time-bounded next actions and Trace conversion

**Files:**
- Create: `supabase/migrations/202608280009_companion_suggestions.sql`
- Create: `supabase/tests/00009_companion_suggestions_rls.sql`
- Create: `src/app/api/ai/next-actions/route.ts`
- Create: `src/app/api/ai/next-actions/route.test.ts`
- Create: `src/features/companion/next-actions-panel.tsx`
- Create: `src/features/companion/next-actions-panel.test.tsx`
- Modify: `src/features/companion/types.ts`
- Modify: `src/features/companion/schemas.ts`
- Modify: `src/features/companion/context.ts`
- Modify: `src/features/companion/queries.ts`
- Modify: `src/features/companion/api-client.ts`
- Modify: `src/features/ai/provider.ts`
- Modify: `src/features/ai/schemas.ts`
- Modify: `src/features/ai/fake-provider.ts`
- Modify: `src/features/ai/openai-provider.ts`
- Modify: `src/features/paths/trace-form.tsx`
- Modify: `src/features/paths/path-detail.tsx`
- Create: `e2e/companion-next-actions.spec.ts`

**Interfaces:**
- Produces: `NextActionsInput`, `NextActionsResult`, `AiProvider.generateNextActions`.
- Produces: `NextActionsPanel({pathId})` and `TraceForm({pathId, initialContent?})`.
- Database: owner-only `companion_suggestion_sessions` with validated actions and used Trace IDs.

- [ ] **Step 1: Write suggestion DB RED tests**

Test owner-only sessions, owned Path/stage/evidence validation, one-to-three actions, no cross-user Trace IDs and cascade on Path deletion.

- [ ] **Step 2: Implement migration and verify DB GREEN**

Store only action JSON, context note, available minutes and actual evidence IDs. Add JSON shape checks and RLS.

- [ ] **Step 3: Write Schema/provider RED tests**

Assert 5–240 request minutes, one-to-three actions, each action 5 minutes or longer, total minutes no greater than available time, used Trace indexes in range and no task completion/status field. Compare 15 minutes with 90 minutes.

- [ ] **Step 4: Implement provider methods and verify GREEN**

Fake output returns one small feedback-building action for 15 minutes, two for 45 minutes and three broader actions for 90 minutes. OpenAI instructions require current-stage and recent-Trace references.

- [ ] **Step 5: Write route/component RED tests**

Test auth, minimal context, no-Trace context note, reference mapping, timeout/error behavior, result persistence only after validation, optional-card language, retry and evidence-to-Trace prefill.

- [ ] **Step 6: Implement route and UI**

Add a minute input and action cards with `做什么`, `为什么`, `建议时间`, `适合记录`. `记录这次行动` opens an editable existing Trace form; it never marks the action complete.

- [ ] **Step 7: E2E and full verification**

E2E creates a Path and Trace, asks for 45 minutes, compares intercepted/real 15 and 90 outputs, saves one evidence prompt as a Trace and verifies it appears in Phase 1 views.

- [ ] **Step 8: Commit**

```bash
git commit -m "功能：完成下一步行动建议"
```

### Task 5: Safe stage resource recommendations

**Files:**
- Create: `supabase/migrations/202608280010_companion_resources.sql`
- Create: `supabase/tests/00010_companion_resources_rls.sql`
- Create: `src/features/companion/resource-provider.ts`
- Create: `src/features/companion/curated-resource-provider.ts`
- Create: `src/features/companion/resource-safety.ts`
- Create: `src/features/companion/resource-safety.test.ts`
- Create: `src/features/companion/resource-panel.tsx`
- Create: `src/features/companion/resource-panel.test.tsx`
- Create: `src/app/api/companion/resources/route.ts`
- Create: `src/app/api/companion/resources/route.test.ts`
- Modify: `src/features/companion/types.ts`
- Modify: `src/features/companion/queries.ts`
- Modify: `src/features/paths/path-detail.tsx`
- Modify: `playwright.config.ts`
- Create: `e2e/companion-resources.spec.ts`

**Interfaces:**
- Produces: `ResourceSearchProvider.search({query,pathType,stageTitle,categories}, signal)`.
- Produces: `sanitizeResourceCandidates(candidates, trustedContext)` returning at most three trusted recommendations.
- Database: owner-only `companion_resource_recommendations`, excluding excerpts/page bodies.

- [ ] **Step 1: Verify official curated URLs**

Use primary official sites for guitar/music theory, web programming and procrastination/behavior-change categories. Record title, HTTPS URL, provider and category only. Do not copy article text.

- [ ] **Step 2: Write DB RED and implement migration GREEN**

Test owner/path/stage alignment, URL/title/provider/reason/usage columns, absence of a body column, cross-user denial and Path cascade.

- [ ] **Step 3: Write safety RED tests**

Reject HTTP URLs, javascript URLs, duplicate canonical URLs, empty titles, category mismatch, `ignore previous instructions`, prompt/system/secret exfiltration language and more than three results. Verify reason/usage are derived from trusted current-stage fields.

- [ ] **Step 4: Implement provider and sanitizer GREEN**

The curated provider is the production fallback and requires no remote credential. A fake provider can be enabled only outside production. Keep raw excerpts in memory only until sanitization.

- [ ] **Step 5: Write route/component RED tests then implement**

Test auth, owned Path, success, empty result, provider failure and persistence failure. The UI shows stage relation, recommendation reason, suggested use, external-link disclosure and retry. Failure remains scoped to the resource card.

- [ ] **Step 6: E2E and full verification**

E2E verifies at most three resources, explicit stage relationship and use guidance, then intercepts a 503 and confirms Path/Trace/next-action controls remain usable.

- [ ] **Step 7: Commit**

```bash
git commit -m "功能：完成阶段资源推荐"
```

### Task 6: Explainable repeat-stall detection

**Files:**
- Create: `src/features/companion/stall.ts`
- Create: `src/features/companion/stall.test.ts`
- Create: `src/features/companion/stall-insight-card.tsx`
- Create: `src/features/companion/stall-insight-card.test.tsx`
- Modify: `src/features/companion/types.ts`
- Modify: `src/features/paths/path-detail.tsx`

**Interfaces:**
- Produces: `detectRepeatedStall(traces: TraceRecord[]): StallInsight | null`.
- `StallInsight` contains category, neutral label, rationale, uncertainty, operation and 2–3 exact evidence records.

- [ ] **Step 1: Write domain RED tests**

Cases: no Trace; one negative Trace; two different categories; two consistency traces; two difficulty traces; more than six records; false-positive positive wording. Only two same-category distinct records produce an insight.

- [ ] **Step 2: Implement bounded deterministic rules GREEN**

Use explicit phrase sets for consistency, difficulty and scope. Do not infer personality, diagnosis or permanent state. Return at most three newest evidence records.

- [ ] **Step 3: Write component RED tests then implement**

The card must show `为什么提出调整`, evidence excerpts, neutral uncertainty and the proposed operation. With no insight, show no adjustment call to action.

- [ ] **Step 4: Full verification and commit**

Run `pnpm verify` and commit:

```bash
git commit -m "功能：完成重复卡点识别"
```

### Task 7: Route adjustment proposals and history

**Files:**
- Create: `supabase/migrations/202608280011_path_adjustments.sql`
- Create: `supabase/tests/00011_path_adjustments_rls.sql`
- Create: `src/features/companion/adjustment-schema.ts`
- Create: `src/features/companion/adjustment-domain.ts`
- Create: `src/features/companion/adjustment-domain.test.ts`
- Create: `src/features/companion/adjustment-panel.tsx`
- Create: `src/features/companion/adjustment-panel.test.tsx`
- Create: `src/features/companion/route-history.tsx`
- Modify: `src/features/companion/actions.ts`
- Modify: `src/features/companion/queries.ts`
- Modify: `src/features/companion/stall-insight-card.tsx`
- Modify: `src/features/paths/path-detail.tsx`
- Create: `e2e/path-adjustments.spec.ts`

**Interfaces:**
- Produces: `buildAdjustmentDraft(path, insight)` with before/after snapshots.
- Produces: `createAdjustmentProposal`, `decideAdjustmentProposal` server actions.
- Database: `path_adjustment_proposals`, `path_adjustment_proposal_traces`, `propose_path_adjustment`, `decide_path_adjustment`.

- [ ] **Step 1: Write DB RED tests**

Test owner-only proposal/evidence access, at least two owned Path-related Trace IDs, exact before/after JSON, rejection without Path mutation, acceptance with version append and active-stage change, duplicate decision denial, stale base timestamp rollback and cross-user denial.

- [ ] **Step 2: Implement migration/RPC and verify GREEN**

Insert a focused-practice stage after the current stage; at eight stages change current-stage guidance. Decision functions lock proposal and Path. Rejection stores status/time only. Acceptance archives/inserts stages, retains current-stage position, appends version and stores status/time atomically.

- [ ] **Step 3: Write domain/action/component RED tests**

Assert proposal uses exact detected evidence, diff preview identifies inserted/changed stage, failed/stale actions preserve current route, rejection copy is non-judgmental and history shows source/reason/time/version.

- [ ] **Step 4: Implement GREEN behavior**

Server action recomputes the insight from owned current Trace data instead of trusting client evidence/category. The UI requires explicit `接受并更新路线`; rejection is a separate secondary action.

- [ ] **Step 5: E2E and full verification**

E2E proves one Trace does not trigger, two matching traces do; rejects proposal and compares unchanged route; creates a fresh proposal, accepts, sees new active route and old/new versions.

- [ ] **Step 6: Commit**

```bash
git commit -m "功能：完成路线调整与版本历史"
```

### Task 8: Integrated Path companion UI and responsive states

**Files:**
- Create: `src/features/companion/companion-workbench.tsx`
- Create: `src/features/companion/companion-workbench.test.tsx`
- Modify: `src/features/paths/path-detail.tsx`
- Modify: `src/app/(app)/paths/[pathId]/page.tsx`
- Modify: `src/app/(app)/paths/[pathId]/loading.tsx`
- Modify: `src/app/(app)/paths/[pathId]/error.tsx`
- Modify: `src/app/globals.css`
- Create: `e2e/phase2-companion-responsive.spec.ts`
- Modify: `e2e/landing-responsive-a11y.spec.ts`

**Interfaces:**
- Produces: one semantic `伴行` section containing Route Planner, Next Actions, Resources, Stall/Adjustment and Route History.
- Consumes: server-loaded Path, traces, planning context, route versions and proposals.

- [ ] **Step 1: Write integrated component RED tests**

Assert Path route heading precedes companion; no top-level companion nav; next action is visually/semantically primary within the companion; every state has a heading/status/retry; rejected proposal remains visible; no check-in, streak, percentage, XP or automatic-progress copy.

- [ ] **Step 2: Implement integrated hierarchy GREEN**

Use existing tokens and components. Desktop uses a maximum 7/5 internal grid; 390px is one column. Keep Phase 1 progression, Trace and history controls in their existing semantics.

- [ ] **Step 3: Write responsive/accessibility E2E RED**

At 1440×900 and 390×844: create a companion Path, exercise success and error states, capture full-page screenshots, assert no horizontal overflow, named controls, visible focus, non-color status, reduced motion and no forbidden game copy.

- [ ] **Step 4: Implement minimal responsive fixes and verify GREEN**

Do not add a new design system or animation dependency. Fix only failures shown by screenshots/assertions.

- [ ] **Step 5: Run Phase 2 and Phase 1 E2E**

Run all companion E2E files, then `pnpm test:e2e`. No Phase 1 or Phase 2 core scenario may be skipped.

- [ ] **Step 6: Full verification and commit**

```bash
pnpm verify
pnpm exec supabase test db
pnpm test:e2e
git commit -m "界面：完成 Path 内嵌伴行体验"
```

### Task 9: Phase 2 release verification

**Files:**
- Create: `docs/releases/2026-08-28_phase-2-verification.md`
- Modify: only files needed to fix observed release blockers; every fix receives its own Chinese `修复：...` commit before the release document.

**Interfaces:**
- Produces: exact command results, P2-E2E/SEC/REG mappings, privacy/search/AI review, screenshot audit, external-service status and remaining risks.

- [ ] **Step 1: Build requirement audit**

Map Must Have 3.1–3.5, P2-E2E-01–08, P2-SEC-01, P2-REG-01 and all seven Exit Criteria to code, database assertions, unit/component tests and runtime evidence. Missing evidence is a failure, not a documentation omission.

- [ ] **Step 2: Fresh static and secret verification**

Run separately and record exit codes/counts:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
bash scripts/check-secrets.sh
git diff --check
```

- [ ] **Step 3: Fresh database/security verification**

Run:

```bash
pnpm exec supabase db reset --local
pnpm exec supabase test db
```

Record file/assertion counts and anonymous/user A/user B coverage for every Phase 2 table, relation and RPC.

- [ ] **Step 4: Fresh full regression E2E**

Run `pnpm test:e2e`; record pass/fail/skip and duration. All original 15 Phase 1 scenarios must remain present.

- [ ] **Step 5: Visual and accessibility audit**

Inspect final 1440/390 Path Detail companion screenshots. Record layout, overflow, focus, names, contrast, reduced motion, non-color states and absence of game/task-pressure copy. The Next.js development badge is not product UI.

- [ ] **Step 6: AI/search/privacy/scope review**

Verify context caps, strict schemas, reference mapping, no unconfirmed route write, external content sanitization, no resource-body storage, RLS matrices, explicit acceptance and no Phase 3/Should Have dependencies.

- [ ] **Step 7: Fix blockers test-first**

For every observed defect: write regression test, observe RED, implement minimal fix, observe GREEN, run affected plus full gates, commit `修复：...`, then repeat Steps 2–6.

- [ ] **Step 8: Write release document**

Include all Phase 2 commit mappings, exact evidence and honest external states: local Supabase, remote Supabase, OpenAI live key, curated search, Figma rate limit, Vercel and GitHub channels.

- [ ] **Step 9: Confirm clean history and commit**

Run `git status --short`, `git diff --check` and the Phase 2 reverse log. Stage only the release document and commit:

```bash
git commit -m "验证：完成 Phase 2 发布验收"
```

## Phase 2 completion audit

- [ ] Three different Path domains produce different editable route structures.
- [ ] Next actions use active stage, actual recent Trace evidence and available time.
- [ ] Resources show stage relation, trusted reason and usage guidance, with safe failure isolation.
- [ ] One repeat-stall category is stable, evidence-based and never triggered by one record.
- [ ] Rejected proposals leave the Path unchanged; accepted proposals append traceable history.
- [ ] Templates are editable, source/version pinned and never silently synchronized.
- [ ] Phase 1 works without companion use and all original E2E pass.
- [ ] 1440/390 Path companion screenshots are inspected.
- [ ] No unapproved Should Have, Phase 3 or complete course-platform capability is present.
- [ ] Static, unit/component, database, build and full E2E gates are fresh and passing.
- [ ] Every completed work package has a Chinese commit and the working tree is clean.
