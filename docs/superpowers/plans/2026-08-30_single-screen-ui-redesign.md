# Everpath Single-Screen UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将登录后五个一级页面重构为信息层级清楚、文案克制、桌面 1440×900 首屏可完整理解的一屏工作区，同时保持移动端、业务行为、隐私边界与全部既有入口可用。

**Architecture:** 保留 App Router Server Components 负责认证与取数；只在导航、Digital Self、Path 状态和 Platform 分区等需要即时切换的局部使用 Client Components。桌面页面采用固定职责的 12 列工作区与必要的内部滚动/渐进展开，移动端回落为自然单列文档流。

**Tech Stack:** Next.js 16.3.3 App Router、React 19.2.8、TypeScript 5、Tailwind CSS 4、Lucide React、Vitest、Testing Library、Playwright。

**Spec:** `everpath_docs_MVP/everpath-frontend-ui-guidelines.md`，以及用户于 2026-08-30 明确批准的五张 Everpath 单屏 UI mockup。

## Global Constraints

- 仅调整登录后一级页面与其直接展示组件；不改变数据库、RLS、Server Actions、Route Handlers、AI Provider 或领域模型。
- 桌面验收基准为 `1440 × 900`；关键工作区无需页面级滚动即可理解主任务，超出数据使用局部滚动、标签或折叠展示。
- `390 × 844` 移动端允许自然纵向滚动，必须无横向溢出、保持 44px 左右触控目标与可见焦点。
- 每张卡默认不超过三行说明文字；来源、空分类、审计细节与次级模块使用渐进展开。
- 保留 Ivory、Ink、Everpath Green 与现有语义色；Worldline 只在内容区使用克制 Violet。
- 不增加依赖，不引入第二套 UI 框架，不使用百分比、XP、总等级、连续打卡或伪精确成长值。
- 每个任务遵循 RED → GREEN → REFACTOR；fresh verification 通过后创建一次中文 commit，不 amend、不 squash。

---

### Task 1: App Shell 与「此刻」单屏工作区

**Files:**
- Modify: `src/app/(app)/layout.tsx`
- Modify: `src/app/(app)/now/page.tsx`
- Modify: `src/components/layout/app-nav.tsx`
- Create: `src/components/layout/app-nav-links.tsx`
- Create: `src/components/layout/app-nav-links.test.tsx`
- Modify: `src/features/home/current-self.tsx`
- Modify: `src/features/home/active-paths.tsx`
- Modify: `src/features/home/recent-changes.tsx`
- Modify: `src/features/home/worldline-preview.tsx`
- Modify: `src/features/digital-self/digital-self.tsx`
- Modify: `src/features/digital-self/digital-self.test.tsx`
- Modify: `src/features/digital-self/profile-history.tsx`
- Modify: `src/features/digital-self/profile-history.test.tsx`

**Interfaces:**
- Produces: `AppNavLinks({ items })`，根据 `usePathname()` 为当前一级导航输出 `aria-current="page"`。
- Produces: `DigitalSelf` 标签工作区，默认只显示 `档案历史`，其余四个模块通过语义化按钮切换。
- Consumes: 现有 `DigitalSelfProps`、`HomeProfile`、`HomePath` 与 `RecentChange`，不改变查询返回类型。

- [ ] **Step 1: 写导航与 Digital Self 的失败测试**

```tsx
it("只把当前一级入口标记为当前页", () => {
  mockPathname.mockReturnValue("/paths/example");
  render(<AppNavLinks items={items} />);
  expect(screen.getByRole("link", { name: "路径" })).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "此刻" })).not.toHaveAttribute("aria-current");
});

it("默认聚焦档案历史并按标签切换单一模块", async () => {
  const user = userEvent.setup();
  render(<DigitalSelf {...props} />);
  expect(screen.getByRole("heading", { name: "档案历史" })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "信念版本" })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "信念版本" }));
  expect(screen.getByRole("heading", { name: "信念版本" })).toBeVisible();
  expect(screen.queryByRole("heading", { name: "档案历史" })).not.toBeInTheDocument();
});
```

- [ ] **Step 2: 运行测试并确认 RED**

Run:

```bash
pnpm vitest run src/components/layout/app-nav-links.test.tsx src/features/digital-self/digital-self.test.tsx src/features/digital-self/profile-history.test.tsx
```

