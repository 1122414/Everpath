# Everpath Phase 0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task-by-task. Use `superpowers:using-git-worktrees` before Task 2. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建立可重复安装、可测试、可进行 Supabase/RLS 验证、可接入 AI 与部署服务的 Everpath Phase 0 工程基线。

**Architecture:** 使用 Next.js App Router 单体应用承载页面与服务端边界；Supabase 提供 Auth/PostgreSQL/RLS；Vitest 与 Playwright 提供自动化验证；AI 通过最小 Provider 接口隔离生产实现与确定性测试实现。

**Tech Stack:** Node.js 24、pnpm 11、Next.js、React、TypeScript、Tailwind CSS、Vitest、Testing Library、Playwright、Supabase CLI/SSR/JS、Zod、OpenAI SDK、Vercel。

**Spec:** `docs/superpowers/specs/2026-08-28_phase-0-and-phase-1-design.md`

## Global Constraints

- 当前只实现 Phase 0，不实现 Path、Record、Home、Life 或 Worldline 业务。
- 配置与生成脚手架按已批准设计使用 smoke verification；任何手写生产行为仍遵循 RED → GREEN → REFACTOR。
- 不提交 `.env.local`、Supabase 密钥、OpenAI 密钥、Vercel Token 或 Figma 私密信息。
- 不添加 Redux、ORM、GraphQL、Storybook、图数据库或第二套 UI 框架。
- 每个 Task 通过本任务验证后创建一次中文 commit，不 amend、不 squash。
- 所有 Markdown 计划文件使用 `YYYY-MM-DD_XXX.md` 命名。

---

### Task 1: 仓库、Agent 与运行时基线

**Files:**
- Create: `.gitignore`
- Create: `.node-version`
- Create: `AGENTS.md`

**Interfaces:**
- Produces: 根目录开发约束、Node 版本 `24.16.0`、被 Git 忽略的 `.worktrees/`。
- Consumes: 根目录三份产品文档、已批准设计规格。

- [ ] **Step 1: 记录当前干净基线**

Run: `git status --short --branch && git log -3 --oneline`

Expected: 工作区无未提交文件，HEAD 包含设计规格 commit。

- [ ] **Step 2: 创建 `.gitignore`**

```gitignore
node_modules/
.next/
out/
coverage/
playwright-report/
test-results/
.env
.env.*
!.env.example
.vercel/
.worktrees/
supabase/.branches/
supabase/.temp/
*.tsbuildinfo
.DS_Store
```

- [ ] **Step 3: 固定 Node 版本**

Create `.node-version`:

```text
24.16.0
```

- [ ] **Step 4: 创建根目录 `AGENTS.md`**

文件必须写明：当前 Phase 0、产品主线、四份必读文档、Phase 1 Out of Scope、pnpm 命令、TDD、fresh verification、中文 commit、禁止不可逆 Git 操作和密钥规则。

- [ ] **Step 5: 验证 ignore 与文档内容**

Run: `git check-ignore -q .worktrees/probe && rg -n 'Phase 0|中文 commit|不可逆|pnpm|RLS' AGENTS.md`

Expected: `git check-ignore` exit 0，五类规则均能检索到。

- [ ] **Step 6: 提交**

```bash
git add .gitignore .node-version AGENTS.md
git commit -m "工程：建立仓库与运行时基线"
```

### Task 2: Next.js 应用骨架

**Files:**
- Create: `package.json`
- Create: `pnpm-lock.yaml`
- Create: `next.config.ts`
- Create: `tsconfig.json`
- Create: `eslint.config.mjs`
- Create: `postcss.config.mjs`
- Create: `src/app/layout.tsx`
- Create: `src/app/page.tsx`
- Create: `src/app/globals.css`
- Create: `public/*` only when generated assets are actually referenced

**Interfaces:**
- Produces: scripts `dev`, `build`, `start`, `lint`, `typecheck`; import alias `@/*` → `src/*`。
- Consumes: Node/pnpm version from Task 1。

- [ ] **Step 1: 创建隔离 worktree**

Run detection from `using-git-worktrees`; if current checkout is not isolated, create `.worktrees/phase-0-phase-1` on branch `codex/phase-0-phase-1` and continue all following tasks there.

- [ ] **Step 2: 生成临时 Next.js 项目**

Run:

```bash
pnpm dlx create-next-app@latest /private/tmp/everpath-next-scaffold --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm --yes
```

Expected: command exit 0 and temporary project contains `package.json` and `src/app`.

- [ ] **Step 3: 复制脚手架文件到仓库**

只复制本 Task `Files` 中的文件与生成的必要公开资产，不复制临时 `.git`、README 或缓存目录。

- [ ] **Step 4: 规范 package metadata 与 scripts**

`package.json` must include:

```json
{
  "name": "everpath",
  "private": true,
  "packageManager": "pnpm@11.5.0",
  "engines": { "node": ">=24.16.0 <25" },
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "typecheck": "tsc --noEmit"
  }
}
```

保留 create-next-app 生成的依赖版本，不手动降级或加入未经批准依赖。

- [ ] **Step 5: 建立 Phase 0 占位页面**

`src/app/page.tsx` 只展示“万径 Everpath”“Phase 0 工程基线”和源文档入口，不实现产品功能。

- [ ] **Step 6: 安装并验证**

Run: `pnpm install --frozen-lockfile && pnpm lint && pnpm typecheck && pnpm build`

Expected: all commands exit 0，构建输出包含 `/`。

- [ ] **Step 7: 提交**

```bash
git add package.json pnpm-lock.yaml next.config.ts tsconfig.json eslint.config.mjs postcss.config.mjs src public
git commit -m "工程：初始化 Next.js 应用骨架"
```

### Task 3: 自动化测试与 CI 基线

**Files:**
- Modify: `package.json`
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`
- Create: `src/app/page.test.tsx`
- Create: `playwright.config.ts`
- Create: `e2e/smoke.spec.ts`
- Create: `.github/workflows/ci.yml`

**Interfaces:**
- Produces: scripts `test`, `test:watch`, `test:coverage`, `test:e2e`, `verify`。
- Produces: CI gate installing with pnpm and running lint/typecheck/test/build。

- [ ] **Step 1: 安装测试依赖**

Run:

```bash
pnpm add -D vitest @vitest/coverage-v8 jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @playwright/test
```

- [ ] **Step 2: 写首页失败测试**

`src/app/page.test.tsx`:

```tsx
import { render, screen } from "@testing-library/react";
import Home from "./page";

