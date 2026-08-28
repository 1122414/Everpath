# Everpath Phase 4 发布验收

- 验收日期：2026-08-29
- 验收分支：`codex/phase-4`
- 前序基线：`390cef2`（Phase 3 发布验收）
- 首次远端核对提交：`b77414391397c207a586a9e35f145b9ded31b961`
- 验收范围：Phase 4「Worldline · 异世」全部 Must Have，以及 Phase 1–3 完整回归
- 本地结论：**通过**
- 托管生产结论：**暂不发布**。远端 Supabase、Vercel 与真实用户长期体验尚未验收。

## 1. 技术、Skill 与插件基线

| 类别 | 已采用方案 |
| --- | --- |
| Web | Next.js 16.3.3、React 19.2.8、TypeScript 5、Tailwind CSS 4 |
| 数据 | Supabase CLI 2.116.0、PostgreSQL migrations、RLS、受控 RPC、pgTAP |
| 规则与校验 | Zod 4.4.3、确定性本地 Worldline 引擎、不可变事件与分支头快照 |
| 测试 | Vitest 4.1.11、Testing Library、Playwright 1.62.1 |
| 本阶段使用的 Skills | `superpowers:brainstorming`、`superpowers:writing-plans`、`superpowers:using-git-worktrees`、`superpowers:executing-plans`、`superpowers:test-driven-development`、`superpowers:verification-before-completion` |
| 插件 | Phase 4 不依赖外部连接器，未安装新的推荐插件 |

发布验收主机使用 Node.js 24.16.0 与 pnpm 11.5.0。Phase 4 没有新增 npm 依赖、外部模型调用、公共分享、Marketplace、货币、战斗或多人系统。

## 2. 工作包与提交

| 工作包 | 提交 | 结果 |
| --- | --- | --- |
| Worldline 设计规格 | `877628c` 规格：确认 Phase 4 世界线设计 | 通过 |
| 文件级实施计划 | `338f553` 计划：制定 Phase 4 实施方案 | 通过 |
| 规则与现实映射契约 | `e17489b` 功能：建立 Worldline 规则与映射契约 | 通过 |
| 状态、事件与分支数据层 | `4e861da` 数据：完成有状态 Worldline 与分支隔离 | 通过 |
| 确定性迁移与比较引擎 | `2b2f1cf` 功能：完成 Worldline 状态迁移与对比引擎 | 通过 |
| 服务端原子流程 | `a3e6807` 功能：完成 Worldline 服务端原子流程 | 通过 |
| 启动与映射审核界面 | `e9d0f7b` 界面：完成 Worldline 启动与映射审核 | 通过 |
| 多轮、分支与对比工作区 | `6457c04` 界面：完成完整 Worldline 多轮与分支体验 | 通过 |
| 浏览器与隐私验收 | `b774143` 测试：完成 Phase 4 世界线浏览器验收 | 通过 |
| 发布验收 | 本提交 | 通过 |

## 3. Must Have 与 Exit Criteria 映射

| 条件 | 主要实现与证据 | 状态 |
| --- | --- | --- |
| 版本化官方与自定义世界规则 | 三个不可变官方模板、七字段严格 Schema、自定义版本、冲突与注入检测 | 通过 |
| Reality → World 映射可审核 | 固定真实 Profile 快照、最多六项映射、确认/编辑/拒绝、至少一项优势与限制 | 通过 |
| 规则真实影响世界 | 教育、技术、超自然、资源、死亡与社会规则共同决定初始状态、选项和迁移 | 通过 |
| 世界线可多轮持续并可重入 | 分支头状态加不可变事件，服务端重新计算，原子提交，重载读取已保存状态 | 通过 |
| 可从关键节点建立独立分支 | 事件结果复制、父分支不改、最多八分支和每分支四十事件 | 通过 |
| 可解释比较而不排名 | 同分支、跨规则、跨快照的规则/映射/结果差异，无赢家、分数、XP 或百分比 | 通过 |
| Real Self 与虚构数据隔离 | Worldline 表单独 RLS；无 Profile/Life/Path 写调用；页面明确“真实档案 · 只读”和“虚构世界状态” | 通过 |
| Lite 与 Phase 1–3 保持兼容 | 无完整世界线时 Lite 直接可用；有完整世界线后作为折叠档案保留；全量浏览器回归通过 | 通过 |
| 全部工程门禁有新鲜记录 | 见第 5 节 | 通过 |

## 4. 核心验收场景

| 编号 | 验收证据 | 状态 |
| --- | --- | --- |
| P4-E2E-01 | 魔法与赛博版本化规则可启动，并在结构化对比中显示规则差异 | 通过 |
| P4-E2E-02 | 真实技能与修正项分别成为已确认优势与限制，来源文字可见 | 通过 |
| P4-E2E-03 | 多轮推进保存状态，重载后轮次、叙事和有效选项保持一致 | 通过 |
| P4-E2E-04 | 409 冲突不改变客户端状态，随后重试成功 | 通过 |
| P4-E2E-05 | 从事件分叉并推进子分支，父分支保持原轮次 | 通过 |
| P4-E2E-06 | 新事实形成新 Profile 快照，两个世界线可按快照和规则解释差异 | 通过 |
| P4-E2E-07 | 自定义规则可保存；指令注入与高级技术/学徒制冲突在启动前阻断 | 通过 |
| P4-SEC-01 | pgTAP 覆盖匿名、跨用户、来源归属、原子并发、不可变事件与账户清理 | 通过 |
| P4-SEC-02 | `/now`、`/life` 与 Digital Self 聚合不读取或展示虚构状态 | 通过 |
| P4-REG-01 | Phase 1–4 共 30 项 Playwright 场景全部通过 | 通过 |

