# 2026-08-30 一屏界面改版验收

## 范围

- 此刻：4/8 工作区与 Digital Self 单模块切换。
- 路径：状态筛选、紧凑列表与渐进式管理操作。
- 人生：8/4 时间轴与年份章节。
- 世界线：完整世界线 / 短推演单模式切换，内容区内部滚动。
- 万径：分区选择、Library 主从详情与单模块挂载。

## 新鲜验证结果

| 命令 | 结果 |
| --- | --- |
| `pnpm lint` | 通过，退出码 0 |
| `pnpm typecheck` | 通过，Next route types 与 TypeScript 均无错误 |
| `pnpm test` | 73 个测试文件、236 条测试全部通过 |
| `pnpm build` | 注入本地 Supabase 进程变量后通过，23 个页面完成构建 |
| `pnpm test:e2e` | 使用系统 Chrome 与独立端口完成，35/35 场景通过，耗时 4.4 分钟 |
| `pnpm exec supabase test db` | 使用本机 Supabase binary override 完成，19 个文件、479 条测试全部通过 |
| `bash scripts/check-secrets.sh` | 使用宿主机 ripgrep 执行，密钥扫描通过 |
| `git diff --check` | 通过 |

## 一屏与响应式断言

- 1440 × 900：`/now`、`/paths`、`/life`、`/worldline`、`/platform` 的文档高度不超过视口；长内容只在工作区内部滚动。
- 390 × 844：五个主页面无横向溢出，顶部功能通过移动主导航访问。
- 每个主页面只有一个当前导航项；可见链接、按钮与表单控件均有可访问名称。
- 首页最多展示最近两条变化；Digital Self、世界线与万径均只挂载当前选择的模块。

## 本地测试数据清理

为恢复数据库测试的种子基线，验收后删除了 244 个 `@example.com` 合成测试账号、36 条对应关联证据，以及 10 条 `phase5-community-*` 合成社区版本。真实域名账号和官方 / 专业种子版本未修改。
