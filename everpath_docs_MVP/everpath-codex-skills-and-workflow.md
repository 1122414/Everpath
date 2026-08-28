# 万径 Everpath：Codex Skills / 插件与开发工作流建议

> 目的：这是一份给 Codex Desktop / Coding Agent 的“怎么工作”文档，而不是产品需求文档。
>
> 产品范围以 `everpath-5-phase-roadmap.md` 为准。任何 Skill、插件或工程工具都不能扩大产品范围。

---

# 1. 推荐的总体工作流

Everpath 是一个新产品，推荐固定采用：

```text
产品讨论 / Phase Scope
        ↓
Brainstorm / Design
        ↓
写 Spec
        ↓
Implementation Plan
        ↓
隔离 Worktree
        ↓
TDD 实现
        ↓
UI / Figma 对照
        ↓
Code Review
        ↓
Verification
        ↓
合并
```

原则：**先明确设计，再执行；先写可验收边界，再写代码。**

---

# 2. Superpowers：建议作为 Codex 的主流程 Skill

如果 Codex Desktop 中可以使用 Superpowers，建议将它作为整个项目的默认工程方法。

## 2.1 `brainstorming`

### 何时使用

- 新 Phase
- 新页面 / 新模块
- 改变关键交互
- 新 AI 能力
- 数据模型有结构性变化

### Everpath 中的用途

例如实现 `Phase 1 / Path Detail` 前：

1. 明确用户目的
2. 明确页面职责
3. 明确 Must Have / Out of Scope
4. 比较 2~3 种设计方案
5. 用户确认后再进入实现计划

### 强制规则

不要以“这个功能很简单”为由跳过设计确认。

---

## 2.2 `writing-plans`

### 何时使用

已经有明确 Spec，需要开始多步骤开发时。

### 建议文档目录

```text
docs/
  product/
    everpath-5-phase-roadmap.md
    phase-1-path-mvp-spec.md
  design/
    frontend-guidelines.md
  superpowers/
    specs/
    plans/
```

### 计划粒度

不要写：

> “实现 Path 功能。”

应该拆成可独立测试、独立 Review 的任务，例如：

```text
Task 1: Path schema + repository
Task 2: Create Path flow
Task 3: Path Stage editor
Task 4: Trace creation
Task 5: Progression event
Task 6: Path Detail UI
Task 7: E2E create → record → progress
```

每个 Task 写清：

- Files
- Interfaces
- Failing Test
- Minimal Implementation
- Verification
- Commit

---

## 2.3 `using-git-worktrees`

### 推荐方式

每个独立 feature / plan 使用隔离 worktree，避免 AI Coding 长任务污染主分支。

示例分支：

```text
feat/phase1-path-core
feat/phase1-home
feat/phase1-life-timeline
feat/phase1-worldline-lite
```

不要让多个大型 Agent 同时修改同一个 working tree。

执行前：

- 检查当前是否已经处在 worktree
- 确认 baseline tests 通过
- 再开始实现

---

## 2.4 `test-driven-development`

建议对**业务行为**强制使用 TDD：

```text
RED：先写失败测试
→ 确认因为需求未实现而失败
GREEN：写最小实现
→ 测试通过
REFACTOR：清理代码
```

Everpath 最应该优先测试的不是视觉像素，而是这些业务行为：

- 创建 Path
- 阶段顺序
- 记录 Trace
- 进境事件
- 历史不可被覆盖
- 信念版本
- 记录和 Path 的关联
- Phase 权限边界
- AI 输出 Schema 校验

UI 视觉细节可以使用 Storybook / screenshot / E2E 辅助，不需要把每个 padding 都 TDD。

---

## 2.5 `systematic-debugging`

任何明显 Bug、测试失败、状态错乱，先走系统化定位，不允许 Agent “看到报错就猜着改”。

尤其关注：

