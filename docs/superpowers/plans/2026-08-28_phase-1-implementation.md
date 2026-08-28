# Everpath Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Use TDD for every business behavior. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 完整交付 Phase 1「立径」Must Have：Landing、登录与基础档案、Home、Paths、Path Detail、全局记录、Life Timeline、AI Path Draft 和 Worldline Lite。

**Architecture:** 在 Phase 0 Next.js/Supabase 基线上按 feature 组织业务；Server Components 读取，Server Actions 写入，AI Route Handlers 调用 Provider；PostgreSQL RLS 和原子函数保证所有权与历史一致性。

**Tech Stack:** Phase 0 stack plus Supabase PostgreSQL migrations/pgTAP, Next.js Server Actions, Zod, Vitest/Testing Library and Playwright。

**Spec:** `docs/superpowers/specs/2026-08-28_phase-0-and-phase-1-design.md`

**Product Scope:** `everpath_docs_MVP/phases/2026-08-28_phase-1-path-mvp.md`

## Global Constraints

- Phase 0 Completion Audit must pass before Task 1。
- Only Phase 1 Must Have is implemented. Path templates, search/filter, rich text and Dark Mode remain unapproved Should Have。
- No percentage progress, XP, total level, streak reward or automatic progression judgment。
- User data is private by default. Every table has RLS and cross-user tests before UI depends on it。
- History events append; current state updates never erase progression, belief, correction or timeline evidence。
- AI output is a Draft until user confirmation and never calls progression mutations。
- Every Task starts with a failing behavior test, ends with fresh verification and one Chinese commit。

---

### Task 1: 登录、注册与基础用户档案

**Files:**
- Create: `supabase/migrations/202608280001_profiles.sql`
- Create: `supabase/tests/00001_profiles_rls.sql`
- Create: `src/features/auth/schema.ts`
- Create: `src/features/auth/actions.ts`
- Create: `src/features/auth/queries.ts`
- Create: `src/features/auth/auth-form.tsx`
- Create: `src/features/auth/onboarding-form.tsx`
- Create: `src/features/auth/auth.test.tsx`
- Create: `src/app/login/page.tsx`
- Create: `src/app/signup/page.tsx`
- Create: `src/app/onboarding/page.tsx`
- Create: `src/app/(app)/layout.tsx`
- Create: `src/app/(app)/now/page.tsx`
- Modify: `src/lib/supabase/middleware.ts`
- Create: `e2e/auth-onboarding.spec.ts`

**Interfaces:**
- Produces: `signUp(formData)`, `signIn(formData)`, `signOut()`, `completeOnboarding(formData)` Server Actions。
- Produces: `getCurrentProfile()` and `requireCompletedProfile()` server queries。
- Database: `profiles(id uuid references auth.users, nickname, life_stage, current_self, onboarding_completed, created_at, updated_at)`。

- [ ] **Step 1: 写 Profiles RLS 失败测试**

pgTAP cases: anonymous cannot select; user A can insert/select/update own profile; user A cannot select/update user B profile; user cannot change `id` ownership。

Run: `pnpm exec supabase test db`

Expected: FAIL because `profiles` does not exist。

- [ ] **Step 2: 写最小 migration 并确认数据库 GREEN**

Create `profiles`, updated timestamp trigger if Phase 0 has a shared helper, enable RLS, and add owner-only policies. Do not auto-create a profile trigger; explicit Onboarding owns profile creation.

Run: `pnpm exec supabase db reset && pnpm exec supabase test db`

Expected: all DB tests PASS。

- [ ] **Step 3: 写 Auth Schema/Action RED 测试**

Tests assert invalid email/password returns field errors, optional profile fields accept empty values, nickname is required, and a failed action preserves non-secret form values.

Run: `pnpm vitest run src/features/auth/auth.test.tsx`

Expected: FAIL because auth modules do not exist。

- [ ] **Step 4: 实现 Zod schemas and actions**

`credentialsSchema` validates email and non-empty password without logging them. `onboardingSchema` requires trimmed nickname and makes life stage/current self optional. Actions use Supabase server client, map provider errors to a generic Chinese message, and never return password values。

- [ ] **Step 5: 实现页面和受保护布局**

Login/Signup share `AuthForm`; Onboarding redirects completed users to `/now`; `(app)` layout redirects unauthenticated users to `/login` and incomplete users to `/onboarding`. `/now` initially renders an authenticated profile greeting only。

