# Everpath Phase 3 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` task-by-task, `superpowers:test-driven-development` for every behavior and `superpowers:verification-before-completion` before each commit. This repository does not permit delegated agents for this run.

**Goal:** Deliver a private, traceable and correctable Digital Self that separates user facts from inference, preserves Profile and belief history, explains Life Relations and answers personal-history questions only from owned evidence.

**Architecture:** Keep `/now` as the single Home entry. Store current reviewable Profile Items beside immutable Profile Snapshots, use explicit PostgreSQL relation tables, retrieve a bounded set of owned evidence server-side, and validate every AI reference before persistence. Phase 1 / 2 remain independent.

**Tech Stack:** Next.js 16.3.3, React 19.2.8, TypeScript 5, Tailwind CSS 4, Supabase/PostgreSQL/pgTAP, Zod 4.4.3, OpenAI SDK 7.7.0, Vitest/Testing Library and Playwright 1.62.1. Add no dependency.

**Spec:** `docs/superpowers/specs/2026-08-29_phase-3-digital-self-design.md`

**Product Scope:** `everpath_docs_MVP/phases/2026-08-28_phase-3-digital-self.md`

## Global Constraints

- Implement Must Have only; do not add Profile Timeline graphics, annual summaries, relationship graph canvas, full Worldline, Marketplace, SDK or third-party sync.
- User declarations remain authoritative. AI can create only pending evidence or uncertain inferences and proposed relations.
- One activity cannot become a stable ability or trait. An evidence inference needs at least two independent owned sources.
- Current Profile Items are mutable only through review actions; Profile Snapshots and Belief Versions are append-only.
- Current corrections never rewrite old snapshots. Deleted source bodies are never cached in Phase 3 tables.
- Every source, node, review and AI reference is checked against `auth.uid()` in addition to RLS.
- AI receives fixed columns, at most twelve Profile-candidate sources or sixteen answer sources, and no cookies, tokens, external page bodies or cross-user data.
- Digital Self private evidence is not sent to real OpenAI without separate explicit authorization. `createSensitiveContextAiProvider` permits local Fake Provider only; a real API key returns `sensitive_context_disabled` before private context retrieval.
- Main answer observations require real citations. Conflicts and insufficient evidence remain explicit. Diagnostic questions receive a non-diagnostic boundary.
- PostgreSQL is the sole primary store. Do not add a graph or vector database.
- `/now` keeps Phase 1 / 2 Home behavior. Digital Self failure must remain local to its module.
- Every task starts with a meaningful failing test, records the expected RED, implements minimum GREEN, runs the stated fresh checks and creates exactly one focused Chinese commit.
- All plan and release Markdown files use `YYYY-MM-DD_XXX.md` names.
- On this host, Supabase CLI 2.116.0 can bind a newly created `/private/tmp` worktree as an empty directory. If `supabase test db` reports `NOTESTS`, use the official `public.ecr.aws/supabase/pg_prove:3.36` image plus `docker cp` as recorded in `docs/releases/2026-08-29_phase-3-baseline.md`; zero discovered tests never count as a pass.

---

### Task 1: Design and implementation gate

**Files:**
- Create: `docs/superpowers/specs/2026-08-29_phase-3-digital-self-design.md`
- Create: `docs/superpowers/plans/2026-08-29_phase-3-implementation.md`

**Produces:** Fact/inference semantics, immutable history rules, relation provenance, grounded-answer contract, privacy/deletion behavior, UI hierarchy and this file-level plan.

- [x] **Step 1: Create isolated worktree**

Create `/private/tmp/everpath-phase-3` on `codex/phase-3` from Phase 2 release `e4e9614`.

- [x] **Step 2: Resolve Phase 2 context drift**

Write an OpenAI request regression test, observe the six-versus-five failure, change the instruction to five and commit `修复：同步下一步建议的足迹上下文边界`.

- [x] **Step 2a: Close the regression-test typecheck gap**

The first full gate exposed that Vitest runtime globals did not satisfy project typecheck. Add the explicit `vi` import, verify the provider test plus typecheck and commit `修复：补全模型回归测试类型导入`.

- [x] **Step 3: Compare and select data approaches**

Reject rebuild-only and snapshot-only approaches. Select current structured items plus immutable snapshots, explicit PostgreSQL relations and text-first accessible UI.

