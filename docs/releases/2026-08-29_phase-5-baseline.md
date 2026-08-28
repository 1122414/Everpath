# Everpath Phase 5 前置基线

- 基线日期：2026-08-29
- Phase 5 起点：`c7167ff3d80bd2a0c5186a9f8502def976d8edee`
- 对应分支：`codex/phase-4`
- 远端核对：`refs/heads/codex/phase-4` 与起点哈希一致
- 结论：**Phase 1–4 本地发布门禁通过，可以开始 Phase 5 本地平台试点**

## 继承的发布证据

| 门禁 | Phase 4 最终结果 |
| --- | --- |
| `pnpm verify` | 59 个测试文件 / 205 项测试，lint、类型检查和 22 条路由生产构建通过 |
| 空库迁移 | `202608280001` 至 `202608290017` 共 17 个迁移按序成功 |
| pgTAP | 18 个文件 / 409 项断言，Result: PASS |
| 确定性 Worldline 套件 | 5 个文件 / 11 项测试通过 |
| `pnpm test:e2e` | 30 项通过、0 失败、0 跳过 |
| 密钥扫描 | `Secret scan passed` |
| Git 远端 | 本地与远端均为 `c7167ff3d80bd2a0c5186a9f8502def976d8edee` |

完整命令、数据隔离、响应式截图和剩余托管风险记录见 `docs/releases/2026-08-29_phase-4-verification.md`。

## Phase 5 工作树检查

- `pnpm install --frozen-lockfile` 依照既有锁文件完成，没有修改依赖清单或锁文件。
- `pnpm typecheck` 退出码 0。
- `git diff --check` 退出码 0。
- `.env.local` 被 Git 忽略；没有提交环境值、凭据或本地依赖目录。

Phase 5 必须在发布验收时重新运行全部应用、数据库和浏览器门禁；本记录只证明可靠起点，不替代最终证据。