- [ ] **Step 6: 确认组件 GREEN**

Run: `pnpm vitest run src/features/auth/auth.test.tsx`

Expected: PASS。

- [ ] **Step 7: 写并运行 Auth E2E**

Use local Supabase test user creation through UI: signup → onboarding → `/now` → sign out → sign in. Assert optional onboarding fields can be skipped and nickname displays。

Run: `pnpm test:e2e --grep "注册与基础档案"`

Expected: PASS。

- [ ] **Step 8: 完整验证并提交**

Run: `pnpm lint && pnpm typecheck && pnpm test && pnpm exec supabase test db && pnpm test:e2e --grep "注册与基础档案"`

```bash
git add supabase src/features/auth src/app/login src/app/signup src/app/onboarding 'src/app/(app)' src/lib/supabase/middleware.ts e2e/auth-onboarding.spec.ts
git commit -m "功能：完成登录与基础用户档案"
```

### Task 2: Path 与 PathStage 核心模型

**Files:**
- Create: `supabase/migrations/202608280002_paths.sql`
- Create: `supabase/tests/00002_paths_rls.sql`
- Create: `src/features/paths/schema.ts`
- Create: `src/features/paths/types.ts`
- Create: `src/features/paths/domain.ts`
- Create: `src/features/paths/domain.test.ts`
- Create: `src/features/paths/actions.ts`
- Create: `src/features/paths/queries.ts`
- Create: `src/features/paths/path-form.tsx`
- Create: `src/features/paths/path-card.tsx`
- Create: `src/features/paths/path-list.tsx`
- Create: `src/app/(app)/paths/page.tsx`
- Create: `src/app/(app)/paths/new/page.tsx`
- Create: `e2e/create-path.spec.ts`

**Interfaces:**
- Produces: `PathType = skill | cultivation | career | body | creation | exploration`。
- Produces: `PathStatus = active | paused | completed`。
- Produces: `createPath`, `updatePathStatus`, `listPathsForCurrentUser`, `getPathForCurrentUser`。
- Database: `paths` and ordered `path_stages` with owner-only RLS。

- [ ] **Step 1: 写 Path/Stage DB RED 测试**

Test owner CRUD, cross-user denial, six allowed path types, three allowed statuses, stage ownership through parent Path, unique `(path_id, position)`, and rejection of empty stages。

Run: `pnpm exec supabase test db`

Expected: FAIL because tables do not exist。

- [ ] **Step 2: 实现 migration and DB GREEN**

Create enum/check constraints, `paths.user_id`, ordered stages, indexes for owner/status and stage order, RLS policies using `auth.uid()` and parent existence checks. Current stage initially references first confirmed stage through a transaction in `createPath`。

Run: `pnpm exec supabase db reset && pnpm exec supabase test db`

Expected: PASS。

- [ ] **Step 3: 写领域与 Schema RED 测试**

Tests cover 2–8 stages, trimmed unique stage titles, continuous positions, all six types, status labels, and absence of percentage fields in public types。

Run: `pnpm vitest run src/features/paths/domain.test.ts`

Expected: FAIL because modules do not exist。

- [ ] **Step 4: 实现 types/schema/domain**

Export Chinese labels separately from stable database values. `normalizeStages()` trims input and assigns positions without inventing default stages. `pathCreateSchema` requires title, type, goal and 2–8 editable stages。

- [ ] **Step 5: 实现 create/status actions and queries**

Use authenticated server client and a single transaction/RPC for Path plus stages so partial Paths are not created. Status changes accept only current user's Path IDs。

- [ ] **Step 6: 实现手动创建与列表 UI**

`/paths/new` provides goal, type and editable stage rows with add/remove/reorder. `/paths` groups Active/Paused/Completed and includes empty state copy from UI spec. Do not add search/filter。

- [ ] **Step 7: 确认 unit/component GREEN**

Run: `pnpm vitest run src/features/paths`

Expected: PASS。

- [ ] **Step 8: 写并运行 create Path E2E**

Create a Path manually, edit stage title/order, submit, see it in Active group, pause it, see it in Paused. Assert no percentage text is present。

Run: `pnpm test:e2e --grep "建立第一条路径"`

Expected: PASS。

- [ ] **Step 9: 完整验证并提交**

