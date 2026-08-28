# Everpath Phase 4 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a durable, branchable Worldline grounded in one immutable Digital Self snapshot while keeping every fictional state isolated from Real Self.

**Architecture:** PostgreSQL stores immutable rule versions, launch mappings, events and branch head snapshots. A deterministic TypeScript engine derives bounded choices and state transitions from validated rules, confirmed mappings and the current owned branch; database RPCs atomically persist transitions and forks.

**Tech Stack:** Next.js 16.3.3, React 19.2.8, TypeScript 5, Zod 4.4.3, Supabase/PostgreSQL/RLS/pgTAP, Vitest 4.1.11 and Playwright 1.62.1.

**Spec:** `docs/superpowers/specs/2026-08-29_phase-4-worldline-design.md`

## Global Constraints

- Implement Must Have only; do not add multiplayer, combat, 3D, public sharing, endings, Marketplace, scores, XP, currency or Should Have timelines.
- Every Worldline references exactly one immutable owned `profile_snapshots` row and one immutable rule snapshot.
- A launch requires at least one confirmed strength and one confirmed limitation; no mapping writes to Real Self.
- Structured state and accepted events are the simulation facts; narrative cannot persist alone.
- Direct private-table mutations remain revoked; RPCs use `auth.uid()`, fixed `search_path`, ownership checks and locks.
- Real OpenAI receives no Phase 4 sensitive context. The deterministic engine is the only full-simulation provider.
- Each task ends with focused verification and one Chinese commit.

---

### Task 1: Phase 4 baseline and domain contracts

**Files:**
- Create: `docs/releases/2026-08-29_phase-4-baseline.md`
- Create: `src/features/worldline/rules.ts`
- Create: `src/features/worldline/rules.test.ts`
- Create: `src/features/worldline/mapping.ts`
- Create: `src/features/worldline/mapping.test.ts`
- Create: `src/features/worldline/state.ts`
- Create: `src/features/worldline/state.test.ts`

**Interfaces:**
- Produces: `worldRulesSchema`, `customWorldRulesSchema`, `validateWorldRuleConflicts(rules): string[]`, `proposeWorldMappings(snapshot, rules): WorldMapping[]`, `worldlineStateSchema`, `createInitialWorldlineState(input)`.

- [x] **Step 1: Verify the inherited baseline**

Run `pnpm verify`, reset migrations 001–016, execute all 17 pgTAP files and run `pnpm test:e2e`. Record exact counts in the baseline document.

- [x] **Step 2: Write failing rule and mapping tests**

Cover strict seven-field rules, the three conflict classes, injection strings, three immutable preset definitions, maximum six source items, strength/limitation classification, uncertainty and no mutation of the source snapshot.

- [x] **Step 3: Write failing initial-state tests**

Use the same confirmed mappings with Magic and Cyber rules. Assert different identity/options, explicit abilities and limitations, rule-dependent institution and no numeric score/progress fields.

- [x] **Step 4: Implement minimal domain contracts**

Use strict Zod schemas and pure functions. Freeze preset constants; sanitize text by rejection rather than prompt escaping. Keep all array bounds in the Schema.

- [x] **Step 5: Verify and commit**

Run `pnpm test src/features/worldline/rules.test.ts src/features/worldline/mapping.test.ts src/features/worldline/state.test.ts`, `pnpm typecheck`, `pnpm lint`, `git diff --check`; commit `功能：建立 Worldline 规则与映射契约`.

### Task 2: Versioned rules and isolated Worldline persistence

**Files:**
- Create: `supabase/migrations/202608290017_stateful_worldline.sql`
- Create: `supabase/tests/00017_stateful_worldline_rls.sql`

**Interfaces:**
- Produces RPCs: `create_custom_world_rules(jsonb)`, `create_worldline(uuid,text,uuid,uuid,jsonb,jsonb)`, `commit_worldline_turn(uuid,integer,text,text,jsonb,jsonb,jsonb)`, `fork_worldline_branch(uuid,text)`, `delete_worldline(uuid)`.
- Produces tables: `world_template_versions`, `custom_world_rule_sets`, `worldlines`, `worldline_mappings`, `worldline_branches`, `worldline_events`.

- [x] **Step 1: Write the failing pgTAP contract**

Plan assertions for template read-only behavior, rule validation, custom ownership, cross-user snapshot denial, mapping membership, strength/limitation requirement, root state/event creation, event immutability, stale turn rollback, fork copy, parent independence, branch/event caps, delete isolation and account cascade.

- [x] **Step 2: Confirm RED against migration 016**