Expected: FAIL，因为 `AppNavLinks` 尚不存在，`DigitalSelf` 仍同时渲染五个模块，历史比较仍显示空分类句子。

- [ ] **Step 3: 实现最小导航和标签工作区**

```tsx
"use client";

export function AppNavLinks({ items }: { items: Array<{ href: string; label: string }> }) {
  const pathname = usePathname();
  return items.map((item) => {
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    return <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined}>{item.label}</Link>;
  });
}
```

`DigitalSelf` 使用受控本地标签，只渲染当前模块；`ProfileHistory` 将 `新增/变化/结束/保持` 改为一行摘要，只默认展开新增与真实变化，结束与保持使用 `<details>`，不再输出四次“这个时期没有此类变化”。

- [ ] **Step 4: 完成桌面 4/8 布局与移动回落**

`/now` 在 `lg` 使用左侧此刻摘要、Path、最近变化与 Worldline 快捷入口，右侧只显示一个 Digital Self 模块；组件默认截取 2 条摘要并保留“查看全部”入口。移动端取消固定高度和局部滚动。

- [ ] **Step 5: 验证 GREEN 与阶段验证**

Run:

```bash
pnpm vitest run src/components/layout/app-nav-links.test.tsx src/features/digital-self/digital-self.test.tsx src/features/digital-self/profile-history.test.tsx
pnpm lint
pnpm typecheck
```

Expected: targeted tests、lint、typecheck 全部 PASS。

- [ ] **Step 6: 提交**

```bash
git add src/app/'(app)'/layout.tsx src/app/'(app)'/now/page.tsx src/components/layout src/features/home src/features/digital-self
git commit -m "界面：重构此刻一屏工作区"
```

### Task 2: 「路径」单屏主从列表

**Files:**
- Modify: `src/app/(app)/paths/page.tsx`
- Modify: `src/features/paths/path-list.tsx`
- Create: `src/features/paths/path-list.test.tsx`
- Modify: `src/features/paths/path-card.tsx`

**Interfaces:**
- Produces: `PathList` 客户端状态筛选，默认 `active`，通过 `button[aria-pressed]` 切换 `active/paused/completed`。
- Consumes: `Path[]` 与既有 `PATH_STATUSES`、`PATH_STATUS_LABELS`；Path 详情链接继续使用 `/paths/[pathId]`。

- [ ] **Step 1: 写状态切换失败测试**

```tsx
it("默认只显示正在走的路径并能切换暂停路径", async () => {
  const user = userEvent.setup();
  render(<PathList paths={[activePath, pausedPath]} />);
  expect(screen.getByRole("link", { name: /打开吉他/ })).toBeVisible();
  expect(screen.queryByRole("link", { name: /打开职业探索/ })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /暂停 1/ }));
  expect(screen.getByRole("link", { name: /打开职业探索/ })).toBeVisible();
});
```

- [ ] **Step 2: 确认 RED**

Run: `pnpm vitest run src/features/paths/path-list.test.tsx`

Expected: FAIL，因为现有分组全部同时渲染且筛选标题不是按钮。

- [ ] **Step 3: 实现主从结构和紧凑 Path 行**

`PathList` 左侧渲染状态计数与新建入口，右侧只显示当前状态；`PathCard` 改为横向信息行，保留名称、类型、当前阶段、目标短句和“打开”，不新增百分比或领域状态。

- [ ] **Step 4: 验证 GREEN 与阶段验证**

Run:

```bash
pnpm vitest run src/features/paths/path-list.test.tsx src/features/paths/domain.test.ts
pnpm lint
pnpm typecheck
```

- [ ] **Step 5: 提交**

```bash
git add src/app/'(app)'/paths/page.tsx src/features/paths/path-list.tsx src/features/paths/path-list.test.tsx src/features/paths/path-card.tsx
git commit -m "界面：重构路径一屏工作区"
```

### Task 3: 「人生」单屏时间轴

**Files:**
- Modify: `src/app/(app)/life/page.tsx`
- Modify: `src/features/life/timeline.tsx`
- Modify: `src/features/life/timeline-item.tsx`
- Modify: `src/features/life/life.test.tsx`
- Create: `src/features/life/year-chapter.tsx`