- React hydration / Server-Client boundary
- Supabase Auth session
- RLS
- optimistic update
- AI structured output parse
- timezone / timeline ordering
- 并发修改 PathStage 顺序

---

## 2.6 `requesting-code-review` / `receiving-code-review`

建议每个中型 Task 或一组紧密 Task 完成后进行 Review。

Review 优先级：

1. 是否越过当前 Phase 边界
2. 数据是否可能覆盖历史
3. 隐私 / RLS 是否正确
4. 核心状态是否有测试
5. UI 是否复用 Design System
6. 是否出现不必要抽象
7. 是否出现未来 Phase 的预实现

---

## 2.7 `verification-before-completion`

禁止 Agent 用“应该没问题”“看起来完成了”结束任务。

每次声称完成前都要跑新鲜验证：

```bash
# 根据实际 package manager 调整
lint
typecheck
unit tests
integration tests
production build
critical E2E
```

并明确报告：

- 哪些命令实际执行
- exit code
- 失败数量
- 哪些没有执行以及原因

---

## 2.8 `finishing-a-development-branch`

Feature 完成并验证后，再决定：

- 合并
- PR
- 保留 worktree
- 删除分支

不要写完代码直接 push 到 main。

---

# 3. Figma：建议作为 Everpath 的 UI Source of Truth

Everpath 的视觉辨识度很重要，建议 Figma 不只是“画几张图”，而是维护：

- Color / Typography / Spacing Tokens
- 核心组件
- 页面级设计
- 关键状态
- Code Connect（后续）

## 3.1 推荐 Skill 顺序

### 新建 Figma 文件

`figma-create-new-file`

用于第一次创建 Everpath Design 文件。

建议文件结构：

```text
00 Cover
01 Foundations
02 Components
03 Landing
04 App - Home
05 App - Paths
06 App - Path Detail
07 App - Life
08 App - Worldline Lite
99 Archive
```

### 建 Design System

`figma-generate-library` + `figma-use`

先 Tokens，后 Components，再 Page。

**不要直接在页面里散落 hardcoded hex / radius / spacing。**

建议第一阶段只建立最必要组件：

- Button
- IconButton
- NavItem
- Badge / Tag
- PathCard
- StageNode
- RecordCard
- TimelineItem
- SectionHeader
- Dialog / Drawer
- Input / Textarea
- EmptyState
- Skeleton
- Toast

### 生成完整页面

`figma-generate-design` + `figma-use`

适用于：

- Landing
- 此刻 Home
- Paths
- Path Detail
- Life
- Worldline Lite

优先复用已建立的变量与组件，不要在每个页面重新画一套。

### 从 Figma 实现到代码

`figma-design-to-code`

原则：

1. 先读取 Figma Design Context
2. 将返回代码视为参考，不直接无脑复制
3. 复用项目现有 React 组件与 Design Tokens
4. Figma 与代码冲突时，明确决定哪个是 Source of Truth
5. 图片 / icon 使用真实资源，不凭空重绘

### Code Connect

当第一版组件稳定后再引入 `figma-code-connect`。

不要 Phase 1 刚开始就花大量时间做完整 Code Connect。

---

# 4. 推荐的 Figma → Codex 协作方式

## 方案 A：推荐

```text
产品 Spec
↓
Codex 建 Design Tokens / 组件代码
↓
Figma 建同名 Variables / Components
↓
完成核心页面设计
↓
Figma Design Context → Codex 实现
↓
浏览器截图与 Figma 对照
↓
修正
```

优点：设计和代码都不会成为孤岛。

## 方案 B：快速 MVP

```text
Figma 只做 Foundations + 3 个关键页面
↓
Codex 直接实现
↓
运行 Web
↓
再把成熟页面反写 / 对齐 Figma
```

适合想快速看真实产品效果，但需要严格避免设计漂移。

**Everpath 建议 A 与 B 混合：先完整做 Landing + Home + Path Detail，其他页面可以代码先行再回写。**

---

# 5. 建议的外部服务 / 插件

