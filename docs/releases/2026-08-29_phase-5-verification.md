# Everpath Phase 5 发布验收

- 验收日期：2026-08-29
- 验收分支：`codex/phase-5`
- 前序基线：`c7167ff3d80bd2a0c5186a9f8502def976d8edee`（Phase 4 发布验收）
- 首次远端核对提交：`ac9db657880354ea399fd9a476bee4b2bb3b1cd9`
- 验收范围：Phase 5 本地平台试点，以及 Phase 1–4 完整回归
- 本地结论：**通过**
- 托管生产结论：**暂不发布**。真实 OAuth、支付、托管数据与长期运营证据不在本地试点内。

## 1. 技术、Skill 与插件基线

| 类别 | 已采用方案 |
| --- | --- |
| Web | Next.js 16.3.3、React 19.2.8、TypeScript 5、Tailwind CSS 4 |
| 数据 | Supabase CLI、PostgreSQL migrations、RLS、受控 RPC、pgTAP |
| 规则与校验 | Zod 4.4.3、不可变 Library 版本、私有派生、最小权限授权与候选确认 |
| 测试 | Vitest 4.1.11、Testing Library、Playwright 1.62.1 |
| 本阶段使用的 Skills | `superpowers:brainstorming`、`superpowers:writing-plans`、`superpowers:using-git-worktrees`、`superpowers:executing-plans`、`superpowers:test-driven-development`、`superpowers:verification-before-completion` |
| 插件 | Phase 5 不依赖外部连接器，未安装新的推荐插件 |

发布验收主机使用 Node.js 24.16.0 与 pnpm 11.5.0。Phase 5 没有修改 `package.json` 或 `pnpm-lock.yaml`，没有新增 npm 依赖、外部模型调用、真实 Provider 连接或支付 SDK。

## 2. 工作包与提交

| 工作包 | 提交 | 结果 |
| --- | --- | --- |
| 平台信任与试点规格 | `f6df6d4` 规格：确认 Phase 5 平台信任与试点边界 | 通过 |
| 文件级实施计划 | `1640d3f` 计划：制定 Phase 5 平台实施方案 | 通过 |
| Phase 1–4 前置基线 | `132bf84` 验证：确认 Phase 5 前置基线 | 通过 |
| 内容与权限契约 | `ca18707` 功能：建立平台内容与最小权限契约 | 通过 |
| 版本、授权与候选数据层 | `fb9b3ba` 数据：完成平台版本、授权与候选隔离 | 通过 |
| Library 与 Creator | `2ac7fcf` 功能：完成 Path Library 与创作者发布 | 通过 |
| Extension 候选流程 | `cb4e4ab` 功能：完成 Extension 候选确认与撤销 | 通过 |
| 平台控制中心 | `2184dbd` 界面：完成万径平台与权限控制中心 | 通过 |
| 浏览器与隐私验收 | `ac9db65` 测试：完成 Phase 5 平台浏览器与隐私验收 | 通过 |
| 发布验收 | 本提交 | 通过 |

## 3. Must Have 与 Exit Criteria 映射

| 条件 | 主要实现与证据 | 状态 |
| --- | --- | --- |
| 有来源、可版本化的 Path Library | 官方、专业与社区来源有明确标签；发布版本不可变；v2 不覆盖 v1 或用户副本 | 通过 |
| Creator 发布与用户独立采用 | 社区发布先预览；版本号原子递增；采用复制到普通私有 Path，并保留来源与个性化重点 | 通过 |
| 免费 Marketplace 与合格评价 | 免费版本可采用；已采用者才能评分；只公开聚合，不暴露采用者身份；付费明确不可用 | 通过 |
| Extension 最小授权与候选确认 | 手动 GitHub 试点只接受获批类型与 Path；先形成候选；确认后才写普通记录；重复导入幂等 | 通过 |
| 候选忽略和授权撤销 | 忽略不写人生记录；撤销后新导入与候选修改被 RPC 拒绝 | 通过 |
| Companion 范围读取与来源 | 授权必须含明确 Path 和数据类型；建议由服务器从获批范围生成并展示来源；不能自动进境或写 Profile | 通过 |
| 审计与控制中心 | 展示授权、建议、确认、撤销等动作；审计只含对象、动作、范围数量和时间，不复制私人正文 | 通过 |
| 核心系统隔离与回归 | 平台模块可独立降级；Paths、Life、Digital Self、Worldline 不依赖平台授权；33 项浏览器回归通过 | 通过 |
| 全部工程门禁有新鲜记录 | 见第 5 节 | 通过 |

## 4. 核心验收场景

| 编号 | 验收证据 | 状态 |
| --- | --- | --- |
| P5-E2E-01 | 采用官方版本，发布社区 v1/v2，采用的 v1 Path 保持原标题与阶段 | 通过 |
| P5-E2E-02 | 免费 listing 可评价；付费 listing 无结账、银行卡或采用者身份入口 | 通过 |
| P5-E2E-03 | 手动 GitHub 活动在确认前不进入核心记录，确认后只出现一条有来源足迹 | 通过 |
| P5-E2E-04 | 相同外部 ID 重复导入不创建第二条记录；另一候选可忽略且保持不落档 | 通过 |
| P5-E2E-05 | Extension 撤销后导入表单消失，核心 Paths 与 Life 继续可用 | 通过 |
| P5-E2E-06 | Companion 只读取一条获批 Path 和关联记录，建议显示 Path、当前阶段与记录数 | 通过 |
| P5-E2E-07 | Companion 撤销后恢复未授权状态，未推进 Path 当前阶段 | 通过 |
| P5-SEC-01 | pgTAP 覆盖匿名/跨用户、派生隔离、候选原子性、撤销、审计最小化与账户清理 | 通过 |
| P5-REG-01 | Phase 1–5 共 33 项 Playwright 场景全部通过 | 通过 |

