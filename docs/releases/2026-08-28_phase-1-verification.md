# Everpath Phase 1 发布验收

- 验收日期：2026-08-28
- 验收分支：`codex/phase-0-phase-1`
- 验收范围：Phase 0 工程基线与 Phase 1「立径」全部 Must Have
- 本地结论：**通过**
- 托管生产结论：**暂不发布**。Vercel、远端 Supabase 与 OpenAI 线上凭据仍需账号所有者完成配置和冒烟验收。

## 1. 实现基线

| 类别 | 已采用方案 |
| --- | --- |
| Web | Next.js 16.3.3、React 19.2.8、TypeScript 5、Tailwind CSS 4 |
| UI | Radix Dialog、Lucide Icons、项目内 Design Tokens 与基础组件 |
| 数据 | Supabase 2.116.0、PostgreSQL migrations、RLS、pgTAP |
| 校验与 AI | Zod 4.4.3、OpenAI SDK 7.7.0、结构化输出、显式 Fake Provider 测试替身 |
| 测试 | Vitest 4.1.11、Testing Library、Playwright 1.62.1 |
| 工作流 Skills | `superpowers:writing-plans`、`superpowers:executing-plans`、`superpowers:test-driven-development`、`superpowers:verification-before-completion`、`react-best-practices`、`playwright` |
| 已连接插件 | Figma 插件、Codex GitHub 插件 |

本阶段没有为了 Phase 2 预装图数据库、Marketplace、Extension SDK 或完整伴学系统，也没有新增与现有能力重复的依赖。

## 2. 工作包与提交

| 工作包 | 提交 | 结果 |
| --- | --- | --- |
| P1-1 登录与基础用户档案 | `6bdcd02` 功能：完成登录与基础用户档案 | 通过 |
| P1-2 Path 与阶段核心模型 | `394dbb2` 功能：完成 Path 与阶段核心模型 | 通过 |
| P1-3 Path Detail、足迹与进境 | `b5c401a` 功能：完成 Path 详情足迹与进境 | 通过 |
| P1-4 全局人生记录 | `aff92a1` 功能：完成全局人生记录 | 通过 |
| P1-5 此刻的我 | `995e5fb` 功能：完成此刻的我首页 | 通过 |
| P1-6 人生时间轴 | `814f80c` 功能：完成人生时间轴 | 通过 |
| P1-7 AI Path Draft | `6b940c7` 功能：完成 AI 路径草案 | 通过 |
| P1-8 Worldline Lite | `4e2d006` 功能：完成 Worldline Lite | 通过 |
| P1-9 Landing、响应式与关键状态 | `4a82674` 界面：完成 Landing 响应式与关键状态 | 通过 |
| 发布阻断修复 | `075fd7a` 修复：提高次要文字对比度 | 通过 |
| 发布验收证据补强 | `2a86deb` 测试：补充键盘核心流程验收 | 通过 |
| P1-10 发布验收 | 本提交 | 通过 |

## 3. Must Have 验收映射