## 5. 新鲜验证结果

| 命令 | 结果 |
| --- | --- |
| `pnpm verify` | 退出码 0；ESLint、Next 类型生成、TypeScript、59 个测试文件 / 205 项测试及 22 条路由生产构建通过 |
| `pnpm exec supabase db reset --local` | 退出码 0；`202608280001` 至 `202608290017` 共 17 个迁移从空库按序应用 |
| 一次性官方 `pg_prove` 容器 | 退出码 0；18 个文件、409 项断言全部通过，Result: PASS |
| 确定性 Worldline 引擎套件 | 退出码 0；规则、映射、状态、迁移和比较共 5 个文件 / 11 项测试通过 |
| `pnpm test:e2e` | 退出码 0；30 项通过、0 失败、0 跳过，约 1.4 分钟 |
| `bash scripts/check-secrets.sh` | 退出码 0；Secret scan passed |
| `git diff --check` | 退出码 0 |
| `git push -u origin codex/phase-4` + `git ls-remote` | 首次核对本地与远端均为 `b77414391397c207a586a9e35f145b9ded31b961` |

Supabase CLI 在当前 macOS Docker Desktop 环境中不能可靠地把新工作树的 `supabase/tests` bind mount 到测试容器，标准测试命令可能返回 `NOTESTS`，不能算通过。本次先完成标准空库 reset，再把同一测试目录复制到一次性官方 `public.ecr.aws/supabase/pg_prove:3.36` 容器，连接同一本地 PostgreSQL 执行；18 个文件和 409 项断言均实际运行。

## 6. 数据、安全与隐私审计

- 模板之外的 Worldline 表全部启用 RLS；匿名用户不能读取私有数据，用户 B 不能读取或操作用户 A 的规则、世界线、映射、分支或事件。
- 客户端推进只提交 `branchId`、`optionId` 和 `expectedSequence`。服务器按已拥有的分支头、规则和映射重新计算迁移；数据库 RPC 加锁并原子校验序列。
- 规则、状态、选项、映射和响应都经过严格 Schema 与长度/数量边界。禁则中的 URL、标记、系统指令、密钥和绕过措辞在保存前拒绝。
- 启动固定一份不可变 Profile 快照与规则快照。后续推进不重新读取当前 Profile、Path 或 Life；任何虚构状态、叙事和关系都只存于 Worldline 私有表。
- 删除 Worldline 只级联删除其虚构子项，不删除真实快照或 Profile 内容。账户删除按所有权级联清理私有 Worldline 数据。
- Phase 4 引擎完全在本地确定性运行，不把 Profile 敏感上下文发送到 OpenAI 或其他外部服务。仓库密钥扫描通过。
- `/now` 中保留的 `WorldlinePreview` 只是既有导航入口，不读取世界线数据；范围扫描没有发现 `/now`、`/life` 或 Digital Self 聚合引用虚构持久化表。

## 7. 视觉、可访问性与范围审计

Playwright 在 1440 × 900 与 390 × 844 下生成完整 Worldline 截图，两张均已人工查看。桌面使用 7/5 双列，移动端使用无横向溢出的单列；真实来源卡为白/绿档案表面，虚构状态使用紫色容器且有文字标签。规则、映射、选择、分支树和比较控件具备可访问名称，键盘焦点可见。

界面没有 HUD、血条、等级、XP、货币、总分、百分比、赢家或人格排名。Phase 4 没有提前实现多人、公共分享、Marketplace、第三方同步、结局或时间线回顾。

## 8. 外部环境与剩余风险

| 项目 | 状态 | 边界 |
| --- | --- | --- |
| 本地应用与数据库 | 就绪 | 静态、单元、数据库、浏览器、隐私和视觉验收均通过 |
| Git 远程 | 就绪 | `codex/phase-4` 已建立并完成首次哈希比对；发布记录提交后再次推送复核 |
| 远端 Supabase | 未验证 | 没有执行托管迁移、生产 RLS、备份、连接池或限流验收 |
| Vercel | 未验证 | 没有部署、域名、环境变量、日志或运行时冒烟证据 |
| 真实外部模型 | 不使用 | Phase 4 只使用本地确定性引擎；未来接入需单独敏感上下文授权与安全验收 |
| 产品效果 | 未验证 | 自动化能证明一致性与边界，不能证明长期叙事质量、心理安全或用户价值 |

Phase 4 的本地 Must Have、数据隔离和回归门禁可以进入代码审查与 Phase 5 开发。当前不能声明生产已发布。