Run: `pnpm verify && pnpm exec supabase test db && pnpm test:e2e --grep "建立第一条路径"`

```bash
git add supabase src/features/paths 'src/app/(app)/paths' e2e/create-path.spec.ts
git commit -m "功能：完成 Path 与阶段核心模型"
```

### Task 3: Path Detail、Trace 与进境

**Files:**
- Create: `supabase/migrations/202608280003_progression.sql`
- Create: `supabase/tests/00003_progression_rls.sql`
- Modify: `src/features/paths/types.ts`
- Modify: `src/features/paths/actions.ts`
- Modify: `src/features/paths/queries.ts`
- Create: `src/features/paths/stage-route.tsx`
- Create: `src/features/paths/trace-form.tsx`
- Create: `src/features/paths/progression-dialog.tsx`
- Create: `src/features/paths/path-detail.tsx`
- Create: `src/features/paths/progression.test.tsx`
- Create: `src/app/(app)/paths/[pathId]/page.tsx`
- Create: `e2e/path-progression.spec.ts`

**Interfaces:**
- Produces: `createTrace({content,happenedAt,pathIds})` initially scoped to current Path。
- Produces: `progressPath({pathId,targetStageId,reason,happenedAt,traceIds})` atomic RPC。
- Database: initial `records` Trace subset, `record_path_relations`, `progression_events`, `progression_event_traces`。

- [ ] **Step 1: 写进境 DB RED 测试**

Test owner-only Trace, relation endpoints owned by same user, valid next stage progression, required reason, evidence ownership, append event plus current stage atomicity, and rollback on invalid target/evidence。

Run: `pnpm exec supabase test db`

Expected: FAIL because progression objects do not exist。

- [ ] **Step 2: 实现 migration and atomic RPC**

Create record type with Trace initially allowed, relations, progression tables and `progress_path` security-invoker function. The function locks the Path row, validates exact next stage and evidence ownership, inserts event, links evidence and updates current stage in one transaction。

- [ ] **Step 3: 确认 DB GREEN**

Run: `pnpm exec supabase db reset && pnpm exec supabase test db`

Expected: PASS with explicit rollback assertion。

- [ ] **Step 4: 写 UI/Action RED 测试**

Tests cover empty Trace state, path stage semantics, required progression reason, selected Trace IDs, and no “升级”/percentage copy。

Run: `pnpm vitest run src/features/paths/progression.test.tsx`

Expected: FAIL because components/actions do not exist。

- [ ] **Step 5: 实现 Path Detail query and UI**

Render title/type/goal/current stage, desktop 8/4 layout, mobile vertical timeline, current stage details, recent traces and progression history. Stage states use icon/shape/text in addition to color。

- [ ] **Step 6: 实现 Trace and progression actions**

Both actions revalidate the Path page and relevant aggregates. Validation errors preserve reason/content. AI is not imported by progression code。

- [ ] **Step 7: 确认 component GREEN and E2E**

Run unit test, then E2E create Path → Trace → progression with reason/evidence → reload and verify history/current stage。

Run: `pnpm vitest run src/features/paths/progression.test.tsx && pnpm test:e2e --grep "足迹与进境"`

Expected: PASS。

- [ ] **Step 8: 完整验证并提交**

Run: `pnpm verify && pnpm exec supabase test db && pnpm test:e2e --grep "足迹与进境"`

```bash
git add supabase src/features/paths 'src/app/(app)/paths/[pathId]' e2e/path-progression.spec.ts
git commit -m "功能：完成 Path 详情足迹与进境"
```

### Task 4: 全局人生记录

**Files:**
- Create: `supabase/migrations/202608280004_record_types.sql`
- Create: `supabase/tests/00004_records_rls.sql`
- Create: `src/features/records/schema.ts`
- Create: `src/features/records/types.ts`
- Create: `src/features/records/actions.ts`
- Create: `src/features/records/queries.ts`
- Create: `src/features/records/record-composer.tsx`
- Create: `src/features/records/record-card.tsx`
- Create: `src/features/records/records.test.tsx`
- Create: `src/components/layout/app-nav.tsx`
- Modify: `src/app/(app)/layout.tsx`
- Create: `e2e/global-records.spec.ts`

**Interfaces:**
- Produces: five `RecordType` values and `createRecord({type,content,happenedAt,pathIds})`。
- Produces: global composer that defaults Path ID when opened from Path context but permits 0–N owned Paths。

