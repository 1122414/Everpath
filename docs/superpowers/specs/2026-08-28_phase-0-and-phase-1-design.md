# Everpath Phase 0 + Phase 1 设计规格

**状态：** 待用户实现前审阅  
**目标：** 先建立可重复、可验证、可部署的 Phase 0 工程基线，再完整交付 Phase 1「立径」全部 Must Have。  
**范围依据：** `everpath_docs_MVP/everpath-5-phase-roadmap.md`、`everpath_docs_MVP/everpath-frontend-ui-guidelines.md`、`everpath_docs_MVP/everpath-codex-skills-and-workflow.md`、`everpath_docs_MVP/phases/2026-08-28_phase-1-path-mvp.md`

---

## 1. 已确认决策

1. 使用 Next.js App Router、React、TypeScript 和 pnpm 构建一个 Web First 单体应用。
2. 使用 Tailwind CSS、shadcn/ui 思路的可访问基础组件和 Lucide Icons；不引入第二套 UI 框架。
3. 使用 Supabase PostgreSQL、Auth 和 RLS；本地开发优先使用 Supabase CLI + Docker，预览 / 生产连接托管 Supabase。
4. 使用 Zod 校验表单、服务端输入和 AI Structured Output。
5. 使用 Vitest + Testing Library 做单元 / 组件测试，使用 Playwright 做核心 E2E。
6. 使用 Vercel 作为目标部署平台。
7. Figma 是目标设计事实来源；若当前 View 席位无法写入，则先以代码 Tokens、组件页面和浏览器截图完成设计基线，待权限恢复后同步回 Figma。
8. AI 使用最小 Provider 接口：生产接入 OpenAI，测试使用确定性的 Fake Provider；缺少 AI 凭据时手动创建 Path 仍可用。
9. 每个可独立验收的工作包完成验证后创建一次中文 commit。
10. Phase 1 只实现 Must Have；Should Have 与 Phase 2+ 能力不进入本轮。

## 2. 不采用的方案

### 2.1 只连接云端 Supabase

优点是少安装 Docker；缺点是 RLS、迁移和清理测试数据不够隔离，CI 也更难稳定复现。保留托管 Supabase 作为预览 / 生产，但不替代本地验证基线。

### 2.2 先用 Mock 数据或浏览器存储

可以更快画出页面，但不能证明 Auth、RLS、历史追加、跨用户隔离和真实聚合，无法满足 Phase 1 Exit Criteria，因此不采用。

### 2.3 提前拆分独立后端服务

Phase 1 的负载和边界尚未证明需要多服务。Next.js 服务端边界配合 Supabase 足够，拆分只会增加部署、认证和事务复杂度，因此不采用。

## 3. 系统架构

```text
Browser
  ├─ Landing / Auth / App UI
  ├─ Client Components（仅交互状态）
  └─ Supabase Browser Client（会话刷新）
          │
          ▼
Next.js App Router
  ├─ Server Components（认证读取与首屏数据）
  ├─ Server Actions（表单与业务写入）
  ├─ Route Handlers（AI 请求与明确的 HTTP 边界）
  ├─ Domain Modules（纯业务规则，可单测）
  └─ Supabase Server Client（用户会话，不使用 service role 绕过 RLS）
          │
          ├──────────────► OpenAI Provider
          │                 └─ Zod 校验后返回 Draft / Simulation
          ▼
Supabase PostgreSQL
  ├─ Auth
  ├─ RLS
  ├─ Phase 1 Tables
  └─ 原子进境事务
```

### 3.1 目录边界

计划使用以下职责边界，具体文件将在 Implementation Plan 中列明：

```text
src/app/                 路由、布局、Server Components、Route Handlers
src/components/ui/       无业务语义的可访问基础组件
src/components/layout/   导航、页面壳、全局记录入口
src/features/auth/       登录、注册、Onboarding
src/features/paths/      Path、Stage、Trace、进境
src/features/records/    五类全局记录与 Path 关联
src/features/home/       “此刻的我”聚合与展示
src/features/life/       人生时间轴投影
src/features/ai/         Provider、Schemas、Path Draft
src/features/worldline/  Worldline Lite
src/lib/supabase/        Browser / Server / Middleware 客户端
src/lib/validation/      跨 feature 的边界校验
supabase/migrations/     数据结构、函数和 RLS
tests/                   跨 feature 集成测试与测试工具
e2e/                     Playwright 核心用户流程
```

同一 feature 的读取、写入、Schema、领域规则与测试放在一起；不建立通用 Repository 层或未来 Phase 插件接口。

### 3.2 数据读取与写入

