# Everpath Phase 2 发布验收

- 验收日期：2026-08-28
- 验收分支：`codex/phase-2`
- 验收范围：Phase 2「成长伴行」全部 Must Have，以及 Phase 1 完整回归
- 本地结论：**通过**
- 托管生产结论：**暂不发布**。远端 Supabase、Vercel 与 OpenAI 线上凭据尚未完成配置和冒烟验收。

## 1. 技术与工作流基线

| 类别 | 已采用方案 |
| --- | --- |
| Web | Next.js 16.3.3、React 19.2.8、TypeScript 5、Tailwind CSS 4 |
| 数据 | Supabase 2.116.0、PostgreSQL migrations、RLS、security-invoker/definer RPC、pgTAP |
| AI 与校验 | Zod 4.4.3、OpenAI SDK 7.7.0、严格结构化输出、显式 Fake Provider |
| 测试 | Vitest 4.1.11、Testing Library、Playwright 1.62.1 |
| 本阶段使用的 Skills | `superpowers:brainstorming`、`superpowers:writing-plans`、`superpowers:executing-plans`、`superpowers:test-driven-development`、`superpowers:verification-before-completion`、Figma 使用 Skill |
| 已安装相关插件 | Figma、Codex GitHub；本阶段不需要安装额外推荐插件 |

Phase 2 没有新增 npm 依赖，也没有加入 Digital Self、图数据库、完整课程平台、Marketplace 或 Phase 3 数据结构。

## 2. 工作包与提交

| 工作包 | 提交 | 结果 |
| --- | --- | --- |
| 伴行交互与 AI 行为规格 | `56a52ef` 规格：确认 Phase 2 伴行设计 | 通过 |
| 文件级实施计划 | `6e250bf` 计划：制定 Phase 2 实施方案 | 通过 |
| P2-1 AI 路线规划 2.0 | `e0884b5` 功能：完成 AI 路线规划 2.0 | 通过 |
| P2-2 官方 Path Template 1.0 | `f9efb41` 功能：完成官方 Path 模板 | 通过 |
| P2-3 下一步行动建议 | `09dec60` 功能：完成下一步行动建议 | 通过 |
| P2-4 阶段资源推荐 | `b0ab459` 功能：完成阶段资源推荐 | 通过 |
| P2-5 重复卡点识别 | `b419666` 功能：完成重复卡点识别 | 通过 |
| P2-6 路线调整与版本历史 | `aef3284` 功能：完成路线调整与版本历史 | 通过 |
| P2-7 Path 内嵌伴行 UI | `b3d9ec4` 界面：完成 Path 内嵌伴行体验 | 通过 |
| 发布审计修复 | `9aa9040` 修复：收紧下一步建议足迹上限 | 通过 |
| P2-8 发布验收 | 本提交 | 通过 |

## 3. Must Have 验收映射

| 规格 | 主要实现 | 自动化与运行证据 | 状态 |
| --- | --- | --- | --- |
| 3.1 AI 路线规划 2.0 | Route Plan API、严格 Schema、OpenAI/Fake Provider、可编辑 Draft、`apply_path_route_revision`、不可变版本 | Provider/API/组件测试、`00007_route_planning_rls.sql`、`companion-route-planning.spec.ts` | 通过 |
| 3.2 下一步建议 | 当前阶段与最多五条 Trace 上下文、5–240 分钟输入、1–3 个建议、证据转 Trace | Schema/API/组件测试、`00009_companion_suggestions_rls.sql`、`companion-next-actions.spec.ts` | 通过 |
| 3.3 资源推荐 | `ResourceSearchProvider`、curated catalog、HTTPS/域名/注入/去重过滤、可信原因与用法、失败隔离 | 安全/API/组件测试、`00010_companion_resources_rls.sql`、`companion-resources.spec.ts` | 通过 |
| 3.4 卡点识别与路线调整 | 最多六条 Trace 的确定性规则、至少两条同类证据、before/after 提案、接受/拒绝原子 RPC、版本历史 | 规则/组件/action 测试、`00011_path_adjustments_rls.sql`、`path-adjustments.spec.ts` | 通过 |
| 3.5 Path Template 1.0 | 三类官方模板、来源与版本固定、编辑后原子创建、用户 Path 不随模板静默更新 | 模板组件测试、`00008_path_templates.sql`、`path-templates.spec.ts` | 通过 |