- [ ] **Step 1: 写五类记录 DB RED 测试**

Test five allowed values, reject arbitrary type, owner CRUD needed for create/read, cross-user denial, 0–N owned Path relations and rejection of another user's Path relation。

Run: `pnpm exec supabase test db`; Expected: FAIL because only Trace is allowed。

- [ ] **Step 2: 扩展 migration and confirm DB GREEN**

Extend record constraint/type to Trace/Milestone/Belief/Correction/Achievement without splitting tables. Keep existing Trace rows and policies valid。

- [ ] **Step 3: 写 composer/action RED 测试**

Test friendly labels, required content/date, zero Path allowed, multiple Path IDs deduplicated, current Path default and server-side ownership error。

Run: `pnpm vitest run src/features/records/records.test.tsx`; Expected: FAIL。

- [ ] **Step 4: 实现 records feature**

Map friendly labels to stable types only on server-validated data. Insert record and relations atomically. Record card shows type icon/text/date and Path tags without relying only on color。

- [ ] **Step 5: 实现 global nav composer**

Desktop uses Dialog; mobile uses Drawer; heading asks “发生了什么？”. Nav remains exactly 此刻/路径/人生/世界线/+记录/Avatar。

- [ ] **Step 6: 确认 GREEN and E2E**

E2E creates all five types, one unlinked and one linked to two Paths, then verifies visible relations after reload。

Run: `pnpm vitest run src/features/records/records.test.tsx && pnpm test:e2e --grep "全局记录"`

- [ ] **Step 7: 完整验证并提交**

Run: `pnpm verify && pnpm exec supabase test db && pnpm test:e2e --grep "全局记录"`

```bash
git add supabase src/features/records src/components/layout/app-nav.tsx 'src/app/(app)/layout.tsx' e2e/global-records.spec.ts
git commit -m "功能：完成全局人生记录"
```

### Task 5: Home「此刻的我」

**Files:**
- Create: `src/features/home/queries.ts`
- Create: `src/features/home/types.ts`
- Create: `src/features/home/current-self.tsx`
- Create: `src/features/home/active-paths.tsx`
- Create: `src/features/home/recent-changes.tsx`
- Create: `src/features/home/worldline-preview.tsx`
- Create: `src/features/home/home.test.tsx`
- Modify: `src/app/(app)/now/page.tsx`
- Create: `e2e/home.spec.ts`

**Interfaces:**
- Produces: `getHomeSnapshot(userId)` returning profile, up to four active Paths, latest progression and ordered recent changes。

- [ ] **Step 1: 写 Home aggregate RED 测试**

Using typed fixture data, test empty, one Path and multiple Path projection; latest event ordering; no percentage field; records/progressions combined by happened time。

Run: `pnpm vitest run src/features/home/home.test.tsx`; Expected: FAIL because feature does not exist。

- [ ] **Step 2: 实现 snapshot query and view models**

Use current authenticated user only. Query bounded lists rather than all history. Convert database rows to explicit Home types and distinguish query failure from empty result。

- [ ] **Step 3: 实现 Home sections**

First viewport answers current life stage and self statement; active Paths show stage route without percentage; recent section title is “最近发生在我身上的变化”; Worldline preview stays below real content。

- [ ] **Step 4: 确认 GREEN and E2E**

E2E verifies fresh user empty state, then after Path/Trace/progression/Belief the real values appear and no Demo values remain。

Run: `pnpm vitest run src/features/home/home.test.tsx && pnpm test:e2e --grep "此刻的我"`

- [ ] **Step 5: 完整验证并提交**

Run: `pnpm verify && pnpm test:e2e --grep "此刻的我"`

```bash
git add src/features/home 'src/app/(app)/now/page.tsx' e2e/home.spec.ts
git commit -m "功能：完成此刻的我首页"
```

### Task 6: Life Timeline

**Files:**
- Create: `supabase/migrations/202608280005_life_timeline.sql`
- Create: `supabase/tests/00005_life_timeline.sql`
- Create: `src/features/life/types.ts`
- Create: `src/features/life/queries.ts`
- Create: `src/features/life/timeline.tsx`
- Create: `src/features/life/timeline-item.tsx`
- Create: `src/features/life/life.test.tsx`
- Create: `src/app/(app)/life/page.tsx`
- Create: `e2e/life-timeline.spec.ts`