- 页面首屏与 SEO 相关内容优先使用 Server Components。
- 表单写入使用 Server Actions，并在服务端再次执行 Zod 校验。
- AI 调用使用 Route Handlers，统一处理认证、超时、Schema 错误和可恢复响应。
- 浏览器不能获得 Supabase service role key。
- 所有用户数据查询同时依靠 RLS 和服务端所有权上下文；前端过滤不是安全边界。
- 客户端乐观更新只用于可安全回滚的显示状态，进境等历史写入不做无确认乐观提交。

## 4. Phase 0 定义

Phase 0 不实现产品业务能力，只让后续每个 Phase 1 工作包可重复开发、测试和部署。

### P0-1：仓库与运行时基线

- 根目录维护 `AGENTS.md`，固定当前 Phase、源文档、范围和验证命令。
- 建立 `.gitignore`，包含依赖、构建产物、本地环境变量、测试报告、Supabase 临时文件和 `.worktrees/`。
- 固定 Node 与 pnpm 版本，`package.json` 声明 `packageManager` 和 engines。
- 创建隔离 worktree，在 `codex/phase-0-phase-1` 分支执行实现。

通过条件：干净 checkout 能识别正确运行时；worktree 不进入 Git 索引。

### P0-2：Next.js 与依赖基线

- 初始化 TypeScript、App Router、Tailwind 和 ESLint。
- 只安装已确认依赖，不引入 Redux、GraphQL、ORM、图数据库或第二套组件库。
- 建立最小 Landing 占位和受保护 App Layout 骨架；不实现 Phase 1 业务。

通过条件：开发服务器可启动，类型检查、lint 和生产构建通过。

### P0-3：测试与 CI 基线

- 配置 Vitest、Testing Library、Playwright。
- 建立测试环境、路径别名、浏览器测试启动和报告忽略规则。
- CI 固定执行安装、lint、typecheck、unit、build；Supabase / E2E 在运行环境满足时执行。

通过条件：至少一个单元测试和一个页面 smoke E2E 先经历可证明的失败，再通过；CI 配置可解析。

### P0-4：Design Tokens 与基础组件

- 实现 UI 文档指定的 Ivory、Ink、Green、Gold、Violet、Blue、Coral Tokens。
- 实现字体、spacing、radius、shadow、focus 和 reduced-motion 基线。
- 建立 Phase 1 必需的 Button、Input、Textarea、Dialog、Drawer、Tag、Skeleton、Toast 等最小组件。
- 使用 Story 页面或组件陈列页做浏览器截图验收，不建设完整 Storybook。

通过条件：1440px 与 390px 下无横向溢出，键盘 focus 清楚，组件不依赖硬编码页面色值。

### P0-5：Supabase 开发与安全基线

- 安装并配置 Supabase CLI；本地运行依赖 Docker。
- 提供 `.env.example`，只记录变量名和用途；真实密钥不提交。
- 建立 Browser / Server / Middleware 客户端和 Auth 会话刷新骨架。
- 建立迁移、数据库测试和 RLS 测试命令。

通过条件：本地 Supabase 可启动；匿名、用户 A、用户 B 的隔离测试框架可运行；仓库扫描不包含真实密钥。

### P0-6：AI Provider 基线

- 定义最小 `AiProvider` 边界，仅覆盖 Path Draft 与 Worldline Lite 所需能力。
- 提供确定性 Fake Provider 供单测和 E2E 使用。
- OpenAI Provider 在有凭据时启用；输出必须由 Zod 校验。
- 没有凭据时返回可识别的“AI 未配置”状态，不破坏手动 Path 流程。

通过条件：Fake Provider 的有效、超时、无效 Schema、空响应路径均有测试；密钥只在服务端读取。

### P0-7：设计与外部服务基线

- 尝试创建 Everpath Figma 文件并建立 Foundations；如果 View 席位拒绝写入，记录准确错误并使用已批准的代码优先降级。
- 修复 Vercel CLI 登录并链接项目，或明确记录需要用户完成的账号步骤。
- GitHub SSH 作为 Git 推送通道；`gh` CLI Token 单独修复，不与 GitHub 插件连接状态混淆。

通过条件：设计事实来源明确；部署配置不包含密钥；外部阻塞都有可复现证据，不以本地替代物冒充已连接服务。

## 5. Phase 1 信息架构

### 5.1 公开路由

| 路由 | 职责 |
|---|---|
| `/` | Landing，30 秒内解释产品与 CTA |
| `/login` | 登录 |
| `/signup` | 注册 |

### 5.2 受保护路由