**Interfaces:**
- Produces: `YearChapter({ events })`，从当前筛选结果派生月份索引和最近人生阶段，不写入新数据。
- Consumes: `LifeEvent[]`、`LifeFilter` 与 `groupLifeEventsByYear(events, "Asia/Shanghai")`。

- [ ] **Step 1: 写年份章节失败测试**

```tsx
it("从事件派生不重复的月份并显示最近人生阶段", () => {
  render(<YearChapter events={events} />);
  expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["八月", "七月"]);
  expect(screen.getByText("职业探索期")).toBeVisible();
});
```

- [ ] **Step 2: 确认 RED**

Run: `pnpm vitest run src/features/life/life.test.tsx`

Expected: FAIL，因为 `YearChapter` 尚不存在。

- [ ] **Step 3: 实现时间轴 8/4 布局**

桌面左侧时间轴使用限定高度与内部滚动，右侧展示月份索引、最近人生阶段与“回到此刻”；移动端按标题、筛选、时间轴、年份章节顺序自然排列。`TimelineItem` 压缩为日期、单行事件与类型标签。

- [ ] **Step 4: 验证 GREEN 与阶段验证**

Run:

```bash
pnpm vitest run src/features/life/life.test.tsx
pnpm lint
pnpm typecheck
```

- [ ] **Step 5: 提交**

```bash
git add src/app/'(app)'/life/page.tsx src/features/life
git commit -m "界面：重构人生一屏时间轴"
```

### Task 4: 「世界线」单屏选择与现实映射

**Files:**
- Modify: `src/app/(app)/worldline/page.tsx`
- Modify: `src/features/worldline/worldline-workspace.tsx`
- Modify: `src/features/worldline/worldline-start.tsx`
- Modify: `src/features/worldline/worldline-start.test.tsx`
- Modify: `src/features/worldline/worldline-workspace.test.tsx`

**Interfaces:**
- Consumes: `WorldlineWorkspaceData`、`WorldlineTemplate[]`、`ProfileSnapshot[]` 与现有创建/推进 Action。
- Produces: 起始状态左侧世界选择、右侧现实映射预览；现有世界线状态仍保留推进、分支和对比功能，但次级控制进入折叠区或局部滚动。

- [ ] **Step 1: 写单一选中世界失败测试**

```tsx
it("只展开当前选择的世界并保留现实档案只读提示", async () => {
  render(<WorldlineStart templates={templates} customRules={[]} snapshots={[snapshot]} />);
  expect(screen.getByText("魔法文明中的你")).toBeVisible();
  expect(screen.getByText("真实档案 · 只读")).toBeVisible();
  expect(screen.queryByText("赛博都市中的你")).not.toBeInTheDocument();
});
```

- [ ] **Step 2: 确认 RED**

Run:

```bash
pnpm vitest run src/features/worldline/worldline-start.test.tsx src/features/worldline/worldline-workspace.test.tsx
```

Expected: FAIL，因为现有起始流按连续表单堆叠，不提供单一世界预览。

- [ ] **Step 3: 实现一屏起始工作区与现有会话压缩**

保留创建世界线所需的规则、快照和映射确认；预设世界选择与映射预览作为默认视图，自定义规则进入显式展开。现有会话在 7/5 双栏内提供剧情、选择和状态，分支/对比放入次级区域。

- [ ] **Step 4: 验证 GREEN 与阶段验证**

Run:

```bash
pnpm vitest run src/features/worldline/worldline-start.test.tsx src/features/worldline/worldline-workspace.test.tsx src/features/worldline/worldline.test.tsx
pnpm lint
pnpm typecheck
```

- [ ] **Step 5: 提交**

```bash
git add src/app/'(app)'/worldline/page.tsx src/features/worldline
git commit -m "界面：重构世界线一屏工作区"
```

### Task 5: 「万径」单屏平台工作区

**Files:**
- Modify: `src/app/(app)/platform/page.tsx`
- Modify: `src/features/platform/platform-workspace.tsx`
- Create: `src/features/platform/platform-workspace.test.tsx`
- Modify: `src/features/platform/library-panel.tsx`
- Modify: `src/features/platform/library-panel.test.tsx`

**Interfaces:**
- Produces: `PlatformWorkspace` 客户端分区标签，默认 `library`，一次只挂载一个平台模块。
- Produces: `LibraryPanel` 主从预览，选中版本后显示三阶段摘要、适用/不适用条件、适配预览与采用动作。
- Consumes: 既有 `LibraryPlatformData`、`ExtensionPlatformData`、`CompanionPlatformData` 与原 Server Actions。