- [x] **Step 4: Approve and commit the design**

Check all P3 acceptance IDs, deletion semantics and forbidden scope. Commit `规格：确认 Phase 3 数字自我设计`.

- [x] **Step 5: Self-review and commit this plan**

Run `git diff --check`, scan for placeholders, verify Tasks 2–9 cover every exit criterion and commit:

```bash
git commit -m "计划：制定 Phase 3 实施方案"
```

### Task 2: Phase 1 / 2 baseline and environment evidence

**Files:**
- Create: `docs/releases/2026-08-29_phase-3-baseline.md`

**Consumes:** Phase 2 release commit `e4e9614`, local Supabase, the locked dependency graph and Playwright browsers.

- [x] **Step 1: Verify clean branch and dependency lock**

Run `git status --short --branch`, `pnpm install --frozen-lockfile` and record Node/pnpm versions without exposing `.env.local` values.

- [x] **Step 2: Run application baseline**

Run:

```bash
pnpm verify
```

Expected: lint, typecheck, all Phase 1 / 2 Vitest tests and production build pass.

- [x] **Step 3: Run database baseline**

Run:

```bash
pnpm exec supabase db reset --local
pnpm exec supabase test db
```

Expected: migrations 001–011 reset successfully and all pgTAP assertions pass.

- [x] **Step 4: Run browser baseline**

Run `pnpm test:e2e` and expect all Phase 1 / 2 scenarios to pass with Digital Self absent.

- [x] **Step 5: Record honest readiness and commit**

Write commands, counts, commit hash, local-service state and external gaps. Do not claim live OpenAI, hosted Supabase or Vercel readiness without credentials and execution. Verify the doc, then commit:

```bash
git commit -m "验证：确认 Phase 3 前置基线"
```

### Task 3: Reviewable Profile Items and evidence boundaries

**Files:**
- Create: `supabase/migrations/202608290012_digital_self_profile.sql`
- Create: `supabase/tests/00012_digital_self_profile_rls.sql`
- Create: `src/features/digital-self/types.ts`
- Create: `src/features/digital-self/schemas.ts`
- Create: `src/features/digital-self/schemas.test.ts`
- Create: `src/features/digital-self/profile-projection.ts`
- Create: `src/features/digital-self/profile-projection.test.ts`
- Create: `src/features/digital-self/queries.ts`
- Create: `src/features/digital-self/actions.ts`
- Create: `src/features/digital-self/actions.test.ts`
- Create: `src/features/digital-self/api-client.ts`
- Create: `src/features/digital-self/profile-section.tsx`
- Create: `src/features/digital-self/profile-section.test.tsx`
- Create: `src/app/api/ai/profile-candidates/route.ts`
- Create: `src/app/api/ai/profile-candidates/route.test.ts`
- Modify: `src/features/ai/provider.ts`
- Modify: `src/features/ai/fake-provider.ts`
- Modify: `src/features/ai/openai-provider.ts`
- Modify: `src/features/ai/provider.test.ts`
- Modify: `src/features/home/queries.ts`
- Modify: `src/app/(app)/now/page.tsx`

**Interfaces:**
- Database: `profile_items`, `profile_item_sources`, `profile_inference_reviews`, RPCs `sync_profile_facts`, `create_profile_fact`, `review_profile_inference`.
- AI: `generateProfileCandidates(input, signal)` with at most twelve sources and zero-to-five pending candidates.
- UI: `ProfileSection` with source labels, add fact, generate candidates, confirm, correct and reject.

- [x] **Step 1: Write DB RED tests**

Test enum/check constraints, exactly one typed source, anon denial, owner CRUD, user A denial for user B, cross-user source rejection, pending-only AI insertion, append-only review history, stale review failure, rejection preserving source, correction creating a user fact and old item, source deletion marking evidence missing, and account cascade.

Run `pnpm exec supabase test db` and observe failures because migration 012 is absent.

- [x] **Step 2: Implement migration and verify DB GREEN**

Use explicit constraints, RLS and ownership triggers. RPCs lock owned rows and compare `expected_updated_at`. `sync_profile_facts` projects only user-declared Profile fields, Path state and explicit belief/correction/achievement records; it must not infer stable traits.

Reset local DB and run all pgTAP tests until green.

- [x] **Step 3: Write Schema/projection/provider RED tests**