## 4. 核心验收场景

| 编号 | 验收证据 | 状态 |
| --- | --- | --- |
| P2-E2E-01 三类 Path 规划 | 浏览器依次验证吉他“稳定节拍”、编程“问题拆解”、修正拖延“观察启动阻力”；编辑吉他草案后确认并回读版本 1/2 | 通过 |
| P2-E2E-02 45 分钟下一步 | 返回两项当前阶段动作，均显示做什么、为什么、分钟数和适合记录的证据 | 通过 |
| P2-E2E-03 时间差异 | 同一 Path 的 15/45/90 分钟分别返回 1/2/3 项，建议总时长受预算约束 | 通过 |
| P2-E2E-04 资源推荐 | 当前阶段返回两项白名单资源，展示阶段关系、可信推荐原因、建议用法与外链提示 | 通过 |
| P2-E2E-05 搜索失败 | 模拟资源 API 503 后出现明确错误和重试按钮；下一步与 Trace 仍可操作 | 通过 |
| P2-E2E-06 重复卡点 | 一条难度足迹不触发；第二条同类足迹触发中性说明、不确定性和精确证据 | 通过 |
| P2-E2E-07 接受调整 | 接受新提案后路线由两阶段变为三阶段，旧/新版本、理由和证据关系保留 | 通过 |
| P2-E2E-08 拒绝调整 | 拒绝后正式路线仍为两阶段，历史显示“已拒绝 · 路线未改变” | 通过 |
| P2-SEC-01 最小数据访问 | API 先鉴权再加载 owned Path；路线规划最多六条、下一步最多五条 Trace；搜索只收阶段查询；122 条 Phase 2 pgTAP 覆盖匿名、用户 A/B 与跨关系写入 | 通过 |
| P2-REG-01 Phase 1 回归 | 原 15 项 E2E 全部保留并通过；不使用伴行时，创建、记录、进境、Home、Life、Worldline 均正常 | 通过 |

## 5. Phase Exit Criteria

| 条件 | 证据 | 状态 |
| --- | --- | --- |
| 至少三类 Path 生成不同结构的个性化路线 | 三类 Fake Provider 分支、Provider 单测与三领域 E2E | 通过 |
| 下一步与当前阶段、真实 Trace、可用时间相关 | 服务端 owned context、reference index 回映、15/45/90 分钟 E2E、建议转真实 Trace | 通过 |
| 资源包含阶段关联、原因和使用方式 | 可信字段生成、白名单过滤、资源 E2E | 通过 |
| 至少一种持续卡点可解释且有证据 | difficulty 类别两条证据门槛、单条反例、关联 Trace UI 与测试 | 通过 |
| 正式路线调整由用户确认并保留历史 | Draft/Proposal/Path 三层分离；拒绝和接受数据库及 E2E | 通过 |
| 完全不使用伴行时 Phase 1 正常 | 15 项原始 Phase 1 E2E 全部通过 | 通过 |
| 全部工程门禁有新鲜通过记录 | 见第 6 节 | 通过 |

## 6. 新鲜验证结果

发布审计先从零 reset 数据库并完成 pgTAP，随后发现并修复“下一步建议错误复用六条 Trace 上限”：Schema/API 测试先观察到 RED，再收紧为设计规定的五条。该修复不涉及 migration；最终静态门禁、122 项测试、生产构建和 22 项 E2E 均在修复提交 `9aa9040` 后重跑。