| 规格 | 主要实现 | 自动化与运行证据 | 状态 |
| --- | --- | --- | --- |
| 3.1 Landing | `src/app/page.tsx`、`src/app/globals.css` | `src/app/page.test.tsx`、`e2e/smoke.spec.ts`、响应式截图 | 通过 |
| 3.2 登录与基础档案 | `src/features/auth`、`src/app/login`、`src/app/signup`、`src/app/onboarding`、Profiles RLS | `src/features/auth/auth.test.tsx`、`e2e/auth-onboarding.spec.ts`、`00001_profiles_rls.sql` | 通过 |
| 3.3 此刻 / Home | `src/features/home`、`src/app/(app)/now` | `src/features/home/home.test.tsx`、`e2e/home.spec.ts` | 通过 |
| 3.4 Paths 与创建流程 | `src/features/paths`、`src/app/(app)/paths`、AI Draft API | Path 领域和 AI 流程单测、`e2e/create-path.spec.ts`、`00002_paths_rls.sql` | 通过 |
| 3.5 Path Detail | Path Detail、Trace、Progression 组件与原子 RPC | `progression.test.tsx`、`e2e/path-progression.spec.ts`、`00003_progression_rls.sql` | 通过 |
| 3.6 全局记录 | `src/features/records`、五种记录与多 Path 关联 | `records.test.tsx`、`e2e/global-records.spec.ts`、`00004_records_rls.sql` | 通过 |
| 3.7 Life / 人生 | `src/features/life`、`src/app/(app)/life` | `life.test.tsx`、`e2e/life-timeline.spec.ts`、`00005_life_timeline.sql` | 通过 |
| 3.8 Worldline Lite | `src/features/worldline`、Worldline API 与独立会话存储 | Worldline 组件/API 单测、`e2e/worldline-lite.spec.ts`、`00006_worldline_lite_rls.sql` | 通过 |

所有业务视图都读取当前用户的真实本地数据库数据；测试数据只在隔离的自动化场景中创建，不作为产品页面的静态占位。

## 4. 核心验收场景

| 编号 | 验收证据 | 状态 |
| --- | --- | --- |
| P1-E2E-01 新用户首次进入 | 注册、可跳过可选档案、进入 `/now`、重新登录，随后可进入 Path 创建 | 通过 |
| P1-E2E-02 首条 Path | 自然语言目标或手动模式、可编辑阶段、重排、确认创建；核心创建为三步以内 | 通过 |
| P1-E2E-03 记录足迹 | Trace 保存后同时出现在 Path Detail 与真实聚合视图 | 通过 |
| P1-E2E-04 主动进境 | 理由、证据、日期均持久化；刷新后当前阶段与历史仍一致 | 通过 |
| P1-E2E-05 此刻的我 | 空档案、一条 Path、多条 Path 均由当前用户数据聚合 | 通过 |
| P1-E2E-06 人生回顾 | UTC 边界排序、年份分组、六种筛选与 Path 标签均有测试 | 通过 |
| P1-E2E-07 AI 失败 | Path Draft 与 Worldline 失败时不产生半成品；可重试或转手动创建 | 通过 |
| P1-E2E-08 Worldline Lite | 现实引用与虚构正文分区，真实引用映射回 Profile、Path 或记录 ID | 通过 |
| P1-SEC-01 数据隔离 | 7 个 pgTAP 文件覆盖匿名、用户 A、用户 B 的读取、写入、关联与 RPC 边界 | 通过 |
| P1-A11Y-01 无障碍 | 纯键盘完成注册、建 Path、足迹与进境；可访问名称、focus、非颜色状态、文字对比度与 reduced motion 均有自动化检查 | 通过 |

## 5. Phase Exit Criteria

| 条件 | 证据 | 状态 |
| --- | --- | --- |
| 5 分钟内创建第一条 Path | 核心操作不超过三步；完整自动化流程 4.1 秒，且还包含注册、Onboarding 和创建后的暂停操作 | 通过；仍需真实用户研究确认人工耗时 |
| 记录第一条真实足迹 | Path Detail E2E 写入并回读数据库记录 | 通过 |
| 完成一次进境并留下理由 | 原子 RPC、证据关联、历史回读 E2E | 通过 |
| Home 展示真实的“此刻的我” | 空、一条、多条 Path 聚合测试与 E2E | 通过 |
| Life 按时间回顾变化 | 排序、时区、筛选、跨类型 E2E | 通过 |
| Worldline Lite 使用真实档案并展示依据 | 真实引用 ID 回映、现实/虚构分区、会话持久化 E2E | 通过 |
| 桌面与移动 Web 可用 | 1440 × 视口与 390 × 视口的 12 张截图及交互断言 | 通过 |
| 静态检查、测试、构建和关键 E2E | 见第 6 节新鲜结果 | 通过 |
| Phase 2 重型能力未成为依赖 | 依赖、页面与迁移审查未发现 Phase 2 预建系统 | 通过 |