Define all ten categories and three classifications. Test strict payloads; source index bounds; two-source minimum for evidence inference; single-source downgrade/rejection; zero-to-five candidates; no diagnosis/personality fields; projection of active/completed Paths; and no ability promotion from a Trace.

Run affected Vitest files and confirm expected missing-contract failures.

- [x] **Step 4: Implement domain and provider GREEN**

Implement deterministic projection plus Zod contracts. Fake Provider returns one evidence inference for two corroborating sources and one uncertain inference for a single source. The sensitive-context provider factory rejects real OpenAI with `sensitive_context_disabled` before private context retrieval, and `OpenAiProvider.generateProfileCandidates` must make zero external requests.

- [x] **Step 5: Write API/action/component RED tests**

Cover unauthenticated 401 without provider call, invalid 400, no evidence 422, unavailable 503, timeout 504, invalid citations 502, no partial writes, fixed source limits, owner-only review, source labels, non-color classification, preserved input and retry.

- [x] **Step 6: Implement API, actions and Profile UI**

Load fixed owned columns server-side, map validated evidence indexes to typed sources, save candidates as pending, and use atomic review RPCs. Add `ProfileSection` after `CurrentSelf`; leave existing Home modules functioning if its query fails.

- [x] **Step 7: Verify and commit**

Run:

```bash
pnpm test src/features/digital-self src/features/ai/provider.test.ts src/app/api/ai/profile-candidates/route.test.ts
pnpm exec eslint src/features/digital-self src/features/ai src/app/api/ai/profile-candidates
pnpm typecheck
pnpm exec supabase test db
```

Commit:

```bash
git commit -m "功能：完成可审阅的数字自我档案"
```

### Task 4: Immutable Profile history and current-versus-past comparison

**Files:**
- Create: `supabase/migrations/202608290013_profile_snapshots.sql`
- Create: `supabase/tests/00013_profile_snapshots_rls.sql`
- Create: `src/features/digital-self/profile-comparison.ts`
- Create: `src/features/digital-self/profile-comparison.test.ts`
- Create: `src/features/digital-self/profile-history.tsx`
- Create: `src/features/digital-self/profile-history.test.tsx`
- Modify: `src/features/digital-self/types.ts`
- Modify: `src/features/digital-self/schemas.ts`
- Modify: `src/features/digital-self/queries.ts`
- Modify: `src/features/digital-self/actions.ts`
- Modify: `src/features/digital-self/actions.test.ts`
- Modify: `src/features/digital-self/profile-section.test.tsx`
- Modify: `src/app/(app)/now/page.tsx`

**Interfaces:**
- Database: immutable `profile_snapshots`, RPC `capture_profile_snapshot`, Profile mutation RPCs append snapshots in the same transaction.
- Domain: `compareProfileSnapshots(past, current)` returns `added`, `changed`, `ended`, `retained`.
- UI: `ProfileHistory` selects a real timestamp and displays current versus selected history.

- [x] **Step 1: Write snapshot DB RED tests**

Test baseline snapshot, monotonic version numbers, owner-only read, ordinary insert/update/delete denial, current mutation plus snapshot atomicity, two readable timepoints, current corrections not rewriting old JSON, source deletion not preserving body text, and account cascade.

- [x] **Step 2: Implement migration and update mutation RPCs**

Lock the user's Profile row, build a fixed minimal JSON projection and append exactly one version per confirmed mutation. Do not synthesize pre-Phase-3 timestamps.

Reset DB and verify full pgTAP green.

- [x] **Step 3: Write comparison RED tests**

Use two explicit fixtures to test all four buckets, topic matching, timestamps, conflicting items and stable ordering. Assert serialized output contains no `score`, `percent`, `%`, `rank` or radar data.

- [x] **Step 4: Implement comparison and UI GREEN**

Build a pure comparison function and accessible version selector. Display exact version dates; use “一年前” only when the selected timestamp actually qualifies. Source-deleted entries remain readable as historical statements with unavailable-source labels.

- [x] **Step 5: Verify and commit**

Run affected Vitest, ESLint, typecheck and full DB tests. Commit:

```bash
git commit -m "功能：完成档案历史与时期比较"
```

### Task 5: Belief Version history

