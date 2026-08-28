# Everpath Agent Guide

## 当前范围

- 当前阶段：Phase 0；Phase 0 验收通过后进入 Phase 1「立径」。
- 产品主线：人生档案为核心，Path 为最强功能。
- Phase 1 默认只实现 Must Have；Should Have 需要用户额外批准。
- 不得提前实现 Phase 2～5 或 Phase 1 Out of Scope。

## 开始前必读

1. `everpath_docs_MVP/everpath-5-phase-roadmap.md`
2. `everpath_docs_MVP/everpath-frontend-ui-guidelines.md`
3. `everpath_docs_MVP/everpath-codex-skills-and-workflow.md`
4. `everpath_docs_MVP/phases/2026-08-28_phase-1-path-mvp.md`
5. `docs/superpowers/specs/2026-08-28_phase-0-and-phase-1-design.md`
6. 当前 `docs/superpowers/plans/` 中的实施计划。

## 工程规则

- 使用 pnpm；不得混用 npm、yarn 或 bun lockfile。
- 业务行为使用 TDD：先写失败测试，确认 RED，再写最小实现并确认 GREEN。
- 每个工作包完成后运行 fresh verification，再创建一次中文 commit。
- 禁止任何不可逆 Git 操作；禁止 amend、squash、force push 和重写已完成提交。
- 修改保持聚焦，不增加未经需求驱动的依赖、抽象或重构。
- 认证、RLS、外部输入、AI 输出与用户私人数据按高风险变更审查。
- 不提交真实密钥、Token、`.env.local` 或第三方凭据。

## 验证命令

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm exec supabase test db
bash scripts/check-secrets.sh
```

只报告实际运行的命令与结果；未验证的能力不得宣称完成。

## Phase 1 禁止项

- 完整伴学、资源搜索、AI Tutor。
- Digital Self、知识图谱、图数据库。
- Stateful Worldline、自定义世界规则、Chat RPG。
- 社区、好友、Feed、排行榜、Marketplace、Extension SDK。
- 第三方活动同步、原生 App、总等级、经验值、百分比成长和连续打卡奖励。

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