**Interfaces:**
- Produces: `LifeEvent` discriminated union for Record and Progression event。
- Produces: `listLifeEvents({type?,cursor?})` ordered by `happenedAt desc, createdAt desc, id desc`。

- [ ] **Step 1: 写 Timeline SQL RED 测试**

Test owner isolation, mixed record/progression ordering, identical timestamps deterministic order, and allowed filters all/milestone/progression/belief/correction/achievement。

Run: `pnpm exec supabase test db`; Expected: FAIL because projection/query does not exist。

- [ ] **Step 2: 实现 secure timeline function/view**

Use security-invoker semantics and current `auth.uid()`; return normalized event kind, content, happened time and Path tags. Phase 1 Life excludes Trace and includes Milestone、Belief、Correction、Achievement 与 Progression；filter list remains exactly as specified。

- [ ] **Step 3: 写 UI RED 测试**

Test year grouping, date labels, Path tags, all six filters, empty state and error state. Run unit test; Expected: FAIL。

- [ ] **Step 4: 实现 query and UI**

Server page parses a validated filter query parameter. Timeline groups by user-visible year and keeps exact timestamp ordering. Icon/text and semantic accent identify each kind。

- [ ] **Step 5: 确认 GREEN and E2E**

Seed events around UTC/local date boundary, visit filters and assert stable order and no cross-user content。

Run: `pnpm vitest run src/features/life/life.test.tsx && pnpm exec supabase test db && pnpm test:e2e --grep "人生时间轴"`

- [ ] **Step 6: 完整验证并提交**

Run: `pnpm verify && pnpm exec supabase test db && pnpm test:e2e --grep "人生时间轴"`

```bash
git add supabase src/features/life 'src/app/(app)/life' e2e/life-timeline.spec.ts
git commit -m "功能：完成人生时间轴"
```

### Task 7: AI Path Draft

**Files:**
- Create: `src/features/paths/ai-draft-schema.ts`
- Create: `src/features/paths/ai-draft-client.ts`
- Create: `src/features/paths/ai-path-flow.tsx`
- Create: `src/features/paths/ai-path-flow.test.tsx`
- Modify: `src/features/paths/path-form.tsx`
- Modify: `src/app/(app)/paths/new/page.tsx`
- Create: `src/app/api/ai/path-draft/route.ts`
- Create: `src/app/api/ai/path-draft/route.test.ts`
- Modify: `e2e/create-path.spec.ts`

**Interfaces:**
- Produces: authenticated `POST /api/ai/path-draft` accepting goal plus at most current level/target/time answers and returning validated Draft。
- Consumes: `AiProvider.generatePathDraft` from Phase 0 and `pathCreateSchema` from Task 2。

- [ ] **Step 1: 写 Route RED 测试**

Test unauthenticated 401, invalid input 400 with field errors, success 200 validated Draft, timeout 504 recoverable error, invalid provider output 502 and no database writes。

Run: `pnpm vitest run src/app/api/ai/path-draft/route.test.ts`; Expected: FAIL。

- [ ] **Step 2: 实现 Route Handler**

Authenticate first, parse input, create abort timeout, call provider and map typed errors. Response never exposes Prompt, key or raw provider error。

- [ ] **Step 3: 写 flow RED 测试**

Test goal → optional max three questions → loading → editable Draft; edit/delete/add/reorder stages; failure preserves goal and switches to manual mode。

- [ ] **Step 4: 实现 AI flow**

Keep Draft client-side until final `createPath` action. Questions are fixed inputs derived from spec, not a free-running chat. Manual creation remains first-class。

- [ ] **Step 5: 确认 GREEN and E2E**

E2E uses Fake Provider to generate a Draft, edits it and creates Path; then forces provider failure and successfully creates manually. Assert no damaged Path from failed request。

Run: `pnpm vitest run src/app/api/ai/path-draft/route.test.ts src/features/paths/ai-path-flow.test.tsx && pnpm test:e2e --grep "AI 路径草案"`

- [ ] **Step 6: 完整验证并提交**

Run: `pnpm verify && pnpm test:e2e --grep "AI 路径草案"`

```bash
git add src/features/paths src/app/api/ai/path-draft 'src/app/(app)/paths/new/page.tsx' e2e/create-path.spec.ts
git commit -m "功能：完成 AI 路径草案"
```