**Files:**
- Create: `supabase/migrations/202608290014_belief_versions.sql`
- Create: `supabase/tests/00014_belief_versions_rls.sql`
- Create: `src/features/digital-self/belief-schema.ts`
- Create: `src/features/digital-self/belief-schema.test.ts`
- Create: `src/features/digital-self/belief-history.tsx`
- Create: `src/features/digital-self/belief-history.test.tsx`
- Modify: `src/features/digital-self/types.ts`
- Modify: `src/features/digital-self/queries.ts`
- Modify: `src/features/digital-self/actions.ts`
- Modify: `src/features/digital-self/actions.test.ts`
- Modify: `src/app/(app)/now/page.tsx`

**Interfaces:**
- Database: `belief_topics`, immutable `belief_versions`, `belief_version_sources`, RPCs `create_belief_topic`, `append_belief_version`, `decide_belief_topic_suggestion`.
- UI: topic list, version timeline, source links and explicit merge-versus-separate decision.

- [x] **Step 1: Write DB RED tests**

Test owner-only topics and versions, sequential version number, old-version immutability, effective interval closure, valid owned belief-record source, cross-user rejection, introduced versus revised events, unconfirmed merge doing nothing, confirmed merge appending rather than overwriting and account cascade.

- [x] **Step 2: Implement DB GREEN**

Use row locks and an active-version uniqueness rule. Normal updates to version content are denied. Topic merge suggestions store no mutation until the user decides.

- [x] **Step 3: Write domain/action/component RED tests**

Test strict content/time bounds, existing belief-record import, same-topic append, separate-topic choice, preserved old text, concrete version citation labels, empty and error states.

- [x] **Step 4: Implement minimum Belief UI**

Add new topic, append revision, source display and merge decision. Keep belief life records unchanged as original evidence.

- [x] **Step 5: Verify and commit**

Run affected Vitest, ESLint, typecheck and all pgTAP tests. Commit:

```bash
git commit -m "功能：完成信念版本历史"
```

### Task 6: Life Relation 1.0 with provenance and review

**Files:**
- Create: `supabase/migrations/202608290015_life_relations.sql`
- Create: `supabase/tests/00015_life_relations_rls.sql`
- Create: `src/features/digital-self/relation-schema.ts`
- Create: `src/features/digital-self/relation-schema.test.ts`
- Create: `src/features/digital-self/relation-context.ts`
- Create: `src/features/digital-self/life-relations.tsx`
- Create: `src/features/digital-self/life-relations.test.tsx`
- Create: `src/app/api/ai/life-relations/route.ts`
- Create: `src/app/api/ai/life-relations/route.test.ts`
- Modify: `src/features/digital-self/types.ts`
- Modify: `src/features/digital-self/queries.ts`
- Modify: `src/features/digital-self/actions.ts`
- Modify: `src/features/digital-self/actions.test.ts`
- Modify: `src/features/digital-self/api-client.ts`
- Modify: `src/features/ai/provider.ts`
- Modify: `src/features/ai/fake-provider.ts`
- Modify: `src/features/ai/openai-provider.ts`
- Modify: `src/features/ai/provider.test.ts`
- Modify: `src/app/(app)/now/page.tsx`

**Interfaces:**
- Database: `life_relations`, `life_relation_evidence`, `life_relation_reviews`; RPC `review_life_relation`.
- AI: `generateLifeRelationCandidates` returns at most five proposed relations with actual node/evidence indexes.
- UI: text-first list with provenance, confirm, reject and correct.

- [x] **Step 1: Write relation DB RED tests**

Cover all six node types, five relation types, proposed/confirmed/rejected/corrected states, source requirement, endpoint and evidence ownership, anon/user B denial, reject preserving nodes, correction creating a replacement relation, append-only review, stale decision and account cascade.

- [x] **Step 2: Implement migration and DB GREEN**

Use ownership-validation triggers for polymorphic node IDs. Reject self-relations and duplicate active edges. AI writes only `proposed`; user-created explicit relations can begin `confirmed`.

- [x] **Step 3: Write provider/API RED tests**

Assert bounded owned context, valid endpoint/evidence indexes, no unsupported relation type, no sourceless proposal, non-causal language for unconfirmed relations, auth/error mappings and no partial persistence.

- [x] **Step 4: Implement provider, route and review actions**

Fake Provider emits deterministic record → belief and belief → Path proposals. Real OpenAI relation generation remains disabled without separate explicit authorization. Map indexes only after validation and preserve “可能影响 / 支持 / 挑战” wording without diagnosis or proven causality.