| 命令 | 结果 |
| --- | --- |
| `pnpm lint` | 退出码 0；无 warning/error |
| `pnpm typecheck` | 退出码 0；Next 类型生成与 `tsc --noEmit` 通过 |
| `pnpm test` | 退出码 0；32 个测试文件、122 项测试全部通过 |
| `pnpm build` | 退出码 0；Next.js 生产构建、类型检查和 18 条路由生成通过 |
| `bash scripts/check-secrets.sh` | 退出码 0；Secret scan passed |
| `git diff --check` | 退出码 0 |
| `pnpm exec supabase db reset --local` | 退出码 0；`202608280001` 至 `202608280011` 共 11 个迁移按序应用 |
| `pnpm exec supabase test db` | 退出码 0；12 个文件、208 项数据库断言通过 |
| `pnpm test:e2e` | 退出码 0；22 项通过、0 失败、0 跳过，1.1 分钟 |
| Phase 2 核心 E2E 集合 | 7 项通过；路线规划、下一步、资源、调整、模板、桌面与移动伴行工作台全部覆盖 |

数据库 208 项断言中，Phase 2 的 5 个文件包含 122 项：路线规划 25、模板 24、下一步 21、资源 18、调整 34。Playwright 固定一个 worker，以避免共享本地 Next.js/Supabase 产生非确定性并发干扰。

## 7. 数据库、安全与隐私审计

- `path_planning_contexts`、`path_route_versions`、`companion_suggestion_sessions`、`companion_resource_recommendations`、`path_adjustment_proposals` 与证据关系均按当前用户实行 RLS；官方模板是只读公共目录。
- pgTAP 覆盖匿名访问、用户 A 自有访问、用户 A 对用户 B 的拒绝、跨 Path/Stage/Trace 关系拒绝、删除级联、无效输入回滚和并发过期提案。
- 路线确认和调整接受均在数据库事务中锁定 Path；失败不会留下部分阶段或虚假版本。拒绝只改变提案状态。
- AI API 只接收 `pathId` 与当前能力必要输入；服务端加载单条 owned Path 和当前 active stage，路线规划最多传六条、下一步最多传五条 Trace。下一步引用索引会映射回真实 owned Trace ID。
- 未确认路线 Draft 不入库；建议记录不等同完成记录；用户只有主动保存后才产生 Trace。
- 搜索只获得 Path 类型、当前阶段标题/说明和资源类别，不获得 Profile、其他 Path、Cookie、Token 或内部提示。
- 资源只接受 HTTPS 和配置域名，去除 fragment 并去重，拒绝认证信息、明显提示注入与不匹配类别。
- 数据库存储资源 URL、标题、Provider、阶段关系、可信原因、可信用法与时间，不存网页正文或 raw excerpt。
- Phase 2 私有表对 Path/User 使用级联删除；删除 Path 会删除规划上下文、建议会话、资源元数据、调整提案与路线版本。

## 8. AI、搜索与失败边界

- Route Plan 与 Next Actions 均使用 strict Zod Schema；额外字段、错误顺序、超时、不可用 Provider、无效引用与超预算输出都有失败测试。
- Fake Provider 明确用于本地测试；生产配置仍拒绝 Fake。真实 OpenAI 输出质量、延迟、费用与限流尚未验证。
- Curated provider 使用少量官方来源：musictheory.net、MDN、web.dev、W3C WAI 与西澳政府 CCI。外链仍属于不可信外部内容，UI 明确提示会离开 Everpath。
- 资源失败只影响资源卡片；Path、Trace、进境、路线规划与下一步建议保持可用。
- 目前没有托管 Web Search Provider；“本地 curated provider 可用”不能解释为“线上搜索基础设施已就绪”。

## 9. 视觉与无障碍验收

`phase2-companion-responsive.spec.ts` 在 1440 × 900 和 390 × 844 下生成 Path Detail 全页截图，并在同一次运行中验证成功与资源失败状态。最终两张截图均已人工查看。

- Path header、完整路线和当前阶段先于伴行工作台，伴行没有成为一级导航。
- 桌面工作台为 7/5 双栏；下一步行动位于 7 列主区，资源与重新规划位于 5 列辅助区。
- 390px 为单列，卡片、表单、行动结果和外链没有横向溢出。
- 所有可见链接、按钮、输入、选择器和文本域具有可访问名称。
- 资源错误包含 `role=alert` 文本与“重新推荐”按钮，不只依靠红色。
- 键盘能聚焦重试按钮，并出现可见 focus ring。
- `prefers-reduced-motion: reduce` 下交互 transition 时长不超过 0.001 秒。
- 页面没有百分比、XP、经验值、升级、连续打卡、自动推进或自动进境文案。
- 加载状态使用 heading + `role=status`，错误状态使用 heading + `role=alert` + 重试按钮。