### Task 8: Worldline Lite

**Files:**
- Create: `supabase/migrations/202608280006_worldline_lite.sql`
- Create: `supabase/tests/00006_worldline_lite_rls.sql`
- Create: `src/features/worldline/schema.ts`
- Create: `src/features/worldline/types.ts`
- Create: `src/features/worldline/queries.ts`
- Create: `src/features/worldline/world-selector.tsx`
- Create: `src/features/worldline/worldline-result.tsx`
- Create: `src/features/worldline/worldline.test.tsx`
- Create: `src/app/api/ai/worldline-lite/route.ts`
- Create: `src/app/api/ai/worldline-lite/route.test.ts`
- Create: `src/app/(app)/worldline/page.tsx`
- Create: `e2e/worldline-lite.spec.ts`

**Interfaces:**
- Produces: preset `magic | cyberpunk | medieval` selector。
- Produces: authenticated `POST /api/ai/worldline-lite` and owner-only saved session with real references separated from fiction。

- [ ] **Step 1: 写 DB RLS RED 测试**

Test owner insert/select, cross-user denial, required world preset, references JSON shape constraint and separation of real reference/result fields。

Run: `pnpm exec supabase test db`; Expected: FAIL。

- [ ] **Step 2: 实现 table/policies and confirm DB GREEN**

Store selected preset, reference IDs/summaries, role, explanation, simulation, created time. No ongoing state, branch, world rules editor or writeback relation to Profile。

- [ ] **Step 3: 写 Route/UI RED 测试**

Route tests: auth, invalid preset, insufficient Profile, provider success/failure, minimal context selection and no partial session. UI tests: empty/entry, insufficient, loading, success, error and references rendered separately。

- [ ] **Step 4: 实现 minimal context query and route**

Select profile statement/life stage, bounded active Paths and bounded recent records. Pass only needed fields to provider. Validate result before inserting session; insert failure returns recoverable error。

- [ ] **Step 5: 实现 selector/result UI**

Use Worldline violet accents within existing tokens. Result sections are “这个世界中的你”“为什么会这样”“参考了现实中的”“短推演”. Do not render chat input。

- [ ] **Step 6: 确认 GREEN and E2E**

E2E covers insufficient fresh profile, success after Path/records, provider failure and session persistence after reload。

Run: `pnpm vitest run src/features/worldline src/app/api/ai/worldline-lite && pnpm exec supabase test db && pnpm test:e2e --grep "Worldline Lite"`

- [ ] **Step 7: 完整验证并提交**

Run: `pnpm verify && pnpm exec supabase test db && pnpm test:e2e --grep "Worldline Lite"`

```bash
git add supabase src/features/worldline src/app/api/ai/worldline-lite 'src/app/(app)/worldline' e2e/worldline-lite.spec.ts
git commit -m "功能：完成 Worldline Lite"
```