- [x] **Step 5: Write and implement accessible text UI**

Test readable endpoint labels, date, type, status, evidence links and keyboard-operable decisions. Do not add a graph canvas. Correction preserves the old relation in history.

- [x] **Step 6: Verify and commit**

Run affected Vitest, ESLint, typecheck and all pgTAP tests. Commit:

```bash
git commit -m "功能：完成人生关系 1.0"
```

### Task 7: Grounded Digital Self questions

**Files:**
- Create: `supabase/migrations/202608290016_digital_self_answers.sql`
- Create: `supabase/tests/00016_digital_self_answers_rls.sql`
- Create: `src/features/digital-self/question-schema.ts`
- Create: `src/features/digital-self/question-schema.test.ts`
- Create: `src/features/digital-self/question-context.ts`
- Create: `src/features/digital-self/question-context.test.ts`
- Create: `src/features/digital-self/grounded-evaluation.test.ts`
- Create: `src/features/digital-self/question-panel.tsx`
- Create: `src/features/digital-self/question-panel.test.tsx`
- Create: `src/app/api/ai/digital-self-question/route.ts`
- Create: `src/app/api/ai/digital-self-question/route.test.ts`
- Modify: `src/features/digital-self/types.ts`
- Modify: `src/features/digital-self/queries.ts`
- Modify: `src/features/digital-self/api-client.ts`
- Modify: `src/features/ai/provider.ts`
- Modify: `src/features/ai/fake-provider.ts`
- Modify: `src/features/ai/openai-provider.ts`
- Modify: `src/features/ai/provider.test.ts`
- Modify: `src/app/(app)/now/page.tsx`

**Interfaces:**
- Database: owner-only `digital_self_answer_sessions` and minimal source references.
- Context: at most five per source type and sixteen total, fixed fields only.
- AI: `answerDigitalSelfQuestion(input, signal)` returning cited observations, conflicts, insufficient flag, missing evidence and diagnostic boundary.

- [x] **Step 1: Write answer DB RED tests**

Test owner-only sessions, valid source ownership, cross-user denial, no raw source body column, source deletion becoming unavailable, anonymous denial and account cascade.

- [x] **Step 2: Implement migration and DB GREEN**

Store validated answer JSON plus source ID/type/label/date metadata only. Add strict shape checks and RLS.

- [x] **Step 3: Write groundedness RED evaluation**

Fixtures cover timed expression improvement, conflicting work beliefs, insufficient career evidence, diagnostic request, invalid index and observation without citation. Confirm failures before provider/schema implementation.

- [x] **Step 4: Implement Schema, retrieval and providers**

Normalize bounded question tokens, select owned evidence with relation/category/recency relevance, and enforce total limits. Fake Provider produces deterministic evaluation results. Real OpenAI questions remain disabled before private context retrieval and external request unless separate explicit authorization is added; all local results keep the same fact/inference, conflict, insufficiency and diagnostic boundaries.

- [x] **Step 5: Write route/component RED tests**

Test auth before retrieval/provider, invalid 400, empty 422, unavailable 503, timeout 504, invalid output 502, save failure, citations opening source, conflicts, insufficiency, diagnostic boundary, retry and preserved question.

- [x] **Step 6: Implement route and Question UI**

Render summary, classified observations, evidence list, conflict section and missing-evidence message. No answer claim without citations. Add correction links to the owning Profile or relation action.

- [x] **Step 7: Verify and commit**

Run all Digital Self/provider/API tests, grounded evaluation, ESLint, typecheck and pgTAP. Commit:

```bash
git commit -m "功能：完成有证据的数字自我问答"
```

### Task 8: Integrated `/now` experience and Phase 3 E2E

**Files:**
- Create: `src/features/digital-self/digital-self.tsx`
- Create: `src/features/digital-self/digital-self.test.tsx`
- Create: `e2e/digital-self-profile.spec.ts`
- Create: `e2e/digital-self-history.spec.ts`
- Create: `e2e/digital-self-beliefs-relations.spec.ts`
- Create: `e2e/digital-self-question.spec.ts`
- Create: `e2e/digital-self-privacy.spec.ts`
- Modify: `src/features/home/home.test.tsx`
- Modify: `src/features/home/queries.ts`
- Modify: `src/app/(app)/now/page.tsx`
- Modify: `src/app/globals.css`