Reset the database and run `00017_stateful_worldline_rls.sql`; require failure because the catalog and RPCs do not exist.

- [x] **Step 3: Implement migration 017**

Seed the three version-1 templates, validate JSONB shapes in SQL, enable RLS on every private table, expose read-only owned selects and execute-only RPC mutations. Store previous/result state and next options on every event.

- [x] **Step 4: Verify database behavior**

Reset migrations 001–017, then execute all pgTAP files through the standard CLI or the documented official pg_prove copy workaround. Require a nonzero file/assertion count and PASS.

- [x] **Step 5: Commit**

Run `git diff --check`; commit `数据：完成有状态 Worldline 与分支隔离`.

### Task 3: Deterministic transition engine and comparison

**Files:**
- Create: `src/features/worldline/engine.ts`
- Create: `src/features/worldline/engine.test.ts`
- Create: `src/features/worldline/comparison.ts`
- Create: `src/features/worldline/comparison.test.ts`
- Modify: `src/features/worldline/types.ts`

**Interfaces:**
- Produces: `getWorldlineOptions(context): WorldlineOption[]`, `simulateWorldlineTurn(context, optionId): TransitionProposal`, `compareWorldlineViews(a,b): WorldlineComparison`.
- Consumes: Task 1 rules, mappings and state schemas.

- [x] **Step 1: Write failing transition tests**

Cover education, society, technology/supernatural, resource and mortality effects; both a strength and limitation reference; relationship/asset/identity changes; two-to-three next choices; stable deterministic output; invalid option rejection; turn and collection caps.

- [x] **Step 2: Implement the pure engine**

Generate option ids from bounded rule categories, apply only allow-listed changes, validate the complete next state and generate narrative from the accepted structured delta.

- [x] **Step 3: Write failing comparison tests**

Cover same-world branches, same snapshot/different rules and same rules/different snapshots. Assert structured differences and absence of `score`, `%`, winner and personality ranking.

- [x] **Step 4: Implement comparison and verify**

Run focused tests, `pnpm typecheck`, `pnpm lint`, and `git diff --check`; commit `功能：完成 Worldline 状态迁移与对比引擎`.

### Task 4: Owned queries, actions and atomic turn API

**Files:**
- Create: `src/features/worldline/full-queries.ts`
- Create: `src/features/worldline/full-actions.ts`
- Create: `src/features/worldline/full-actions.test.ts`
- Create: `src/app/api/worldline/turn/route.ts`
- Create: `src/app/api/worldline/turn/route.test.ts`

**Interfaces:**
- Produces: `getWorldlineWorkspace(userId)`, `createCustomWorldRulesAction`, `createWorldlineAction`, `forkWorldlineBranchAction`; `POST /api/worldline/turn` accepting `{branchId, optionId, expectedSequence}`.
- Consumes: Task 2 RPCs and Task 3 engine.

- [x] **Step 1: Write failing action/API tests**

Assert authentication before retrieval, strict input, owned snapshot/rules, mapping review, custom conflict messages, context-only server retrieval, stale 409, invalid 400, missing 404, validation 422, storage 503 and no raw error leakage.

- [x] **Step 2: Implement owned workspace loading**

Load catalog, at most 50 snapshots, Worldlines, branches and latest eight events with explicit user filters. Parse every JSON field before returning it to components.

- [x] **Step 3: Implement actions and turn route**

Recompute initial state and turns server-side. Never trust client-provided rules, state, narrative, mapping source text or user id. Revalidate the RPC response.

- [x] **Step 4: Verify and commit**

Run focused Vitest, typecheck, lint and diff check; commit `功能：完成 Worldline 服务端原子流程`.

### Task 5: Launch review and custom-rule UI

**Files:**
- Create: `src/features/worldline/worldline-start.tsx`
- Create: `src/features/worldline/worldline-start.test.tsx`
- Create: `src/features/worldline/rule-editor.tsx`
- Create: `src/features/worldline/mapping-review.tsx`

**Interfaces:**
- Produces: accessible start wizard using Task 4 actions; emits a committed Worldline id only after snapshot, rules and mappings pass.

- [ ] **Step 1: Write failing component tests**

Cover preset preview/version/source, actual snapshot date/version, custom seven-field editor, all conflict errors, injection rejection, proposed mappings, confirm/reject/edit, required strength/limitation, loading and recoverable action errors.

- [ ] **Step 2: Implement the launch flow**

Use ordinary fieldsets and buttons rather than an opaque chat. Display “真实档案 · 只读” next to sources and “仅影响这条世界线” next to mapping edits.

- [ ] **Step 3: Verify and commit**