| 路由 | 职责 |
|---|---|
| `/onboarding` | 昵称、可选人生阶段、可选“现在的我” |
| `/now` | Home“此刻的我” |
| `/paths` | Active / Paused / Completed Path 列表 |
| `/paths/new` | 手动或 AI 辅助创建 Path |
| `/paths/[pathId]` | Path Detail、Trace、进境与历史 |
| `/life` | 人生 Timeline |
| `/worldline` | Worldline Lite 入口与结果 |

全局记录使用 App Layout 内 Dialog / Mobile Drawer，不新增一级路由。登录后一级导航固定为“此刻、路径、人生、世界线、+记录、Avatar”。

## 6. Phase 1 数据模型

### 6.1 表与职责

| 表 | 职责 |
|---|---|
| `profiles` | 与 `auth.users` 一对一的最小用户档案 |
| `paths` | 名称、类型、目标、状态、当前阶段 |
| `path_stages` | Path 内有序且可编辑的领域阶段 |
| `records` | Trace、Milestone、Belief、Correction、Achievement 的统一追加记录 |
| `record_path_relations` | Record 与 0～N 条 Path 的关联 |
| `progression_events` | 用户确认的进境、理由和发生日期 |
| `progression_event_traces` | 进境与证据 Trace 的关系 |
| `worldline_sessions_lite` | 一次推演、真实引用和虚构结果 |

Phase 1 的五类记录结构相近，使用带 `type` 约束的统一 `records` 表可直接支持全局记录与 Life Timeline，减少五张重复表。Belief 版本和 Correction 状态历史在 Phase 3 前不引入复杂模型；Phase 1 保持每次变化追加一条记录，不覆盖旧记录。

### 6.2 一致性规则

- 所有业务时间使用 `timestamptz` 保存为 UTC，展示时转换为用户时区。
- PathStage 顺序在单条 Path 内唯一且连续；重排通过受控事务完成。
- 进境通过数据库函数原子更新 `paths.current_stage_id` 并插入 `progression_events`。
- 用户不能进境到不属于该 Path 的阶段，也不能引用其他用户的 Trace。
- 记录与 Path 解除关联不删除原始记录。
- Worldline Lite 保存其引用的真实数据摘要 / 标识，与虚构结果分区，不写回 Profile。
- 所有用户表启用 RLS；关系表通过两端所有权验证。

## 7. 认证设计

Phase 1 采用邮箱 + 密码注册登录，便于本地与 E2E 稳定验证。注册后进入最小 Onboarding；未完成 Onboarding 的已登录用户不能进入 App 主页面。

- 登录失败使用统一的人性化错误，不暴露账号是否存在的敏感细节。
- Server Components 读取会话并保护受限路由。
- 登出清理浏览器会话并回到 Landing。
- 密码重置不是 Phase 1 Must Have，不作为本轮上线阻塞项；托管环境启用前必须确认 Supabase 默认恢复流程是否满足实际发布要求。

## 8. Phase 1 业务流程

### 8.1 创建 Path

```text
自然语言目标
→ 最多 2～3 个可选澄清输入
→ AI Draft 或手动阶段
→ 用户编辑标题、说明、条件和顺序
→ 确认创建
```

AI Draft 在用户确认前不写正式 Path。AI 失败时保留用户输入，并允许重试或切换手动创建。

### 8.2 足迹与进境

```text
Path Detail
→ 新建 Trace 或选择已有 Trace
→ “我认为可以进境”
→ 填写理由和日期
→ 服务端校验阶段与证据所有权
→ 原子写入进境事件并更新当前阶段
```

用户拥有最终确认权；AI 不调用进境事务。

### 8.3 全局记录与 Life

全局入口先使用自然语言类型“一次进展、一个人生节点、一个新的认识、一个想改变的问题、一项成就”，服务端映射为五类 Record。Life 按 `happened_at` 统一投影 Record 与 Progression Event，并支持规定的轻量过滤。

### 8.4 Home

Home 只聚合当前用户真实数据：Profile、Active Paths、最近进境、最近人生变化和最近记录。空、一条 Path、多条 Path 均使用真实查询结果；不注入 Demo 数据。

### 8.5 Worldline Lite

用户选择预设世界后，服务端只读取最少 Profile、Path 和记录，AI 返回角色方向、映射理由、真实引用与短推演。结果明确区分现实依据和虚构内容；信息不足、AI 未配置、超时和 Schema 失败均可恢复。

## 9. 错误处理与降级