截图左侧的黑色 “N” 是 Next.js 开发模式指示器，不属于生产产品 UI。

## 10. 范围审计

已实现内容仅对应 3.1–3.5 Must Have。仓库未出现阶段总结、阶段复盘、学习计划视图、资源收藏、资源评分，也未加入 Digital Self、Profile 历史、人生知识图谱、完整 Worldline、Marketplace、第三方同步、自动晋级、课程视频或教师市场。

模板是可编辑起点，不是课程；伴行入口只存在于 Path Detail；原主导航仍为此刻、路径、人生和世界线。

## 11. 外部服务、Skill 与插件状态

| 项目 | 状态 | 已验证事实 / 阻塞 |
| --- | --- | --- |
| 本地 Node/pnpm | 就绪 | lint、typecheck、122 项测试与生产构建通过 |
| 本地 Supabase | 就绪 | 11 个迁移从零应用；Auth/PostgreSQL/RLS 与 208 项断言通过 |
| 远端 Supabase | 未就绪 | 没有本地 project-ref，未配置或验收远端迁移、RLS、备份与限流 |
| OpenAI Provider 代码 | 合约就绪 | SDK、结构化 Schema、超时和错误映射有自动化测试 |
| OpenAI 线上调用 | 未就绪 | `.env.local` 没有 `OPENAI_API_KEY`；E2E 使用显式 Fake Provider |
| Curated Resource Provider | 本地就绪 | 白名单、安全过滤、持久化与失败恢复均通过；不等同 hosted search |
| Figma 插件 | 已安装，受限 | 既有 Foundations 文件可用；Starter MCP 调用额度阻止本阶段继续回读 |
| Vercel CLI / 项目 | 未就绪 | CLI 54.20.1 存在，但无凭据并进入登录流程；项目未 link、未部署 |
| Git SSH | 已配置 | `origin` 指向 `git@github.com:1122414/Everpath.git`；本阶段没有执行远端发布 |
| Codex GitHub 插件 | 已安装 | 既有插件通道可用；不替代本机 CLI 登录 |
| 本机 `gh` CLI | 未就绪 | 默认账号存在，但 Token 无效，需要账号所有者重新登录 |
| Phase 2 Skills | 已安装并使用 | Brainstorm、计划、执行、TDD、完成前验证与 Figma Skill 均来自本地目录 |
| 额外推荐插件 | 不需要 | 本地实现和验收不依赖 Airtable、Asana、Cloudflare、Canva 等额外插件 |

## 12. 剩余风险与决定

### 已知风险

- 尚无真实 OpenAI 冒烟测试；模型质量、延迟、限流和费用仍是上线前阻断项。
- 尚无远端 Supabase 与 Vercel 环境；生产迁移、RLS、环境变量、HTTPS、备份和托管运行时未验证。
- Curated catalog 的外部 URL 会随第三方网站变化，需要上线后的定期链接健康检查。
- Figma Starter MCP 额度阻止本阶段的远端设计截图回读；产品 UI 改用本地 Playwright 截图完成验收。
- 本机 `gh` CLI Token 无效，不能据此声明 GitHub CLI 发布链路就绪。
- 自动化证明建议可以生成、接受并转成 Trace，但“真实使用中是否帮助用户行动”仍需实际用户研究；因此本验收不自动启动 Phase 3。

### 决定

Phase 2 的本地 Must Have、隐私边界、数据库原子性、响应式界面与 Phase 1 回归均通过，可以进入代码审查和托管环境接入。当前不能声明生产已发布或外部环境完全准备；完成远端 Supabase、Vercel、OpenAI live key 与一次线上端到端冒烟后，才具备生产发布证据。
