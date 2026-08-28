# Everpath Phase 3 发布验收

- 验收日期：2026-08-29
- 验收分支：`codex/phase-3`
- 前序基线：`e4e9614`（Phase 2 发布验收）
- 首次远端核对提交：`4653e160d65a1713f4feab2cd1ef4b80aee51d40`
- 验收范围：Phase 3「成我 · Digital Self」全部 Must Have，以及 Phase 1 / 2 完整浏览器回归
- 本地结论：**通过**
- 托管生产结论：**暂不发布**。远端 Supabase、Vercel 与真实敏感上下文授权没有完成验收。

## 1. 技术、Skill 与插件基线

| 类别 | 已采用方案 |
| --- | --- |
| Web | Next.js 16.3.3、React 19.2.8、TypeScript 5、Tailwind CSS 4 |
| 数据 | Supabase CLI 2.116.0、PostgreSQL migrations、RLS、受控 RPC、pgTAP |
| AI 与校验 | Zod 4.4.3、OpenAI SDK 7.7.0、严格结构化输出、本地 Fake Provider |
| 测试 | Vitest 4.1.11、Testing Library、Playwright 1.62.1 |
| 本阶段使用的 Skills | `superpowers:executing-plans`、`superpowers:test-driven-development`、`superpowers:verification-before-completion` |
| 插件 | 沿用已安装的本地工具；Phase 3 不依赖额外推荐插件，因此未新增安装 |

发布验收主机使用 Node.js 24.16.0 与 pnpm 11.5.0。Phase 3 没有新增 npm 依赖、图数据库、向量数据库或外部数据同步。

## 2. 工作包与提交

| 工作包 | 提交 | 结果 |
| --- | --- | --- |
| 前序上下文边界修复 | `ef0a04c` 修复：同步下一步建议的足迹上下文边界 | 通过 |
| Digital Self 设计规格 | `286b0b1` 规格：确认 Phase 3 数字自我设计 | 通过 |
| 文件级实施计划 | `8a48a21` 计划：制定 Phase 3 实施方案 | 通过 |
| 模型回归类型修复 | `5287cbe` 修复：补全模型回归测试类型导入 | 通过 |
| Phase 3 前置基线 | `c28e4d8` 验证：确认 Phase 3 前置基线 | 通过 |
| 可审阅 Profile | `46c0d80` 功能：完成可审阅的数字自我档案 | 通过 |
| Profile 历史与比较 | `a090e6d` 功能：完成档案历史与时期比较 | 通过 |
| 信念版本历史 | `9c251f1` 功能：完成信念版本历史 | 通过 |
| Life Relation 1.0 | `66f94eb` 功能：完成人生关系 1.0 | 通过 |
| 有证据问答 | `a998552` 功能：完成有证据的数字自我问答 | 通过 |
| `/now` 整合体验 | `4653e16` 界面：完成数字自我整合体验 | 通过 |
| 发布验收 | 本提交 | 通过 |

## 3. Must Have 与 Exit Criteria 映射

| 条件 | 主要实现与证据 | 状态 |
| --- | --- | --- |
| Home 形成来源明确的“此刻的我” | 十类 Profile Item、三类事实边界、来源与审阅 RPC、`ProfileSection`、Profile E2E | 通过 |
| 至少两个历史 Profile 时间点 | 不可变 `profile_snapshots`、基线与变更快照、历史选择器、数据库与 E2E | 通过 |
| 结构化现在 vs 过去 | 新增、变化、结束、保持四类纯函数比较与 UI；序列化断言禁止分数 | 通过 |
| 信念旧版本和来源可追溯 | Topic、追加式 Version、来源、合并建议确认与历史 UI | 通过 |
| AI 回答引用真实记录且不泛化 | owned context、严格来源索引、引用回映、冲突 / 不足 / 诊断边界与固定评测 | 通过 |
| Life Relation 主要边有依据 | 六类节点、五类关系、来源强制、确认 / 拒绝 / 纠正历史与文本视图 | 通过 |
| 用户事实、证据推断、不确定推断边界 | Schema、两项证据门槛、来源标签、待核对状态、不可覆盖的审阅记录 | 通过 |
| 全部工程门禁有新鲜记录 | 见第 5 节 | 通过 |

## 4. 核心验收场景

| 编号 | 验收证据 | 状态 |
| --- | --- | --- |
| P3-E2E-01 | 添加并查看用户事实，显示分类与真实来源 | 通过 |
| P3-E2E-02 | 基线和变更快照可读，结构化比较不出现分数 | 通过 |
| P3-E2E-03 | 信念记录形成主题版本，旧内容和来源保留 | 通过 |
| P3-E2E-04 | 本地 Fake Provider 生成有依据的文字关系，关系可核对 | 通过 |
| P3-E2E-05 | “表达怎么变化”回答引用并可打开真实记录 | 通过 |
| P3-E2E-06 | 390px 无横向溢出、键盘焦点可见；1440px 布局人工核对 | 通过 |
| P3-AI-01–03 | 4 项固定评测覆盖有证据、冲突、不足与诊断边界 | 通过 |
| P3-SEC-01 | 161 项 Phase 3 pgTAP 覆盖匿名、用户 A/B、跨来源和不可变历史 | 通过 |
| P3-REG-01 | 原有 22 项 Phase 1 / 2 Playwright 场景全部通过 | 通过 |

