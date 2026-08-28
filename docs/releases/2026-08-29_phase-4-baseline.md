# Everpath Phase 4 前置基线

- 日期：2026-08-29
- 分支：`codex/phase-4`
- 起点：`338f553`（Phase 4 实施计划）
- Phase 3 发布基线：`390cef2`
- Node.js：24.16.0
- pnpm：11.5.0
- Supabase CLI：2.116.0

## 应用门禁

`pnpm verify` 退出码 0：ESLint、Next route type generation、TypeScript、50 个 Vitest 文件 / 181 项测试与 Next.js 生产构建全部通过；21 条路由生成完成。

## 数据库门禁

`pnpm exec supabase db reset --local` 退出码 0，迁移 `202608280001` 至 `202608290016` 从空库按序应用。

当前 Docker Desktop 仍无法通过 Supabase CLI bind mount 读取新工作树测试目录，因此沿用 Phase 3 已记录的官方 `public.ecr.aws/supabase/pg_prove:3.36` 一次性容器复制方式。它连接同一个本地 PostgreSQL 并实际执行当前工作树 SQL，结果为 17 个文件、369 项断言全部通过，`Result: PASS`。

## 浏览器门禁

`pnpm test:e2e` 退出码 0，27/27 通过，约 1.2 分钟。覆盖 Phase 1 的认证、Path、记录、进境、Life 和 Worldline Lite，Phase 2 的路线、下一步、资源、卡点和模板，以及 Phase 3 的 Profile、历史、信念、关系、问答和隐私场景。

## 环境结论

Phase 4 隔离工作树位于 `/private/tmp/everpath-phase-4`，从 Phase 3 已验收提交创建。依赖依据未变化的 `pnpm-lock.yaml` 安装，505 个包全部从本机 pnpm store 复用，没有下载或锁文件变更。`.env.local` 是被 Git 忽略的本地链接，验收没有读取或输出其值。

本地基线可以进入 Phase 4 开发。远端 Supabase、Vercel、真实 OpenAI 敏感上下文与线上多轮模拟仍未验证，不属于本基线的就绪声明。