| 情况 | 行为 |
|---|---|
| Supabase 未配置 | 开发启动给出明确配置错误；生产构建不输出密钥 |
| 未登录或会话过期 | 重定向登录并保留安全的返回路径 |
| RLS 拒绝 | 返回通用无权限 / 不存在状态，不泄露其他用户资源 |
| 表单无效 | 服务端返回字段级 Zod 错误，保留用户输入 |
| AI 未配置 | 手动 Path 创建继续可用；AI 入口说明当前不可用 |
| AI 超时 / Schema 错误 | 不写业务数据，保留输入并允许重试 |
| 进境事务冲突 | 不产生半个事件，刷新当前阶段后提示用户重试 |
| Timeline 查询失败 | 显示可重试错误，不以空状态掩盖失败 |

日志不得包含密码、Token、完整人生记录正文或 AI Prompt 中的私人档案。

## 10. 测试策略

### 10.1 单元测试

- Zod Schemas。
- Path 类型、状态和 Stage 顺序规则。
- Record 类型映射。
- Timeline 投影与时区排序。
- AI 输出校验和错误映射。

### 10.2 数据库与集成测试

- 每张用户表的匿名、所有者、其他用户读写矩阵。
- RecordPathRelation 两端所有权。
- 进境事务的阶段归属、证据归属和原子性。
- Home / Life 聚合不跨用户。

### 10.3 组件测试

- 表单字段错误与输入保留。
- Dialog / Drawer 键盘行为。
- Path 阶段非颜色状态提示。
- Loading / Empty / Error 状态。

### 10.4 E2E

1. 注册 → Onboarding → 第一条手动 Path。
2. AI Draft 成功与失败降级。
3. Path Detail → Trace → 进境 → Home / Life 回看。
4. 五类全局记录与 0～N Path 关联。
5. Worldline Lite 成功、信息不足和 AI 失败。
6. 1440px 与 390px 关键视口。
7. 键盘导航、focus、reduced motion 和基本无障碍扫描。

每个业务工作包遵循 RED → GREEN → REFACTOR；配置和生成脚手架使用最小 smoke test 验证，不用无意义断言冒充 TDD。

## 11. 工作包与中文提交边界

每个工作包在提交前运行与风险相称的 fresh verification。计划提交顺序：

| 工作包 | 中文 commit 主题 |
|---|---|
| 设计规格 | `文档：确定 Phase 0 与 Phase 1 架构` |
| P0-1 | `工程：建立仓库与运行时基线` |
| P0-2 | `工程：初始化 Next.js 应用骨架` |
| P0-3 | `测试：建立自动化验证与 CI 基线` |
| P0-4 | `设计：建立 Everpath 设计令牌与基础组件` |
| P0-5 | `工程：建立 Supabase 本地开发与安全基线` |
| P0-6 | `工程：建立 AI Provider 与结构化输出基线` |
| P0-7 | `工程：连接设计与部署外部服务` |
| P1-1 | `功能：完成登录与基础用户档案` |
| P1-2 | `功能：完成 Path 与阶段核心模型` |
| P1-3 | `功能：完成 Path 详情足迹与进境` |
| P1-4 | `功能：完成全局人生记录` |
| P1-5 | `功能：完成此刻的我首页` |
| P1-6 | `功能：完成人生时间轴` |
| P1-7 | `功能：完成 AI 路径草案` |
| P1-8 | `功能：完成 Worldline Lite` |
| P1-9 | `界面：完成 Landing 响应式与关键状态` |
| P1-10 | `验证：完成 Phase 1 发布验收` |

紧密依赖的修复进入当前工作包 commit；跨工作包问题单独使用中文修复 commit，不重写或压缩已有提交。

## 12. 完成门

Phase 0 完成需要：

- 干净 checkout 可安装依赖并运行规定命令。
- lint、typecheck、unit、build、smoke E2E 有可重复结果。
- Supabase 本地环境、迁移和 RLS 测试可运行。
- 设计 Token、基础组件、环境变量模板和 CI 已建立。
- AI Fake Provider 可测；生产 Provider 的凭据边界明确。
- 外部服务已连接，或由外部账号权限造成的阻塞有准确证据且不被误报为完成。

Phase 1 完成严格采用 `everpath_docs_MVP/phases/2026-08-28_phase-1-path-mvp.md` 的 Exit Criteria。最终必须执行 lint、typecheck、全部测试、生产构建、关键 E2E、RLS 矩阵和需求逐项审计；任何未验证项都不能以“应该可用”标记完成。

## 13. 明确不做

- Phase 1 Should Have，除非用户在 Must Have 完成后单独批准。
- Phase 2 伴学、资源搜索和卡点识别。
- Digital Self、人生知识图谱和图数据库。
- Stateful Worldline、自定义世界规则或 Chat RPG。
- 社区、好友、Feed、排行榜、Marketplace、Extension SDK。
- 原生 App、复杂富文本、第三方活动同步。
- 为未来能力预建通用插件系统、微服务、Redux 或复杂事件总线。
