# Phase 5 Platform Implementation Plan

> **Execution:** follow `superpowers:executing-plans`, `superpowers:test-driven-development` and `superpowers:verification-before-completion`. Complete tasks in order and create the listed Chinese commit after each task.

**Goal:** Deliver the approved local platform pilot without weakening the private Phase 1–4 core or claiming unavailable OAuth/payment readiness.

**Architecture:** PostgreSQL owns immutable catalog versions, private derivations, grants, candidates, suggestions and minimized audits. Server actions validate every client field and call atomic ownership-checking RPCs. React presents one secondary `/platform` control center. No new package or external service is added.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Supabase/PostgreSQL/RLS/RPC, Zod, Vitest/Testing Library, Playwright and pgTAP.

---

### Task 1: Preserve the Phase 4 release baseline

**Files:**
- Create: `docs/releases/2026-08-29_phase-5-baseline.md`

- [x] **Step 1: Record inherited release evidence**

Record the exact Phase 4 commit, its 59/205 application result, 18/409 database result, 30/30 browser result, deterministic engine result, secret scan and remote hash equality.

- [x] **Step 2: Verify the new worktree**

Run `pnpm typecheck`, `git diff --check` and confirm `.env.local` plus dependencies are ignored/unmodified. Commit `验证：确认 Phase 5 前置基线`.

### Task 2: Define platform contracts and least-privilege projections

**Files:**
- Create: `src/features/platform/schemas.ts`
- Create: `src/features/platform/schemas.test.ts`
- Create: `src/features/platform/personalization.ts`
- Create: `src/features/platform/personalization.test.ts`
- Create: `src/features/platform/permissions.ts`
- Create: `src/features/platform/permissions.test.ts`

**Interfaces:**
- Produces strict Library publication, adoption, external activity, proposal decision and grant schemas.
- Produces `createAdaptationDraft(version, focus)`, `normalizeExternalActivity(input)` and `buildCompanionContext(grant, paths, records)`.

- [x] **Step 1: Write failing contract tests**

Cover source/version attribution, three-to-eight ordered stages, applicable/unsuitable conditions, HTTPS-only sources, injection/markup rejection, bounded text, duplicate normalization, Path/data-type intersections and no ungranted Profile fields.

- [x] **Step 2: Implement minimum pure contracts**

Use Zod strict objects and pure deterministic transforms. Do not add a generic plugin runtime or dynamic code execution.

- [x] **Step 3: Verify and commit**

Run the focused tests, typecheck, lint and diff check; commit `功能：建立平台内容与最小权限契约`.

### Task 3: Persist catalog, grants, candidates and audits

**Files:**
- Create: `supabase/migrations/202608290018_everpath_platform.sql`
- Create: `supabase/tests/00018_everpath_platform_rls.sql`

**Interfaces:**
- Produces immutable Library versions, private derivations, free/disabled-paid listings, extension/companion catalogs and grants, activity proposals, suggestions and minimized audits.
- Produces atomic RPCs for creator publication, Path derivation, grant/revoke, candidate import/decision, eligible rating and scoped suggestion creation.

- [x] **Step 1: Write failing pgTAP coverage**

Assert public catalog boundaries, draft privacy, immutable versions, cross-user denial, copied Path independence, no adopter disclosure, rating eligibility, grant scope, duplicate/ignored activity, confirm-before-record, revoke denial, Companion Path/data restrictions and cleanup.

- [x] **Step 2: Implement migration 018**

Reuse existing Path stage and record types. Store no credentials or raw provider bodies. Revoke direct private writes and use fixed-search-path security-definer RPCs.

- [x] **Step 3: Reset and verify database**

Run migrations 001–018 from empty state and all pgTAP files through the verified one-time official container. Commit `数据：完成平台版本、授权与候选隔离`.

### Task 4: Implement Library adoption and Creator publication

**Files:**
- Create: `src/features/platform/types.ts`
- Create: `src/features/platform/queries.ts`
- Create: `src/features/platform/library-actions.ts`
- Create: `src/features/platform/library-actions.test.ts`
- Create: `src/features/platform/library-panel.tsx`
- Create: `src/features/platform/library-panel.test.tsx`
- Create: `src/features/platform/creator-studio.tsx`
- Create: `src/features/platform/creator-studio.test.tsx`

**Interfaces:**
- Produces sourced Library browsing, local adaptation preview, free independent Path adoption, creator preview/publication and explicit new-version flow.

- [ ] **Step 1: Write failing action and component tests**

Assert official/professional/community labels, target/applicability/version visibility, adaptation confirmation, copied instance provenance, disabled paid adoption, complete publication validation and old-version preservation.

- [ ] **Step 2: Implement server and UI flows**

Query public versions separately from private derivations/drafts. Rebuild all RPC payloads from validated fields and keep user Path state independent.

- [ ] **Step 3: Verify and commit**

Run focused tests, typecheck, lint and diff check; commit `功能：完成 Path Library 与创作者发布`.

### Task 5: Implement Extension candidate review and revocation