- [ ] **Step 1: 写平台分区与 Library 选择失败测试**

```tsx
it("默认只显示 Path Library 并能切换 Extension", async () => {
  const user = userEvent.setup();
  render(<PlatformWorkspace {...props} />);
  expect(screen.getByRole("heading", { name: "推荐路径" })).toBeVisible();
  expect(screen.queryByRole("heading", { name: /外部活动/ })).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Extension" }));
  expect(screen.getByRole("heading", { name: /外部活动/ })).toBeVisible();
});
```

- [ ] **Step 2: 确认 RED**

Run:

```bash
pnpm vitest run src/features/platform/platform-workspace.test.tsx src/features/platform/library-panel.test.tsx
```

Expected: FAIL，因为现有 Platform 将全部模块纵向渲染，Library 没有主从选择。

- [ ] **Step 3: 实现平台单模块工作区与 Library 预览**

左栏显示 `Path Library/我的发布/Extension/Companion/权限与审计`；主区只渲染当前模块。Library 中栏为版本列表，右栏为当前版本预览，采用流程继续调用既有 `createAdaptationDraft` 与 `adoptLibraryPathAction`。

- [ ] **Step 4: 验证 GREEN 与阶段验证**

Run:

```bash
pnpm vitest run src/features/platform/platform-workspace.test.tsx src/features/platform/library-panel.test.tsx src/features/platform
pnpm lint
pnpm typecheck
```

- [ ] **Step 5: 提交**

```bash
git add src/app/'(app)'/platform/page.tsx src/features/platform/platform-workspace.tsx src/features/platform/platform-workspace.test.tsx src/features/platform/library-panel.tsx src/features/platform/library-panel.test.tsx
git commit -m "界面：重构万径一屏工作区"
```

### Task 6: 响应式、可访问性与全量验收

**Files:**
- Modify: `src/app/globals.css` only if a shared focus/scrollbar utility is necessary
- Create: `e2e/single-screen-app.spec.ts`
- Create: `docs/releases/2026-08-30_single-screen-ui-verification.md`

**Interfaces:**
- Produces: 五个一级页面 1440×900 与 390×844 的浏览器验收证据。
- Consumes: 现有 `signUp`/测试辅助、真实本地 Supabase 与 App 路由。

- [ ] **Step 1: 写 Playwright 失败验收**

```ts
for (const route of ["/now", "/paths", "/life", "/worldline", "/platform"]) {
  await page.goto(route);
  await expect(page.locator("main")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await expect(page.locator("nav a[aria-current='page']")).toHaveCount(1);
}
```

在 1440×900 记录每页首屏截图，并检查主工作区底边未被裁切；在 390×844 检查无横向溢出、标签可键盘操作、焦点可见。

- [ ] **Step 2: 运行 E2E 并确认 RED**

Run: `pnpm test:e2e --grep "一屏应用"`

Expected: 旧页面或未覆盖的响应式状态不满足新的导航/布局断言。

- [ ] **Step 3: 修复仅由验收暴露的布局问题**

只调整共享 padding、内部滚动高度、断点和 focus 样式；不改变业务数据或弱化断言。

- [ ] **Step 4: 运行完整 fresh verification**

Run:

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm test:e2e
pnpm exec supabase test db
bash scripts/check-secrets.sh
git diff --check
```

Expected: 全部命令 exit 0；验收文档记录实际测试数、耗时与未验证外部环境。

- [ ] **Step 5: 提交**

```bash
git add e2e/single-screen-app.spec.ts docs/releases/2026-08-30_single-screen-ui-verification.md src/app/globals.css
git commit -m "验证：完成一屏界面发布验收"
```

## Plan Self-Review

- Spec coverage: 五个一级页面、桌面一屏、移动回落、短文案、渐进展开、功能保留、可访问性和全量验证分别由 Task 1–6 覆盖。
- Placeholder scan: 无 TBD、TODO、later、未定义接口或“参考其他任务”步骤。
- Type consistency: 所有新组件只消费当前已有的 `Path[]`、`LifeEvent[]`、`DigitalSelfProps`、`WorldlineWorkspaceData` 与 Platform Data 类型；不新增跨任务领域类型。