## 5. 新鲜验证结果

| 命令 | 结果 |
| --- | --- |
| `pnpm verify` | 退出码 0；ESLint、Next 类型生成、TypeScript、50 个测试文件 / 181 项测试及 21 条路由生产构建通过 |
| `pnpm exec supabase db reset --local` | 退出码 0；`202608280001` 至 `202608290016` 共 16 个迁移从空库按序应用 |
| 一次性官方 `pg_prove` 容器 | 退出码 0；17 个文件、369 项断言全部通过，Result: PASS |
| `pnpm test src/features/digital-self/grounded-evaluation.test.ts` | 退出码 0；1 个文件、4 项固定评测通过 |
| `pnpm test:e2e` | 退出码 0；27 项通过、0 失败、0 跳过，约 1.2 分钟 |
| `bash scripts/check-secrets.sh` | 退出码 0；Secret scan passed |
| `git diff --check` | 退出码 0 |
| `git push -u origin codex/phase-3` + `git ls-remote` | 首次核对本地与远端均为 `4653e160d65a1713f4feab2cd1ef4b80aee51d40` |

Supabase CLI 在当前 macOS Docker Desktop 环境中仍不能把新工作树的 `supabase/tests` bind mount 到测试容器；标准命令会得到 `NOTESTS`，不能算通过。本次验收先完成标准空库 reset，再将同一目录复制到一次性官方 `public.ecr.aws/supabase/pg_prove:3.36` 容器，连接同一本地 PostgreSQL 执行。实际结果为 17 个文件、369 项断言，其中 Phase 3 新增 5 个文件、161 项断言。

## 6. 数据、安全与隐私审计

- Phase 3 的 Profile Item、来源、审阅、快照、信念、关系和答案表全部启用 RLS；匿名用户无读取权，用户 B 不能读取或修改用户 A 的内容。
- 写入快照、Profile 推断、信念版本、关系审阅和回答引用的 RPC 使用 `auth.uid()`、固定 `search_path`、显式所有权校验；需要并发保护的审阅和版本追加使用行锁或期望版本。
- 历史快照与信念版本只追加；纠正创建替代条目或新版本，不改写旧内容。拒绝关系和推断不会删除原始记录或端点。
- 来源删除后不在 Phase 3 表缓存原始正文；来源可用性被标记，答案和审阅历史仍保持可解释。账户删除按所有权级联清理私有数据。
- 问答每类证据最多五条、合计最多十六条；客户端只发送问题，服务器鉴权后检索当前用户数据。引用索引在严格 Schema 验证后映射回 owned source。
- API 将数据库、Provider 和解析异常映射为有限错误码与中性文案，不返回 SQL、堆栈、Token 或私有上下文；15 秒超时和无效输出都有回归测试。
- Profile、关系和问答的真实 OpenAI 路径在读取私有上下文前返回 `SENSITIVE_CONTEXT_DISABLED`。即使存在 `OPENAI_API_KEY`，没有单独敏感数据授权也不会发起外部请求。
- 本地 Fake Provider 只在显式本地测试配置中启用，生产配置拒绝 Fake。固定评测不能替代真实模型的质量、延迟、费用与限流验收。
- 仓库密钥扫描通过；命中的 `OPENAI_API_KEY` 与 Supabase secret 名称仅为环境变量引用或测试占位值，没有提交真实凭据。

## 7. 视觉、可访问性与范围审计

Playwright 在 1440 × 900 与 390 × 844 下生成 `/now` 截图；两张均已人工查看。桌面使用清晰的双列层次，移动端为单列且无横向溢出。事实分类同时使用文字、图标与容器样式，控件具备可访问名称，键盘焦点可见。

页面没有雷达图、人格报告、总分、百分比或伪精确“成长值”。Life Relation 使用可读文本列表，没有图画布或图算法。Phase 3 没有提前实现完整 Worldline、Marketplace、SDK、第三方同步或诊断能力。

## 8. 外部环境与剩余风险

| 项目 | 状态 | 边界 |
| --- | --- | --- |
| 本地应用与数据库 | 就绪 | 静态、单元、数据库、浏览器和视觉验收均通过 |
| Git 远程 | 就绪 | `codex/phase-3` 已创建并完成首次哈希比对；发布记录提交后还需最终推送复核 |
| 远端 Supabase | 未验证 | 没有执行托管迁移、生产 RLS、备份、限流或连接策略验收 |
| Vercel | 未验证 | 没有部署、域名、环境变量、日志或运行时冒烟证据 |
| 真实 OpenAI 敏感上下文 | 按设计禁用 | 缺少单独用户授权和安全验收；不能以配置 API key 代替授权 |
| 产品效果 | 未验证 | 自动化证明功能和边界，不能证明长期使用中的心理安全或用户价值 |

Phase 3 的本地 Must Have 与隐私边界可以进入代码审查和 Phase 4 本地开发。当前不能声明生产已发布；托管环境、真实授权流和线上观察性必须另行验收。