4.1 秒是本机自动化的技术证据，不等同于真实用户研究。它证明流程没有等待模型或人为不可恢复阻塞；正式衡量新用户理解与输入耗时仍需可用性测试。

## 6. 新鲜验证结果

以下命令均在最终对比度修复 `075fd7a` 后重新执行。

| 命令 | 结果 |
| --- | --- |
| `pnpm lint` | 退出码 0 |
| `pnpm typecheck` | 退出码 0；Next 类型生成与 `tsc --noEmit` 通过 |
| `pnpm test` | 退出码 0；17 个测试文件、62 项测试全部通过 |
| `pnpm build` | 退出码 0；Next.js 生产构建和路由生成通过 |
| `bash scripts/check-secrets.sh` | 退出码 0；未发现提交中的凭据模式 |
| `git diff --check` | 退出码 0 |
| `pnpm verify` | 退出码 0；最终串行重跑 lint、typecheck、62 项测试与生产构建 |
| `pnpm exec supabase db reset --local` | 退出码 0；`202608280001` 至 `202608280006` 迁移按序应用 |
| `pnpm exec supabase test db` | 退出码 0；7 个文件、86 项数据库断言全部通过 |
| `pnpm test:e2e` | 退出码 0；15 项 E2E 全部通过，0 失败、0 跳过，43.2 秒 |
| `pnpm test:e2e e2e/create-path.spec.ts --grep "建立第一条路径"` | 退出码 0；1 项通过，测试 4.1 秒，命令 10.8 秒 |
| `pnpm test:e2e --grep "键盘核心流程"` | 退出码 0；1 项通过；注册至进境全程只使用 Tab、字符输入、Space 与 Enter |
| `pnpm test:e2e --grep "响应式与无障碍"` | 退出码 0；桌面与移动 2 项通过，16.3 秒 |

Playwright 固定为 1 个 worker，因为本地 E2E 共用 Next.js 开发服务与 Supabase 实例；并发执行会产生 Server Action 重挂载与本地数据库超时。串行运行牺牲速度，但提供可复现的验收结果。

## 7. 数据库与隐私边界

数据库测试在全新 reset 后运行，覆盖：

- 匿名用户不能读取私有 Profile、Path、记录或 Worldline 会话。
- 用户 A 只能创建、读取、更新自己的 Profile、Path、Stage、Record 与 Worldline 会话。
- 用户 A 不能读取、修改或关联用户 B 的数据。
- Path Stage、Record-Path relation 与 Progression evidence 的两端所有权一致。
- 进境只能进入精确的下一阶段；理由必填；无效目标或证据使事务整体回滚。
- 进境事件、信念、修正和 Life 投影追加历史，不以当前状态更新覆盖旧事实。
- Worldline 真实引用采用结构化 ID，虚构正文存放在独立会话字段，不能写回真实人生档案。

## 8. 视觉与无障碍验收

响应式自动化为 Landing、此刻、Paths、Path Detail、Life 和 Worldline 六个页面分别生成 1440px 桌面截图与 390px 移动截图，共 12 张。最终验收人工查看了全部 12 张截图，并由同一次自动化执行布局与交互断言。

检查项包括：

- 页面没有横向溢出。
- 所有可见交互控件具有可访问名称。
- Tab 导航出现清晰的 focus 状态。
- 注册、Onboarding、导航、手动创建 Path、保存足迹、选择证据与主动进境可完全使用键盘完成。
- `prefers-reduced-motion` 下动画时长接近 0。
- 页面不出现百分比、XP、经验值或“升级”文案。
- Path Detail 从桌面主内容/当前阶段双栏切换到移动端纵向路线。
- 阶段与记录类型同时使用文字、图标或形状，不只依赖颜色。
- Worldline 的现实依据与虚构推演采用不同容器和标题。