**Files:**
- Create: `src/features/platform/extension-actions.ts`
- Create: `src/features/platform/extension-actions.test.ts`
- Create: `src/features/platform/extension-panel.tsx`
- Create: `src/features/platform/extension-panel.test.tsx`

**Interfaces:**
- Produces manual GitHub pilot grant, normalized activity import, proposal edit/confirm/ignore, duplicate outcome, provenance display and immediate revoke.

- [ ] **Step 1: Write failing action and UI tests**

Assert exact Path/type grant, HTTPS source, no record before confirm, edited proposal confirmation, duplicate id stability, ignored-repeat stability, revoke denial, partial failure and no credential controls.

- [ ] **Step 2: Implement bounded proposal workflow**

Client sends only reviewed activity/candidate fields. Server checks authentication and delegates ownership/idempotency to the RPCs. Errors stay inside this panel.

- [ ] **Step 3: Verify and commit**

Run focused tests, typecheck, lint and diff check; commit `功能：完成 Extension 候选确认与撤销`.

### Task 6: Implement Marketplace, Companion and platform control center

**Files:**
- Create: `src/features/platform/marketplace-panel.tsx`
- Create: `src/features/platform/marketplace-panel.test.tsx`
- Create: `src/features/platform/companion-actions.ts`
- Create: `src/features/platform/companion-actions.test.ts`
- Create: `src/features/platform/companion-panel.tsx`
- Create: `src/features/platform/companion-panel.test.tsx`
- Create: `src/features/platform/platform-workspace.tsx`
- Create: `src/app/(app)/platform/page.tsx`
- Create: `src/app/(app)/platform/loading.tsx`
- Create: `src/app/(app)/platform/error.tsx`
- Modify: `src/components/layout/app-header.tsx`

**Interfaces:**
- Produces free Marketplace adoption and qualified rating; paid-unavailable explanation; Path/data-scoped Companion advice, audit visibility and revoke; one secondary responsive control center.

- [ ] **Step 1: Write failing component/action tests**

Assert no checkout, no adopter identity, rating requires adoption, Companion exact scope, sourced suggestion, no auto-progress/Profile write, audit minimization and controls with accessible names.

- [ ] **Step 2: Implement integrated platform page**

Keep platform features below the core IA, use section-local status/errors and existing tokens, and preserve core routes when catalog/grant queries fail independently.

- [ ] **Step 3: Verify and commit**

Run focused tests and `pnpm verify`; commit `界面：完成万径平台与权限控制中心`.

### Task 7: Browser acceptance and privacy regression

**Files:**
- Create: `e2e/platform-helpers.ts`
- Create: `e2e/platform-library-creator.spec.ts`
- Create: `e2e/platform-extension.spec.ts`
- Create: `e2e/platform-companion-privacy.spec.ts`
- Modify: `docs/superpowers/plans/2026-08-29_phase-5-platform-implementation.md`

- [ ] **Step 1: Run Phase 5 E2E**

Cover creator publication/version, official/community free adoption, user copy independence, candidate-before-record, confirm, duplicate, ignore, revoke, core survival, Marketplace privacy and Companion least privilege.

- [ ] **Step 2: Inspect responsive/accessibility evidence**

Capture 1440 × 900 and 390 × 844, assert no overflow, visible focus, textual state/source/permission labels and no feed/ranking/checkout.

- [ ] **Step 3: Run full browser regression and commit**

Run `pnpm test:e2e`, inspect screenshots and commit `测试：完成 Phase 5 平台浏览器与隐私验收`.

### Task 8: Release acceptance and remote push

**Files:**
- Create: `docs/releases/2026-08-29_phase-5-verification.md`
- Modify: `docs/superpowers/plans/2026-08-29_phase-5-platform-implementation.md`

- [ ] **Step 1: Audit scope, secrets and platform isolation**

Map all Phase 5 criteria, scan for credential/raw payload storage, adopter disclosure, direct Profile/external writes, dynamic execution, checkout and global-archive grants.

- [ ] **Step 2: Run fresh full gates**

Run `pnpm verify`, migrations 001–018, all pgTAP, `pnpm test:e2e`, platform contract tests, secret scan and diff check.

- [ ] **Step 3: Establish and verify remote branch**

Push `codex/phase-5`, compare local `HEAD` to `refs/heads/codex/phase-5`, then record the verified hash.

- [ ] **Step 4: Write release record, commit and verify final remote**

Record exact counts, screenshots, trust/permission review and unverified OAuth/payment/hosted risks. Commit `验证：完成 Phase 5 发布验收`, push, and require final local/remote hash equality.

## Commit Sequence

1. `规格：确认 Phase 5 平台信任与试点边界`
2. `计划：制定 Phase 5 平台实施方案`
3. `验证：确认 Phase 5 前置基线`
4. `功能：建立平台内容与最小权限契约`
5. `数据：完成平台版本、授权与候选隔离`
6. `功能：完成 Path Library 与创作者发布`
7. `功能：完成 Extension 候选确认与撤销`
8. `界面：完成万径平台与权限控制中心`
9. `测试：完成 Phase 5 平台浏览器与隐私验收`
10. `验证：完成 Phase 5 发布验收`