## 5. 新鲜验证结果

| 命令 | 结果 |
| --- | --- |
| `pnpm verify` | 退出码 0；ESLint、Next 类型生成、TypeScript、70 个测试文件 / 230 项测试及 23 条路由生产构建通过 |
| `pnpm test src/features/platform` | 退出码 0；11 个平台测试文件 / 25 项测试通过 |
| `pnpm exec supabase db reset --local` | 退出码 0；`202608280001` 至 `202608290018` 共 18 个迁移从空库按序应用 |
| 一次性官方 `pg_prove` 容器 | 退出码 0；19 个文件、479 项断言全部通过，Result: PASS |
| `pnpm test:e2e` | 退出码 0；33 项通过、0 失败、0 跳过，约 1.7 分钟 |
| `bash scripts/check-secrets.sh` | 退出码 0；Secret scan passed |
| `git diff --check` | 退出码 0 |
| `git push -u origin codex/phase-5` + `git ls-remote` | 首次核对本地与远端均为 `ac9db657880354ea399fd9a476bee4b2bb3b1cd9` |

Supabase CLI 在当前 macOS Docker Desktop 环境中不能可靠地把新工作树的 `supabase/tests` bind mount 到测试容器。发布门禁先完成标准空库 reset，再把同一测试目录复制到一次性官方 `public.ecr.aws/supabase/pg_prove:3.36` 容器，连接同一本地 PostgreSQL 执行；19 个文件和 479 项断言均实际运行。

## 6. 数据、安全与隐私审计

- 平台私有表全部启用 RLS；匿名用户只能读取发布目录、活动 listing 和安全定义；用户 B 不能读取或操作用户 A 的派生、授权、活动、候选、建议或审计。
- 客户端不直接写平台私有表。服务端动作先做 Zod 校验，再调用空 `search_path` 的 security-definer RPC；RPC 重验登录用户、Path 所有权、类型范围、版本和授权状态。
- Library 浏览和本地适配不读取 Profile、人生记录或其他 Path。采用创建独立 Path/阶段；上游更新没有覆盖入口。
- Extension 不接收令牌、Webhook secret、OAuth 凭据或原始 Provider payload。外部文本与 HTTPS URL 有长度、协议和不安全指令检查；确认前不写核心 `records`。
- Companion 的客户端只提交 grant id，不能提供建议正文。数据库从获批 Path 和可选关联记录生成建议；没有“全部人生档案”授权，也没有 Profile 写、自动进境或外部执行。
- Marketplace 没有支付、税务、退款或结账实现。评分 RPC 要求当前用户已经采用 listing 对应版本；目录查询不返回采用者信息。
- 审计元数据限制为版本 id、类型列表、Path 数量、记录 id、分值等最小字段，不保存 Path/记录正文、外部摘要、Profile 内容或凭据。
- 范围扫描未发现动态代码执行、支付 SDK、直接客户端私有写、全档案授权或新增依赖；仓库密钥扫描通过。

## 7. 视觉、可访问性与范围审计

Playwright 在 1440 × 900 与 390 × 844 下生成完整 `/platform` 截图，两张均已人工查看。桌面目录采用两列卡片，移动端按单列排列；两种尺寸均无横向溢出，键盘焦点可见。来源、版本、价格、候选、授权范围、建议来源与撤销状态均有文字标签。

页面没有动态信息流、排行榜、采用者列表、支付表单、自动进境或 Profile 自动写入。平台是四个核心区域之后的次级“万径”入口；各查询独立降级，核心导航保持可用。

## 8. 外部环境与剩余风险

| 项目 | 状态 | 边界 |
| --- | --- | --- |
| 本地应用与数据库 | 就绪 | 静态、单元、数据库、浏览器、隐私和视觉验收均通过 |
| Git 远程 | 就绪 | `codex/phase-5` 已建立并完成首次哈希比对；发布记录提交后再次推送复核 |
| GitHub 实时连接 | 未实现 | 当前只有无凭据的手动活动适配；OAuth、Webhook、轮询和 Provider 删除同步需单独设计与验收 |
| 支付与商业合规 | 未实现 | 无结账、税务、退款、地区法规或支付 Provider；付费 listing 只能显示不可用 |
| 远端 Supabase | 未验证 | 没有执行托管迁移、备份、连接池、限流或生产 RLS 验收 |
| Vercel | 未验证 | 没有部署、域名、环境变量、日志或运行时冒烟证据 |
| 自动保留清理 | 未实现 | 待确认/已忽略活动有 30 天政策，但本地 Phase 5 不含定时清理任务 |
| 专业资质与长期质量 | 未验证 | 专业创作者认证、内容治理、建议质量与长期用户价值需要真实运营证据 |

Phase 5 的本地 Must Have、最小权限、候选确认、可撤销授权和完整回归门禁可以进入代码审查。当前不能声明 GitHub 实时同步、支付或生产部署已经完成。
