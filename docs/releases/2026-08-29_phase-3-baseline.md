# Everpath Phase 3 前置基线

## 1. 基线范围

- 日期：2026-08-29
- 分支：`codex/phase-3`
- 验证起点：`5287cbe`（`修复：补全模型回归测试类型导入`）
- Phase 2 发布基线：`e4e9614`
- Node.js：24.16.0
- pnpm：11.5.0
- Supabase CLI：2.116.0

本记录确认 Phase 3 开发开始前，Phase 1 与 Phase 2 的应用、数据库与浏览器行为可在当前隔离工作树复现。没有读取或记录 `.env.local` 的值。

## 2. 依赖与工作树

执行：

```bash
git status --short --branch
git rev-parse HEAD
node --version
pnpm --version
pnpm install --frozen-lockfile
```

结果：

- 工作树在验证前保持干净，分支为 `codex/phase-3`。
- HEAD 为 `5287cbe40ea` 开头的提交。
- 锁文件未发生变化，505 个包均从本机缓存安装或复用。
- 本地 `.env.local` 链接与 Vitest 工具链存在；未输出任何环境变量内容。

## 3. 应用门禁

执行：

```bash
pnpm verify
```

结果：通过。

- ESLint：通过。
- Next route type generation 与 `tsc --noEmit`：通过。
- Vitest：32 个测试文件、123 个测试全部通过。
- Next.js 16.3.3 production build：通过，18 个页面生成完成。

第一次执行该门禁时，新增 OpenAI 回归测试缺少显式 `vi` 类型导入，typecheck 按预期阻断。修正后分别运行 provider 测试 13/13、typecheck 与相关 ESLint，再以提交 `5287cbe` 独立记录；随后重新执行上述完整门禁并通过。

## 4. 数据库门禁

执行空库重放：

```bash
pnpm exec supabase db reset --local
```

结果：通过。迁移 `202608280001_profiles.sql` 至 `202608280011_path_adjustments.sql` 按顺序全部应用，容器重启成功。

### 4.1 Docker bind mount 兼容情况

当前 Docker Desktop 能读取此前已使用的 `/private/tmp/everpath-phase-0-phase-1`，但把新建的 `/private/tmp/everpath-phase-3/supabase/tests` 只读 bind mount 显示为空。因此：

```bash
pnpm exec supabase test db
```

在本工作树返回 `Files=0, Tests=0, Result: NOTESTS`。这不是通过结果。

诊断使用已安装的 `public.ecr.aws/supabase/pg_prove:3.36` 镜像同时只读挂载两个目录：容器能看到旧工作树的 12 个文件，看不到新工作树文件，证明问题位于 Docker 文件共享，而非测试命名、权限或 SQL。

### 4.2 等价 pgTAP 执行

使用一次性 `--rm` 的官方 pg_prove 容器，通过 `docker cp` 把当前工作树的测试文件复制进去，再连接同一个本地数据库 `host.docker.internal:54322` 执行 `/tests/*.sql`。

结果：通过。

- Files：12
- Tests：208
- Result：PASS
- 测试范围：profiles、paths、progression、records、life timeline、Worldline Lite、route planning、templates、suggestions、resources 与 path adjustments 的结构、事务和 RLS。

后续数据库工作包必须先尝试标准 Supabase 命令；若仍返回 `NOTESTS`，使用同一官方镜像复制流程，并要求实际文件数和断言数大于零。

## 5. 浏览器门禁

执行：

```bash
pnpm test:e2e
```

结果：22/22 通过，总耗时约 1.1 分钟。

- Phase 1：认证与基础档案、Path 创建、AI Draft 失败恢复、五类记录、Home、键盘流程、1440px / 390px、Life Timeline、主动进境、Landing 与 Worldline Lite。
- Phase 2：下一步行动、资源失败隔离、路线规划与版本、重复卡点调整、官方模板、Desktop / Mobile 伴行工作台。

Playwright WebServer 输出了 `NO_COLOR` 被 `FORCE_COLOR` 覆盖的 Node warning；不影响页面、断言或退出状态。

## 6. 环境结论

本地 Phase 3 前置环境可用于继续开发：依赖、应用测试、生产构建、本地 Supabase 空库重放、pgTAP 与 Playwright 均有实际通过证据。

以下外部状态没有在本基线中验证，因此不属于生产就绪声明：

- 真实 OpenAI API 调用；
- 托管 Supabase 迁移与 RLS；
- Vercel 构建和部署；
- 生产域名、监控与告警。
