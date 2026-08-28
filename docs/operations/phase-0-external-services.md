# Phase 0 外部服务就绪记录

- 核验时间：2026-08-28 17:55:16 CST
- 核验工作树：`codex/phase-0-phase-1`
- 状态定义：`ready` 表示已实际验证可用；`code-first fallback active` 表示本地实现可继续开发但线上服务尚未接通；`blocked by user-owned account action` 表示必须由账号所有者完成登录或提供凭据。

## 状态总览

| 服务 / 通道 | 状态 | 已验证事实 | 下一步 |
| --- | --- | --- | --- |
| Figma 文件与写入 | `ready` | 已创建 `Everpath Foundations`，并实际写入 Foundations | 待 Starter 套餐 MCP 调用额度恢复后补做截图回读 |
| Vercel 登录与项目链接 | `blocked by user-owned account action` | CLI 已安装，但没有可用登录凭据，项目未链接 | 账号所有者执行 `vercel login`，再执行 `vercel link` |
| Git SSH 远端 | `ready` | `origin` 可通过 SSH 访问；远端仓库当前无分支 | 首次发布时推送已审核的分支 |
| 本机 GitHub CLI | `blocked by user-owned account action` | `gh` 当前账号 Token 无效 | 账号所有者执行 `gh auth login -h github.com` |
| Codex GitHub 插件 | `ready` | 插件可识别账号和 `1122414/Everpath`，并返回 push 权限 | 无 |
| Supabase 本地环境 | `ready` | Colima Docker 运行，Supabase 核心容器已启动，数据库测试通过 | Phase 1 继续使用本地实例 |
| OpenAI 线上调用 | `code-first fallback active` | OpenAI Provider、结构化输出与 Fake Provider 已实现；未配置 API Key | 账号所有者后续在本机设置 `OPENAI_API_KEY` 后执行一次线上冒烟测试 |

## Figma

- 连接身份：Figma 插件已连接；当前团队为 Starter，席位为 View。本文不记录账号邮箱。
- 文件：[`Everpath Foundations`](https://www.figma.com/design/F4LMUSRRxffM2KLvc0UcvB)
- 文件 Key：`F4LMUSRRxffM2KLvc0UcvB`
- 实际写入结果：
  - 页面：`Cover`、`Foundations`
  - 变量集合：`Primitives` 25、`Color` 19、`Spacing` 12、`Radius` 3、`Typography` 14
  - 样式：7 个文本样式、3 个阴影样式
  - Foundations 文档画板：1440 × 2640，包含 Color、Typography、Spacing、Radius & Elevation 四个区块
- 结构回读：成功，页面、变量、样式和区块数量均与代码令牌一致。
- 未完成的可视回读：`get_screenshot` 返回 Starter 套餐 MCP 调用上限。该限制不影响已经完成的文件写入；额度恢复后应对节点 `4:3` 补做截图检查。
- 本地状态账本：`/private/tmp/design-system-state-everpath-phase0.json`，不进入 Git。

## Vercel

- CLI 版本：54.20.1。
- `vercel whoami`：未找到现有凭据并进入设备登录流程，因此已中止等待；未把临时设备码写入仓库。
- `vercel link --yes`：退出码 1，提示未找到现有凭据，随后网络请求失败。
- 结论：Vercel 项目没有链接，仓库中也没有 `.vercel/`。不能把“CLI 已安装”描述为“部署已连接”。
- 恢复步骤：账号所有者执行 `vercel login`；登录成功后在项目根目录执行 `vercel link`，再验证 `vercel whoami` 与预览部署。

## GitHub

### Git SSH 远端

- Git 版本：2.54.0。
- `origin`：`git@github.com:1122414/Everpath.git`。
- `git ls-remote --heads origin`：退出码 0、无输出，表示 SSH 远端可访问且远端当前没有分支。

### 本机 `gh` CLI

- CLI 版本：2.93.0。
- `gh auth status`：退出码 1；当前账号仍被标记为 active，但 Token 无效。
- 此状态只影响依赖本机 `gh` 的操作，不影响已经验证的 SSH Git 通道和 Codex GitHub 插件。

### Codex GitHub 插件

- 已连接账号：`1122414`。
- 仓库查询：找到 `1122414/Everpath`，默认分支为 `main`，当前仓库为空。
- 插件返回权限包含 `admin`、`maintain`、`pull`、`push`、`triage`。

## 安全边界

- 未写入或提交 Figma 邮箱、Vercel 临时设备码、GitHub Token、Supabase 本地密钥或 OpenAI API Key。
- `.vercel/` 已在 `.gitignore` 中，并且当前工作树不存在该目录。
- 外部登录阻塞与本地实现状态分开记录，不能用 Fake Provider、本地 Supabase 或已安装 CLI 冒充线上服务已接通。