首次审计发现次要文字 `#73776f` 在页面底色上的对比度为 4.19:1，未达到 WCAG AA 普通文字 4.5:1。先加入失败测试，再将令牌改为 `#6b7069`；修复后为 4.65:1。其他关键组合包括正文/页面 14.57:1、品牌绿/页面 6.93:1、白字/品牌绿 7.55:1、错误色/珊瑚浅底 5.08:1、灰紫/页面 4.60:1。

本地截图左下角的黑色 “N” 为 Next.js 开发模式指示器，不属于生产产品 UI。

## 9. 外部服务、Skill 与插件就绪状态

| 项目 | 状态 | 已验证事实 / 阻塞 |
| --- | --- | --- |
| 本地 Node/pnpm | 就绪 | Node 版本范围、pnpm lockfile、lint/typecheck/test/build 均通过 |
| 本地 Supabase | 就绪 | Docker/Colima、本地 Auth/PostgreSQL、迁移与 86 项数据库断言通过 |
| 远端 Supabase | 未就绪 | 尚未配置或验收远端项目、生产 RLS 与备份策略 |
| OpenAI Provider 代码 | 就绪 | SDK、Schema、超时、错误映射及生产禁用 Fake Provider 均有测试 |
| OpenAI 线上调用 | 未就绪 | 未配置 `OPENAI_API_KEY`；E2E 使用显式 Fake Provider，未冒充线上调用 |
| Figma 插件 | 基础就绪 | 已创建并写入 `Everpath Foundations`，结构回读成功；Starter MCP 额度阻止截图回读 |
| Vercel CLI / 项目 | 未就绪 | CLI 已安装，但账号未登录、项目未 link、未执行预览或生产部署 |
| Git SSH | 就绪 | `origin` 可通过 SSH 访问；远端仓库当前没有分支 |
| Codex GitHub 插件 | 就绪 | 能识别 `1122414/Everpath` 并返回 push 权限 |
| 本机 `gh` CLI | 未就绪 | 当前 Token 无效，需要账号所有者重新登录 |
| 本阶段 Skills | 已安装可用 | 计划、TDD、执行验收、React 与 Playwright Skills 均来自本地已安装目录 |
| 额外推荐插件 | 不需要 | 当前本地实现与验收不依赖 Airtable、Asana、Cloudflare 等额外插件 |

Figma 文件：[`Everpath Foundations`](https://www.figma.com/design/F4LMUSRRxffM2KLvc0UcvB)。更详细的账号外服务证据见 `docs/operations/phase-0-external-services.md`。

## 10. 剩余风险与发布决定

### 已知风险

- 还没有 Vercel 托管环境，因此没有域名、HTTPS、预览部署、生产环境变量或托管运行时证据。
- 远端 Supabase 尚未创建或验收，生产数据库迁移、RLS、备份与连接限制仍待验证。
- 没有 OpenAI 线上 Key，真实模型质量、延迟、费用与限流尚未冒烟测试；本地闭环只证明 Provider 合约和失败恢复可靠。
- Figma 的变量、样式和结构已回读，但 Starter MCP 额度阻止最终截图回读。
- 本机 `gh` CLI Token 无效；SSH Git 与 Codex GitHub 插件可用，但 CLI 工作流未就绪。
- 5 分钟指标只有自动化和交互步数证据，尚无真实新用户可用性研究。
- E2E 为共享本地服务串行执行，稳定但比并行套件慢。

### 决定

Phase 1 的本地产品闭环、数据库隔离、响应式界面与自动化质量门已通过，可以进入代码审查和托管环境接入。当前不能声明“生产已发布”或“所有环境完全准备好”；完成 Vercel 登录/链接、远端 Supabase 配置、生产环境变量设置及一次线上 AI 冒烟测试后，才具备生产发布证据。
