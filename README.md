# Everpath · 万径

> 记录你走过的路，也找到下一条路。

产品方向讨论：[Everpath 整体产品方向：记录变化，看清此刻，找到下一步](docs/2026-09-20_everpath-product-direction.md)（讨论稿，尚非实施范围）。

Everpath 是一个默认私有的人生路径与成长记录应用。用户可以把目标组织成 Path，记录真实经历和认识变化，主动确认进境，并从历史证据中形成可审阅的数字自我。项目还提供有边界的成长 Companion、Worldline 推演，以及带来源、版本和最小权限控制的 Path 平台试点。

## 当前状态

Phase 1–5 的本地 MVP 已完成并通过发布验收：

| 阶段 | 能力 | 状态 |
| --- | --- | --- |
| Phase 1 | 认证、Path、阶段、记录、人生时间轴、Worldline Lite | 已完成 |
| Phase 2 | 路线规划、下一步建议、资源、卡点识别、Path 模板 | 已完成 |
| Phase 3 | 数字自我、档案历史、信念版本、关系与有证据问答 | 已完成 |
| Phase 4 | 版本化 Worldline、现实映射、多轮状态、分支和对比 | 已完成 |
| Phase 5 | Path Library、Creator、免费 Marketplace、Extension、Companion 与权限审计 | 已完成（本地试点） |

最新发布验收记录见 [Phase 5 发布验收](docs/releases/2026-08-29_phase-5-verification.md)。当前默认开发分支为 `main`。

## 主要能力

- **Path 与进境**：建立 2–8 个阶段的成长路径，记录足迹，并由用户依据真实证据确认进境。
- **人生档案**：保存节点、信念、修正和成就，以稳定时间顺序回看真实变化。
- **此刻与数字自我**：从用户事实、记录和 Path 中生成可审阅、可追溯、可比较的个人档案。
- **成长 Companion**：生成路线草案、下一步行动、资源建议和卡点洞察；建议不会自动改变 Path。
- **Worldline**：固定真实档案快照，在版本化规则中进行多轮推演、分支和结构化对比；虚构状态不写回现实档案。
- **万径平台**：浏览有来源的 Library 版本，发布不可变社区版本，独立采用 Path，并以可撤销的最小授权使用 Extension 和专业 Companion。

## 技术栈

| 层级 | 技术 |
| --- | --- |
| Web | Next.js 16、React 19、TypeScript、Tailwind CSS 4 |
| 数据与认证 | Supabase、PostgreSQL 17、RLS、原子 RPC、不可变迁移 |
| 校验与 AI | Zod、OpenAI SDK、开发与 E2E Fake Provider |
| 测试 | Vitest、Testing Library、Playwright、pgTAP |
| 工程 | Node.js 24.16、pnpm 11.5、ESLint、GitHub Actions |

## 本机应用连接远程 Supabase（无需 Docker）

使用 Node.js `24.16.x` 和 pnpm `11.5.x`。远程 Supabase 项目需已应用本仓库的数据库迁移。

在本机 `.env.local` 中配置以下两项；已有文件时仅更新对应值，保留其他配置：

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://<项目 ID>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<该项目的公开 publishable key 或 anon key>
```

变量名沿用 `NEXT_PUBLIC_SUPABASE_ANON_KEY`，也可填写公开 publishable key。不要填写 secret key 或 service role key，不要提交 `.env.local`。

```bash
pnpm install --frozen-lockfile
pnpm dev --hostname 127.0.0.1
```

打开 [http://127.0.0.1:3000](http://127.0.0.1:3000)。修改环境变量后重启开发服务器。应用连接远程服务不要求本机登录 Supabase CLI，也无需执行 `supabase start` 或 `db reset --local`。

数据存储在远程项目中。若远端启用了邮箱验证，先确认注册邮件，再回到本机登录页登录。未配置 AI Provider 时，手动功能仍可用，AI 功能显示不可用。

## 本地启动（含 Docker 后端）

### 前置条件

- Node.js `24.16.x`
- pnpm `11.5.x`
- Docker Desktop、Colima 或其他兼容 Docker Runtime

### 1. 安装依赖

```bash
pnpm install --frozen-lockfile
```

### 2. 启动本地 Supabase

```bash
pnpm exec supabase start
pnpm exec supabase status
```

Supabase API 默认运行在 `http://127.0.0.1:54321`，Studio 默认运行在 `http://127.0.0.1:54323`。

### 3. 配置环境变量

```bash
cp .env.example .env.local
```