这些不是强制依赖，是否接入以当前 Phase 为准。

## Supabase

最适合 Phase 1：

- PostgreSQL
- Auth
- Row Level Security
- Storage（未来媒体足迹）

建议：**Phase 1 就做好 RLS。** Everpath 保存的是高度私人化数据，不能把权限留到后面补。

## Vercel

适合：

- Next.js Preview Deployment
- 每个 PR 可访问预览
- 快速测试 Landing / App 流程

## Figma

强烈推荐，从 Phase 1 使用。

## Notion

可选，只用于团队产品资料；若 repo 中已有 Markdown 规范，则不要让 Notion 成为另一个事实来源。

---

# 6. AI Coding 的上下文文件建议

建议仓库根目录维护一个 Agent 指南（根据 Codex 支持选择 `AGENTS.md` 等）：

至少告诉 Agent：

```text
项目：万径 Everpath
当前 Phase：Phase 1 立径
产品主线：人生档案为核心，Path 为最强功能
Roadmap：docs/product/everpath-5-phase-roadmap.md
UI：docs/design/frontend-guidelines.md
当前 Spec：docs/superpowers/specs/...
当前 Plan：docs/superpowers/plans/...
```

并写死：

> 未经用户批准不得实现当前 Phase 的 Out of Scope 或后续 Phase 功能。

---

# 7. Phase 1 推荐技术栈

不锁死版本号，使用项目创建时的稳定版本。

```text
Next.js
TypeScript
React
Tailwind CSS
shadcn/ui（基础可访问组件）
Lucide Icons
Supabase / PostgreSQL
Zod（边界与 AI Structured Output）
Vitest / Jest（二选一，跟随项目模板）
Playwright（核心 E2E）
```

### 选择原则

- 优先少依赖
- 不为了“未来可能复杂”提前 Redux / 微前端 / Graph DB
- Server State 与 Local UI State 分清
- AI 输出必须结构化校验
- 重要历史数据使用 append/event 思路，避免直接覆盖

---

# 8. AI 模块设计建议

Phase 1 的 AI 只承担：

1. Path 初始结构生成
2. 记录轻量归类 / 摘要（可选）
3. Worldline Lite 短推演

AI 不承担：

- 自动晋级裁决
- 自动心理分析
- 长期自主修改用户档案
- 自动创建复杂成长计划
- 自动搜索全网资料（Phase 2）

所有 AI 输出使用 Schema，例如：

```ts
PathDraft {
  title
  type
  goal
  stages[] {
    title
    description
    suggestedEvidence[]
  }
}
```

不要让前端直接解析自由文本来生成业务数据。

---

# 9. Codex 每次接任务时的推荐提示模板

```text
你正在开发「万径 Everpath」。

开始前必须阅读：
1. docs/product/everpath-5-phase-roadmap.md
2. docs/design/frontend-guidelines.md
3. 当前 feature spec / implementation plan

当前只允许实现 Phase 1「立径」。
如果需求触及 Phase 2~5 或 Phase 1 Out of Scope，请停止实现并指出越界位置。

工作方式：
- 新功能先使用 brainstorming / 对应设计流程明确方案
- 多步骤功能先写 implementation plan
- 使用隔离 worktree
- 业务行为走 TDD
- 完成前执行 fresh verification
- UI 优先复用现有 Design Tokens 和组件
- 不做未经需求驱动的抽象或重构
```

---

# 10. 推荐优先级

如果只能先把少数 Skill 用熟：

```text
P0  brainstorming
P0  writing-plans
P0  using-git-worktrees
P0  test-driven-development
P0  verification-before-completion
P1  systematic-debugging
P1  requesting/receiving-code-review
P1  figma-generate-library
P1  figma-generate-design
P1  figma-design-to-code
P2  Code Connect
```

**不要为了“使用 Skill”而使用 Skill；但涉及的工作一旦有明确 Skill，就按 Skill 的流程执行。**