**Produces:** One cohesive, responsive and accessible Digital Self area without changing top-level navigation or breaking prior Home content.

- [ ] **Step 1: Write integration RED tests**

Assert Home ordering, independent partial errors, all required empty/loading/error states, text+icon classifications, keyboard focus, relationship text equivalent, no score/radar/progress copy and existing Phase 1 / 2 Home sections.

- [ ] **Step 2: Implement composition and responsive polish**

Compose Profile, history, beliefs, relations and questions with the existing Living Archive tokens. Use 7/5 only where content benefits; keep 390px single-column with no horizontal overflow. Respect reduced motion.

- [ ] **Step 3: Add E2E acceptance scenarios**

Map tests exactly to P3-E2E-01 through 06, P3-AI-01 through 03 and P3-SEC-01. Use real local Supabase for ownership/history and controlled Fake Provider outputs for deterministic AI behavior.

- [ ] **Step 4: Run focused and prior regression E2E**

Run Phase 3 E2E first, then the full suite. Inspect 1440px and 390px screenshots and run keyboard/accessibility assertions. Fix implementation, never weaken expectations.

- [ ] **Step 5: Verify and commit**

Run component tests, lint, typecheck and full E2E. Commit:

```bash
git commit -m "界面：完成数字自我整合体验"
```

### Task 9: Phase 3 release acceptance and remote push

**Files:**
- Create: `docs/releases/2026-08-29_phase-3-verification.md`

**Produces:** Fresh local verification record, exit-criteria audit, external-readiness boundary and pushed `codex/phase-3` branch.

- [ ] **Step 1: Audit scope and exit criteria**

Re-read product scope, approved spec and this plan. Map every exit criterion to code plus fresh evidence. Search for forbidden score/diagnostic/graph scope, placeholders, secrets and unrelated changes.

- [ ] **Step 2: Run full application gate**

```bash
pnpm verify
```

Record exact Vitest file/test counts and build result.

- [ ] **Step 3: Run clean database gate**

```bash
pnpm exec supabase db reset --local
pnpm exec supabase test db
```

Record migrations 001–016 and exact pgTAP counts.

- [ ] **Step 4: Run complete browser and groundedness gates**

```bash
pnpm test:e2e
pnpm test src/features/digital-self/grounded-evaluation.test.ts
```

Record Phase 1 / 2 regressions, Phase 3 acceptance counts, both viewport checks and grounded-answer scenarios.

- [ ] **Step 5: Security and privacy review**

Review RLS, RPC ownership, fixed context limits, deletion behavior, error redaction and repository secret scan. State any unverified hosted-service risk explicitly.

- [ ] **Step 6: Write release record and commit**

Run `git diff --check` and commit:

```bash
git commit -m "验证：完成 Phase 3 发布验收"
```

- [ ] **Step 7: Push and verify remote**

Push `codex/phase-3` to `origin`, then compare local and remote commit hashes. Do not claim remote completion until they match.

## Exit Criteria Mapping

| Exit criterion | Owning tasks |
|---|---|
| Home 形成来源明确的“此刻的我” | 3, 8, 9 |
| 至少两个历史 Profile 时间点 | 4, 8, 9 |
| 结构化现在 vs 过去 | 4, 8, 9 |
| 信念旧版本与来源可追溯 | 5, 8, 9 |
| AI 回答引用真实记录、不泛化 | 7, 8, 9 |
| 每条主要 Life Relation 有来源 / 用户确认 | 6, 8, 9 |
| 用户事实、证据推断、不确定推断边界 | 3, 7, 8, 9 |
| lint/typecheck/test/build/regression/AI/privacy 全部有记录 | 2, 9 |

## Commit Sequence

1. `修复：同步下一步建议的足迹上下文边界`
2. `规格：确认 Phase 3 数字自我设计`
3. `计划：制定 Phase 3 实施方案`
4. `修复：补全模型回归测试类型导入`
5. `验证：确认 Phase 3 前置基线`
6. `功能：完成可审阅的数字自我档案`
7. `功能：完成档案历史与时期比较`
8. `功能：完成信念版本历史`
9. `功能：完成人生关系 1.0`
10. `功能：完成有证据的数字自我问答`
11. `界面：完成数字自我整合体验`
12. `验证：完成 Phase 3 发布验收`