把 `pnpm exec supabase status` 输出的本地 anon key 写入 `NEXT_PUBLIC_SUPABASE_ANON_KEY`。不要提交 `.env.local`、API Key 或任何登录凭据。

AI 本地配置（全部 API Key 仅用于服务端）：

- 设置 `AI_PROVIDER=deepseek` 和 `DEEPSEEK_API_KEY`：使用 DeepSeek，默认模型 `deepseek-flash`，可通过 `DEEPSEEK_MODEL` 指定。请求固定发往 `https://api.deepseek.com`，复用现有 SDK 的 Responses 接口与结构化输出校验，无需新增依赖。参见 [DeepSeek 官方兼容说明](https://api-docs.deepseek.com/guides/responses_api/)。
- 设置 `AI_PROVIDER=openai`（或不设置 Provider）和 `OPENAI_API_KEY`：使用 OpenAI；模型可通过 `OPENAI_MODEL` 指定。
- 设置 `AI_PROVIDER=fake`：在开发和 E2E 中使用确定性 Fake Provider。
- 所选服务商没有 Key：认证、Path、记录等手动核心功能仍可用，AI 接口返回不可用状态；不会自动回退到其他服务商。

修改 `.env.local` 后重启 `pnpm dev`。现有远程 Supabase 配置保持不变，连接 DeepSeek 不需要 Docker 或本地数据库。不要把 AI Key 放进 `NEXT_PUBLIC_*` 或提交到 Git。

生产环境禁止使用 Fake Provider。切换服务商不会解除私人档案上下文外发限制；这类 AI 入口仍保持关闭。

### 4. 应用全部数据库迁移

```bash
pnpm exec supabase db reset --local
```

该命令会重建本地数据库并按顺序应用 `supabase/migrations` 中的迁移，请勿对包含所需本地数据的数据库直接执行。

### 5. 启动应用

```bash
pnpm dev
```

打开 [http://localhost:3000](http://localhost:3000)。

## 验证命令

```bash
# ESLint、类型检查、Vitest 与生产构建
pnpm verify

# 全部浏览器场景；测试服务器自动使用 Fake Provider
pnpm test:e2e

# 标准 Supabase/pgTAP 数据库测试
pnpm exec supabase test db

# 密钥扫描
bash scripts/check-secrets.sh
```

Phase 5 发布基线为：70 个 Vitest 文件 / 230 项测试、19 个 pgTAP 文件 / 479 项断言、33 个 Playwright 场景。具体命令、响应式证据和已知环境差异以 `docs/releases` 中的发布记录为准。

## 项目结构

```text
src/app/                  Next.js 页面、布局与 Route Handlers
src/components/           通用 UI、导航和营销组件
src/features/             按业务域组织的功能、查询、动作与测试
src/lib/                  环境、Supabase 客户端和公共工具
supabase/migrations/      顺序化数据库迁移、RLS 与 RPC
supabase/tests/           pgTAP 数据隔离和授权测试
e2e/                      Playwright 端到端与响应式验收
docs/superpowers/specs/   已批准设计规格
docs/superpowers/plans/   文件级实施计划
docs/releases/            各阶段发布验收记录
```

## 数据与安全边界

- 私有数据由 PostgreSQL RLS 和所有权检查保护，前端校验不是授权依据。
- AI 输入使用最小必要上下文；敏感档案能力需要单独允许，Fake Provider 不能进入生产。
- Library 浏览不会读取用户 Profile、人生档案或私人 Path 状态。
- Extension 外部活动必须先成为候选，用户确认后才能写入普通记录；授权可随时撤销。
- Companion 只能读取明确获批的 Path 和数据类型，不能自动进境、写 Profile 或执行外部操作。
- Worldline 的虚构事件、状态与分支和真实人生数据分表隔离。

## 尚未完成的生产能力

当前仓库证明的是本地 MVP 和权限边界，不代表已经上线：

- Vercel 与远端 Supabase 尚未完成生产部署、备份、限流和运行时冒烟。
- GitHub Extension 目前是无凭据的手动活动适配，没有 OAuth、Webhook 或定时同步。
- Marketplace 不包含结账、支付、税务、退款或地区合规；付费项目只显示不可用。
- 待确认活动的自动保留清理、专业创作者认证和长期内容治理仍需后续实现。

外部服务状态见 [Phase 0 外部服务就绪记录](docs/operations/phase-0-external-services.md)。

## 开发约定

开始修改前请阅读 [AGENTS.md](AGENTS.md)。核心要求包括：小而可逆的改动、每个阶段使用中文 commit、验证后再声明完成、禁止提交密钥，以及避免不可逆 Git 操作。