### Task 9: Landing、响应式、关键状态与无障碍

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/components/marketing/landing-header.tsx`
- Create: `src/components/marketing/life-path-visual.tsx`
- Create: `src/components/marketing/landing-sections.tsx`
- Create: `src/components/marketing/landing.test.tsx`
- Modify: `src/components/layout/app-nav.tsx`
- Modify: all Phase 1 pages/components only where responsive/state/a11y audit finds a concrete defect
- Create: `e2e/landing-responsive-a11y.spec.ts`

**Interfaces:**
- Produces: final public Landing and shared responsive behavior at 1440 and 390 widths。

- [ ] **Step 1: 写 Landing RED 测试**

Test brand, exact slogan, four capabilities, CTA, non-Todo copy, Path stages without percentage, Worldline after real-life sections and at most five primary header actions。

Run: `pnpm vitest run src/components/marketing/landing.test.tsx`; Expected: FAIL because Phase 0 page remains。

- [ ] **Step 2: 实现 Landing**

Build Header, Hero with real product-style life path visual, archive flow, Path, Life records, Worldline Lite, final CTA/footer. Use existing tokens/components; no gradient/AI neon/glass/RPG UI。

- [ ] **Step 3: 写 responsive/a11y E2E RED**

At 1440×900 and 390×844 traverse Landing, `/now`, `/paths`, one Path Detail, `/life`, `/worldline`; assert no horizontal overflow, keyboard focus visible, accessible names, reduced-motion media behavior and no percentage/XP copy。

Run: `pnpm test:e2e --grep "响应式与无障碍"`; Expected: FAIL on at least the not-yet-adjusted mobile/layout assertions。

- [ ] **Step 4: 修复具体 UI 缺陷**

Use desktop two-column and mobile vertical layouts from UI spec. Add Empty/Loading/Error for Home, Path Detail, Life, Worldline. Do not refactor unrelated behavior or add Should Have features。

- [ ] **Step 5: 视觉截图 Review**

Capture key pages at 1440 and 390 with Playwright. Compare against UI guidelines for tokens, hierarchy, spacing, Path priority, Worldline restraint and absence of forbidden motifs. Record only actionable defects, fix them, then recapture。

- [ ] **Step 6: 确认 GREEN and full UI verification**

Run: `pnpm vitest run src/components/marketing/landing.test.tsx && pnpm test:e2e --grep "响应式与无障碍"`

Expected: PASS。

- [ ] **Step 7: 完整验证并提交**

Run: `pnpm verify && pnpm test:e2e`

```bash
git add src/app/page.tsx src/components e2e/landing-responsive-a11y.spec.ts
git commit -m "界面：完成 Landing 响应式与关键状态"
```

### Task 10: Phase 1 发布验收

**Files:**
- Create: `docs/releases/2026-08-28_phase-1-verification.md`
- Modify: only files required to fix verified release blockers; each cross-cutting fix gets its own Chinese fix commit before the final verification commit

**Interfaces:**
- Produces: requirement-by-requirement evidence, exact commands, exit codes, test counts, external service state and remaining risks。

- [ ] **Step 1: 建立 Exit Criteria audit table**

Map every checkbox from `everpath_docs_MVP/phases/2026-08-28_phase-1-path-mvp.md` plus all eight Must Have sections to: code artifact, automated test and runtime evidence. Mark missing evidence as not complete。

- [ ] **Step 2: Fresh static verification**

Run:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
bash scripts/check-secrets.sh
git diff --check
```

Record exact exit codes and test counts。

- [ ] **Step 3: Fresh database/security verification**

Run: `pnpm exec supabase db reset && pnpm exec supabase test db`

Record pgTAP count and confirm anonymous/user A/user B matrices cover every table and relation。

- [ ] **Step 4: Fresh full E2E verification**

Run: `pnpm test:e2e`

Record pass/fail/skip counts. No skipped Phase 1 core scenario is accepted。

- [ ] **Step 5: Five-minute Path usability run**

From a clean user, time signup/onboarding → first Path creation. Record actual duration and actions; it must be ≤5 minutes without direct database manipulation。

- [ ] **Step 6: Desktop/mobile visual and accessibility audit**

Inspect captured 1440/390 artifacts for all key pages; run keyboard-only core flow and the configured accessibility scan. Record evidence and defects。

- [ ] **Step 7: Fix any failed gate with test-first commits**

For each defect, add a failing regression test, verify RED, implement minimal fix, verify GREEN, run affected suite and create a focused Chinese `修复：...` commit. Repeat Steps 2–6 after the last fix。

- [ ] **Step 8: Write final verification document**

Include commit mapping P1-1…P1-10, command outputs, Exit Criteria table, UI checklist, Figma/Vercel/Supabase/OpenAI state and honest remaining risks. Do not call an external service ready without direct evidence。

- [ ] **Step 9: Confirm clean history and submit verification**

Run: `git status --short && git log --oneline --reverse <phase0-base>..HEAD`

Expected: working tree contains only verification doc before commit and every planned part has a Chinese commit。

```bash
git add docs/releases/2026-08-28_phase-1-verification.md
git commit -m "验证：完成 Phase 1 发布验收"
```

## Phase 1 Completion Audit

- [ ] Every Phase 1 Must Have maps to a runtime flow and passing automated evidence.
- [ ] Every Exit Criteria and UI acceptance checkbox has direct evidence.
- [ ] `pnpm lint`, `pnpm typecheck`, full unit/integration tests, production build, Supabase DB tests and full Playwright E2E are fresh and passing.
- [ ] Desktop 1440 and mobile 390 core flows are visually inspected.
- [ ] No Phase 2+ or unapproved Should Have feature is present.
- [ ] All commits are Chinese and the working tree is clean.
- [ ] Only after this audit may the active goal be marked complete.