Run component tests, typecheck, lint and diff check; commit `界面：完成 Worldline 启动与映射审核`.

### Task 6: Continue, fork and compare UI

**Files:**
- Create: `src/features/worldline/worldline-workspace.tsx`
- Create: `src/features/worldline/worldline-workspace.test.tsx`
- Create: `src/features/worldline/worldline-state-card.tsx`
- Create: `src/features/worldline/worldline-branches.tsx`
- Create: `src/features/worldline/worldline-comparison.tsx`
- Modify: `src/app/(app)/worldline/page.tsx`

**Interfaces:**
- Consumes: Task 4 workspace/actions/API and Task 3 comparison.
- Produces: the complete `/worldline` start/continue/compare experience while preserving the Lite archive.

- [ ] **Step 1: Write failing integration tests**

Assert Real/Fiction headings, narrative and structured state agreement, valid choices, loading/error/retry, reload data, nested text branches, parent unchanged after fork, three comparison modes, empty states, no score/HUD and independent partial errors.

- [ ] **Step 2: Implement the full workspace**

Use a desktop 7/5 grid and mobile single column. Put actual source boundary before fiction on mobile; use violet only for fictional state and retain the prior Lite result as a collapsed archive.

- [ ] **Step 3: Verify and commit**

Run focused component tests, `pnpm verify` and `git diff --check`; commit `界面：完成完整 Worldline 多轮与分支体验`.

### Task 7: Phase 4 browser acceptance

**Files:**
- Create: `e2e/worldline-full-helpers.ts`
- Create: `e2e/worldline-rules-mapping.spec.ts`
- Create: `e2e/worldline-state-branch.spec.ts`
- Create: `e2e/worldline-custom-privacy.spec.ts`
- Modify: `docs/superpowers/plans/2026-08-29_phase-4-implementation.md`

**Interfaces:**
- Produces: browser evidence for P4-E2E-01–07, P4-SEC-01/02 and responsive acceptance.

- [ ] **Step 1: Write and run Phase 4 E2E**

Cover two templates, strength plus limitation, two-turn reload, stale/invalid recovery, fork independence, two snapshot comparison, custom conflict/injection and no fiction on `/now` or `/life`.

- [ ] **Step 2: Add responsive and keyboard checks**

Capture 1440 × 900 and 390 × 844 screenshots, assert no horizontal overflow, visible keyboard focus, accessible control names, textual branch view and explicit Real/Fiction labels.

- [ ] **Step 3: Run full browser regression**

Run `pnpm test:e2e`; preserve all Phase 1–3 scenarios and fix implementation rather than weakening assertions.

- [ ] **Step 4: Commit**

Inspect both screenshots, run diff check and commit `测试：完成 Phase 4 世界线浏览器验收`.

### Task 8: Phase 4 release acceptance and remote push

**Files:**
- Create: `docs/releases/2026-08-29_phase-4-verification.md`
- Modify: `docs/superpowers/plans/2026-08-29_phase-4-implementation.md`

**Interfaces:**
- Produces: fresh gate record, exit-criteria mapping, privacy review and a verified remote `codex/phase-4` branch.

- [ ] **Step 1: Audit scope, security and isolation**

Map every Phase 4 criterion to code/evidence. Scan forbidden scope, secrets, placeholders, direct private writes and any Worldline reference from Home/Life/Profile aggregation.

- [ ] **Step 2: Run all fresh gates**

Run `pnpm verify`, database reset 001–017 with all pgTAP files, `pnpm test:e2e`, the deterministic engine suite, `bash scripts/check-secrets.sh` and `git diff --check`.

- [ ] **Step 3: Write release record and commit**

Record exact versions/counts, both visual checks, Real/World isolation, deterministic-provider boundary and unverified hosted risks; commit `验证：完成 Phase 4 发布验收`.

- [ ] **Step 4: Push and verify remote**

Push `codex/phase-4`, compare `git rev-parse HEAD` with `git ls-remote origin refs/heads/codex/phase-4`, and do not mark remote complete until identical.

## Commit Sequence

1. `规格：确认 Phase 4 世界线设计`
2. `计划：制定 Phase 4 实施方案`
3. `功能：建立 Worldline 规则与映射契约`
4. `数据：完成有状态 Worldline 与分支隔离`
5. `功能：完成 Worldline 状态迁移与对比引擎`
6. `功能：完成 Worldline 服务端原子流程`
7. `界面：完成 Worldline 启动与映射审核`
8. `界面：完成完整 Worldline 多轮与分支体验`
9. `测试：完成 Phase 4 世界线浏览器验收`
10. `验证：完成 Phase 4 发布验收`