test("展示 Everpath 品牌和 Phase 0 状态", () => {
  render(<Home />);
  expect(screen.getByRole("heading", { name: /万径 Everpath/i })).toBeInTheDocument();
  expect(screen.getByText(/Phase 0 已就绪/i)).toBeInTheDocument();
});
```

- [ ] **Step 3: 配置 Vitest 并确认 RED**

`vitest.config.ts` 使用 `jsdom`、`vitest.setup.ts` 和 `@/*` alias；setup 导入 `@testing-library/jest-dom/vitest`。

Run: `pnpm vitest run src/app/page.test.tsx`

Expected: FAIL because page says “工程基线” rather than “Phase 0 已就绪”。

- [ ] **Step 4: 最小修改首页并确认 GREEN**

只把状态文案修改为“Phase 0 已就绪”，不添加业务 UI。

Run: `pnpm vitest run src/app/page.test.tsx`

Expected: 1 test PASS。

- [ ] **Step 5: 写 Playwright smoke 测试**

`e2e/smoke.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("Phase 0 首页可访问", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /万径 Everpath/i })).toBeVisible();
  await expect(page.getByText(/Phase 0 已就绪/i)).toBeVisible();
});
```

- [ ] **Step 6: 配置脚本与 CI**

`verify` must run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`。CI uses `actions/checkout`, `pnpm/action-setup`, `actions/setup-node` with pnpm cache, then frozen install and `pnpm verify`。

- [ ] **Step 7: 安装浏览器并验证 E2E**

Run: `pnpm exec playwright install chromium && pnpm test:e2e`

Expected: smoke test PASS。

- [ ] **Step 8: 完整验证并提交**

Run: `pnpm verify`

```bash
git add package.json pnpm-lock.yaml vitest.config.ts vitest.setup.ts playwright.config.ts src/app/page.tsx src/app/page.test.tsx e2e .github
git commit -m "测试：建立自动化验证与 CI 基线"
```

### Task 4: Design Tokens 与基础组件

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Modify: `src/app/globals.css`
- Create: `src/lib/utils.ts`
- Create: `src/components/ui/button.tsx`
- Create: `src/components/ui/input.tsx`
- Create: `src/components/ui/textarea.tsx`
- Create: `src/components/ui/dialog.tsx`
- Create: `src/components/ui/drawer.tsx`
- Create: `src/components/ui/tag.tsx`
- Create: `src/components/ui/skeleton.tsx`
- Create: `src/components/ui/toast.tsx`
- Create: `src/components/ui/ui-components.test.tsx`
- Create: `src/app/dev/components/page.tsx`

**Interfaces:**
- Produces: semantic CSS variables from UI spec and reusable accessible primitives。
- Consumes: Tailwind and React from Task 2。

- [ ] **Step 1: 安装最小 UI 依赖**

Run: `pnpm add class-variance-authority clsx tailwind-merge lucide-react @radix-ui/react-dialog`

- [ ] **Step 2: 写组件失败测试**

Test must assert: Button has accessible name and focus classes; Dialog opens from keyboard-accessible trigger and closes with Escape; Input exposes label association; Tag supports text plus icon/status semantics.

Run: `pnpm vitest run src/components/ui/ui-components.test.tsx`

Expected: FAIL because modules do not exist。

- [ ] **Step 3: 实现 `cn` 和基础表单组件**

`src/lib/utils.ts` exports `cn(...inputs: ClassValue[]): string` using `clsx` + `tailwind-merge`。Button/Input/Textarea/Tag accept native props and forward refs where Radix composition requires it。

- [ ] **Step 4: 实现 Dialog/Drawer/Skeleton/Toast**

Dialog and Drawer use Radix Dialog primitives; Drawer changes placement/styles only. Toast uses an in-app provider with polite live region and no external toast dependency. Skeleton is `aria-hidden` and respects reduced motion.

- [ ] **Step 5: 实现 Design Tokens**

Add exact primitive and semantic colors from UI spec to `globals.css`, plus type scale, spacing, radii, shadows, focus ring and reduced-motion overrides. Components consume semantic variables rather than page hex literals.

- [ ] **Step 6: 建立组件陈列页并确认 GREEN**

`/dev/components` renders default, hover/focus-relevant, disabled, loading and error examples. Keep route non-sensitive and remove it from production navigation.

Run: `pnpm vitest run src/components/ui/ui-components.test.tsx`

Expected: PASS。

- [ ] **Step 7: 响应式浏览器检查**

Extend Playwright smoke to visit `/dev/components` at 1440×900 and 390×844, asserting no document-level horizontal overflow and visible keyboard focus.

Run: `pnpm test:e2e --grep "组件基线"`

Expected: PASS。

- [ ] **Step 8: 完整验证并提交**

Run: `pnpm verify && pnpm test:e2e`

```bash
git add package.json pnpm-lock.yaml src/app/globals.css src/app/dev src/components src/lib/utils.ts e2e
git commit -m "设计：建立 Everpath 设计令牌与基础组件"
```

### Task 5: Supabase 本地开发与安全基线

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Create: `.env.example`
- Create: `src/lib/env.ts`
- Create: `src/lib/env.test.ts`
- Create: `src/lib/supabase/browser.ts`
- Create: `src/lib/supabase/server.ts`
- Create: `src/lib/supabase/middleware.ts`
- Create: `src/lib/supabase/configured.ts`
- Create: `middleware.ts`
- Create: `supabase/config.toml`
- Create: `supabase/tests/00000_phase0_smoke.sql`
- Create: `scripts/check-secrets.sh`

**Interfaces:**
- Produces: `env`, `isSupabaseConfigured()`, `createBrowserClient()`, `createServerClient()`, `updateSession()`。
- Consumes: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`。

- [ ] **Step 1: 安装 Supabase 依赖和 CLI**

Run: `pnpm add @supabase/ssr @supabase/supabase-js zod && pnpm add -D supabase`

- [ ] **Step 2: 写 env RED 测试**

Test valid URL/key parsing, both-values-absent local UI state, and one-value-only rejection. Run `pnpm vitest run src/lib/env.test.ts`; Expected: FAIL because `env.ts` does not exist。

- [ ] **Step 3: 实现 env 与客户端工厂**

Use Zod for public env parsing. Browser factory must throw a clear configuration error when partial/missing configuration is used; `isSupabaseConfigured()` allows UI to render a controlled unavailable state. Server client reads/writes cookies using current Next.js API.

- [ ] **Step 4: 初始化 Supabase**

Run: `pnpm exec supabase init`

Expected: `supabase/config.toml` exists. Configure local Auth email confirmation for deterministic tests without committing production secrets.

- [ ] **Step 5: 写数据库 smoke test**

`00000_phase0_smoke.sql` enables pgTAP in test scope and asserts `auth.uid()` is null for anonymous context and required schemas exist. It does not create Phase 1 tables.

- [ ] **Step 6: 启动本地服务并验证**

Run: `pnpm exec supabase start` then `pnpm exec supabase test db`

Expected: local stack healthy and smoke test PASS. If Docker is missing, install/start Docker with user approval, then rerun the same commands; do not replace this test with mocks.

- [ ] **Step 7: 添加 secret scan**

`scripts/check-secrets.sh` fails on committed private/service-role key patterns and permits documented placeholders in `.env.example`.

Run: `bash scripts/check-secrets.sh`

Expected: PASS and no secret values printed。

- [ ] **Step 8: 完整验证并提交**

Run: `pnpm verify && pnpm exec supabase test db && bash scripts/check-secrets.sh`

```bash
git add package.json pnpm-lock.yaml .env.example src/lib/env* src/lib/supabase middleware.ts supabase scripts/check-secrets.sh
git commit -m "工程：建立 Supabase 本地开发与安全基线"
```

### Task 6: AI Provider 与结构化输出基线

**Files:**
- Modify: `package.json`
- Modify: `pnpm-lock.yaml`
- Modify: `.env.example`
- Create: `src/features/ai/schemas.ts`
- Create: `src/features/ai/provider.ts`
- Create: `src/features/ai/fake-provider.ts`
- Create: `src/features/ai/openai-provider.ts`
- Create: `src/features/ai/index.ts`
- Create: `src/features/ai/provider.test.ts`

**Interfaces:**
- Produces: `AiProvider.generatePathDraft(input)` and `AiProvider.generateWorldlineLite(input)`。
- Produces: Zod schemas/types `PathDraftInput`, `PathDraft`, `WorldlineLiteInput`, `WorldlineLiteResult`。

- [ ] **Step 1: 查阅官方 OpenAI 当前 SDK / Structured Outputs 文档**

Use official OpenAI docs only. Record the selected SDK method in the implementation diff; do not rely on remembered API signatures.

- [ ] **Step 2: 安装 SDK 并写 RED 测试**

Run: `pnpm add openai`。

Tests must cover valid fake result, timeout error, invalid result rejection, empty result rejection, and factory behavior without `OPENAI_API_KEY`.

Run: `pnpm vitest run src/features/ai/provider.test.ts`

Expected: FAIL because provider modules do not exist。

- [ ] **Step 3: 定义 Schema 与 Provider**

`PathDraft` contains title, one of six Phase 1 path types, goal and 2–8 ordered stages. `WorldlineLiteResult` contains role, explanation, real references and short simulation. Provider methods accept optional `AbortSignal`.

- [ ] **Step 4: 实现 Fake Provider**

Fake is deterministic from input and can be configured in tests to return success, throw timeout, or produce an invalid raw payload before schema validation.

- [ ] **Step 5: 实现 OpenAI Provider 与 factory**

OpenAI key is read server-side only. Structured result is parsed by Zod before returning. Factory returns an explicit unavailable result/error when production key is absent; it never silently enables Fake in production.

- [ ] **Step 6: 确认 GREEN 与完整验证**

Run: `pnpm vitest run src/features/ai/provider.test.ts && pnpm verify`

Expected: all tests and verify PASS。

- [ ] **Step 7: 提交**

```bash
git add package.json pnpm-lock.yaml .env.example src/features/ai
git commit -m "工程：建立 AI Provider 与结构化输出基线"
```

### Task 7: Figma、Vercel 与 GitHub 外部服务基线

**Files:**
- Create: `docs/operations/phase-0-external-services.md`
- Modify: `.gitignore` only if a newly observed local tool artifact is not already ignored

**Interfaces:**
- Produces: authoritative readiness record with Figma file URL/id (no private email), Vercel project link/status, Git remote/CLI status, timestamps and exact blockers。

- [ ] **Step 1: 验证 Figma 连接与写入**

Call Figma `whoami`; load required Figma creation skill; attempt to create an Everpath design file in the approved plan and establish Foundations only if write access succeeds. If the View seat rejects creation, record the exact error and use the approved code-first fallback.

- [ ] **Step 2: 验证 Vercel 登录与项目链接**

Run: `vercel whoami` and `vercel link` from the worktree. If token is invalid, request the user complete `vercel login`, then rerun. Do not commit `.vercel/`.

- [ ] **Step 3: 验证 GitHub 通道**

Run: `git ls-remote --heads origin`, `gh auth status`, and GitHub plugin account lookup. Record separately: SSH remote access, local `gh` CLI auth, and Codex GitHub plugin auth.

- [ ] **Step 4: 写 readiness 文档**

Document each service as `ready`, `code-first fallback active`, or `blocked by user-owned account action`, including the command/tool evidence and next exact action. Never mark a service ready from installation alone.

- [ ] **Step 5: 完整 Phase 0 验证**

Run:

```bash
pnpm verify
pnpm test:e2e
pnpm exec supabase test db
bash scripts/check-secrets.sh
git diff --check
git status --short
```

Expected: all automated checks exit 0; only intended readiness document is uncommitted before commit。

- [ ] **Step 6: 提交**

```bash
git add docs/operations/phase-0-external-services.md .gitignore
git commit -m "工程：连接设计与部署外部服务"
```

## Phase 0 Completion Audit

- [ ] Re-read `docs/superpowers/specs/2026-08-28_phase-0-and-phase-1-design.md` section 4 and map P0-1…P0-7 to commits.
- [ ] Confirm fresh `pnpm verify`, `pnpm test:e2e`, Supabase DB tests and secret scan.
- [ ] Confirm working tree clean and every part has a Chinese commit.
- [ ] Confirm external blockers are not described as completed services.
- [ ] Only after this audit, begin `docs/superpowers/plans/2026-08-28_phase-1-implementation.md`.
