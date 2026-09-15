# 手写水彩界面落地 Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking. 用户已于 2026-09-15 明确要求直接在 main 改造；不创建 worktree，不推送。

**Goal:** 将用户确认的圆润手写、克制水彩、无书脊单页布局落实为真实可交互的 Everpath 页面，保留现有业务和远程 Supabase 连接。

**Architecture:** 保持 Next.js App Router、Server Components、现有查询与 Server Actions 边界。用共享样式令牌、公共导航和少量展示组件统一界面；只调整必要的页面布局和展示状态，不重写业务模块。

**Tech Stack:** Next.js 16.3.3、React 19、TypeScript、Tailwind CSS 4、现有 Lucide/Radix、pnpm 11.5.0、Vitest、Playwright。

**Spec:** `output/imagegen/2026-09-09-confirmed-handwritten/README.md`、同目录 `reference.png` 和 `01-now.png` 至 `13-landing.png`。用户最后确认的图片优先于旧 UI 指南中的宋体/黑体、卡片和长首页设计。

## Global Constraints

- 不使用 Docker；不修改 `.env.local`、Supabase 项目、迁移、RLS、认证逻辑或 AI Provider。
- 只改现有产品的界面与必要展示交互，不新增 Phase 2～5 能力。当前代码已包含这些模块，保留其入口、数据边界和功能，不按过时的 Phase 0 标记删除它们。
- 所有真实文本、按钮、表单、路径节点使用 HTML/React，不能把生成图片作为整页 UI。
- 无书页中线、折痕、书框和大面积山水；淡暖白纸感、墨色文字、灰绿按钮、少量橙色当前阶段。
- 首页突出一条当前路径，右侧最多三条其他路径；更多内容通过原有页面或明确的展开入口访问，不靠截断隐藏业务。
- 长标题、多阶段、多路径和长记录必须可访问；桌面首屏聚焦，不强行给长表单或正文设置裁切高度。
- 字体须有可核验授权、本地托管并保留许可证。生成图文字不是实际字体文件，不声称像素级复刻；优先评估霞鹜文楷的手写字形，再做浏览器字号和字重对照。
- 现有业务文案和错误提示优先保留；预览图示例数据不能写入生产查询或用户档案。
- 不增加 npm 依赖，不调用远程写入来制造展示数据，不推送或合并分支。
- 180ms 内容淡入、160ms 节点/下划线过渡、220ms 弹层；遵守 prefers-reduced-motion。
- 每个工作包在 fresh verification 通过后创建中文 commit；不 amend、squash、reset 或 force push。

## 视觉契约

| 项目 | 实现约束 |
| --- | --- |
| 页面底色 | 接近参考图的暖白 `#faf8f2`，纹理极淡，不能做泛黄羊皮纸 |
| 文字 | 墨色 `#242723`；次要文字保持 AA 对比度 |
| 强调 | 灰绿主按钮；当前路径节点低饱和橙色；错误仍用既有危险色 |
| 字体 | 圆润自然手写感；大标题 44–64px，页面标题 32–40px，正文 18–20px，辅助文字不小于 14px |
| 容器 | 内容宽度约 1200px；桌面 64–96px 外边距，移动端 20px；开放布局、细分隔线，不叠卡片 |
| 插画 | 每屏最多一个主要水彩物件；生成独立透明素材，非吉他路径不能套用吉他含义 |
| 导航 | 万径 Everpath、此刻、路径、人生、世界线、记录、用户；现有平台入口放次级位置并保留可达性 |
| 状态 | 空、非空、加载、错误、提交中；不能为了静态图一致禁用有效表单动作 |

## Task 1: 字体、公共组件与登录入口

**Files:**
- Modify: `src/app/globals.css`, `src/app/layout.tsx`
- Modify: `src/components/ui/button.tsx`, `src/components/ui/input.tsx`, `src/components/ui/textarea.tsx`
- Modify: `src/app/login/page.tsx`, `src/app/signup/page.tsx`, `src/app/onboarding/page.tsx`
- Create: `src/components/layout/brand.tsx`, `src/components/layout/auth-shell.tsx`
- Create: `public/fonts/` 下选定字体原件及许可证；`public/art/` 下独立水彩素材及来源说明
- Test: `src/components/ui/design-tokens.test.ts`, `src/components/ui/ui-components.test.tsx`, `src/features/auth/auth-form.test.tsx`

**Interfaces:** 保留 Button/Input/Textarea 的 props；新增 `Brand({ href }: { href: string })` 和 `AuthShell({ title, description, children }: { title: string; description: string; children: React.ReactNode })`，只负责展示，不读取会话或提交表单。

- [x] 核验字体来源、授权和大小；使用 imagegen 从确认图衍生独立水彩插画，检查并保存到 public/art，不截取整页文字作为资产。
- [x] 按本地 Next 文档接入字体，使用 CSS 变量统一标题和控件；保持现有危险色、focus 和 reduced-motion 令牌。

```css
body { font-family: var(--font-handwriting), "Kaiti SC", serif; }
button, input, textarea, select { font: inherit; }
```

- [x] 登录/注册去掉白色卡片框，使用顶部品牌和居中窄表单；复用原 AuthForm，不修改 actions、returnTo 或校验。
- [x] 扩展对比度测试，验证新主按钮文字与底色对比；运行现有 UI 与 Auth 测试，检查真实登录页空表单、错误提示、键盘焦点与 390px 布局。
- [x] 执行 `pnpm lint`、`pnpm typecheck`、相关 `pnpm test` 与 `git diff --check` 后提交 `界面：落地手写字体与公共表单风格`。

## Task 2: 导航与此刻首页

**Files:**
- Modify: `src/components/layout/app-nav.tsx`, `src/app/(app)/layout.tsx`, `src/app/(app)/now/page.tsx`
- Modify: `src/features/home/active-paths.tsx`, `src/features/home/current-self.tsx`, `src/features/home/recent-changes.tsx`
- Create: `src/features/home/current-path.tsx`, `src/components/layout/nav-links.tsx`
- Test: `src/features/home/home.test.tsx`, `src/components/layout/nav-links.test.tsx`

**Interfaces:** `CurrentPath({ path }: { path: Path | null })` 消费现有 Path；首页用既有 getPathForCurrentUser 查询补齐目标和阶段。NavLinks 是唯一需要 pathname 的客户端导航子组件，AppNav 的 server action 和 RecordComposer 保持原边界。首页不足以提供目标/完整阶段时使用已有详情查询，不能伪造节点或悄悄扩大聚合公开字段。

- [x] 先添加当前路径为空、链接指向真实 path id、目标与阶段的组件测试；确认 RED，再实现。聚合上限复用现有测试，长标题通过目录浏览器样例检查。

```tsx
render(<CurrentPath path={null} />);
expect(screen.getByRole("link", { name: /建立第一条路径/ }))
  .toHaveAttribute("href", "/paths/new");
```

- [x] 导航用品牌、轻量文字入口与当前项下划线。保留记录、退出和平台访问能力，移动端入口可触达。
- [x] 首页左主路径、右简洁路径目录、底部最近变化；将原 DigitalSelf 放到明确的“查看档案”展开界面，保留其全部子功能和错误状态。
- [x] 初次进入无真实路径时不显示示例吉他、假计数或示例阶段；真实计数从现有查询获得，不把截断列表长度称为全部数量。
- [x] 通过 Home、档案、导航测试；独立组件样例检查桌面有内容、桌面/移动空状态。登录后的真实首页仍待用户会话验证，不把样例截图视为真实账号联调。
- [x] fresh verification 后提交 `界面：完成单屏此刻与轻量导航`。

## Task 3: 路径目录、创建与详情

**Files:**
- Modify: `src/app/(app)/paths/page.tsx`, `src/app/(app)/paths/new/page.tsx`
- Modify: `src/features/paths/path-list.tsx`, `src/features/paths/path-card.tsx`, `src/features/paths/path-detail.tsx`, `src/features/paths/stage-route.tsx`
- Modify: `src/features/paths/path-form.tsx`, `src/features/paths/ai-path-flow.tsx`
- Test: `src/features/paths/ai-path-flow.test.tsx`, `src/features/paths/progression.test.tsx`, `src/features/paths/path-list.test.tsx`

**Interfaces:** 保持 Path、PathStage、所有表单/action props 不变。目录通过列表行展示现有数据，不重写数据库查询或状态定义；详情调用原记录和进境组件。

- [x] 先读现有 PathList 的状态/筛选实现；新增或修改展示交互前覆盖真实链接、状态组、无结果及分页后可达性测试，确认 RED；长标题通过浏览器样例检查。
- [x] 将卡片网格改为开放的图标、名称、当前阶段和箭头列表；若需要新增本地分页，页码必须随过滤结果合法重置，并保留全部条目的可达性。
- [x] 创建页集中展示目标与阶段编辑器；已有模板改为次级展开入口，不删除。
- [x] 详情桌面使用主内容/当前阶段双栏，移动纵向路线。长阶段列表允许滚动或折叠且能完整访问；原伴行功能放次级区域，不删除或新建其业务。
- [x] 确认足迹、进境、草案确认、失败时保留输入等原行为不变；执行路径/伴行组件测试及 typecheck/lint。
- [x] fresh verification 后提交 `界面：完成路径列表与阶段详情改造`。

## Task 4: 人生、世界线、平台、记录与公开首页

**Files:**
- Modify: `src/features/life/timeline.tsx`, `src/features/life/timeline-item.tsx`, `src/app/(app)/life/page.tsx`
- Modify: `src/features/worldline/worldline-workspace.tsx`, `src/app/(app)/worldline/page.tsx`
- Modify: `src/features/platform/platform-workspace.tsx`, `src/app/(app)/platform/page.tsx`
- Modify: `src/features/records/record-composer.tsx`, `src/components/ui/dialog.tsx`, `src/components/ui/drawer.tsx`
- Modify: `src/app/page.tsx`, `src/components/marketing/landing-header.tsx`, `src/components/marketing/landing-sections.tsx`, `src/components/marketing/life-path-visual.tsx`
- Test: 以上 feature 的现有组件测试、`src/components/marketing/landing.test.tsx`, `src/app/page.test.tsx`

**Interfaces:** 时间轴过滤参数、WorldlineWorkspace/PlatformWorkspace 数据契约和 RecordComposer props 全部不变；不把真实世界线推演、平台授权替换为展示用模拟动作。

- [x] 人生用细线时间轴、开放记录行和克制过滤；保留查询失败提示与完整历史可达性。
- [x] 世界线保留所有权限/虚构标识；平台锚点改为分区标签并保留 hash 访问与未提交输入；调整首屏、留白、容器和展开层级；表格、复杂子表单不能裁切或藏掉必要动作。
- [x] 记录弹窗使用纸感表单、自然手写标签，保留关联路径、多类型、错误/提交状态和焦点管理。
- [x] 公开首页按 `13-landing.png` 聚焦 slogan、CTA、标明示例的吉他路线。原能力说明放次级可展开内容，保留锚点和必要产品说明。
- [x] 执行所改组件测试、lint、typecheck；浏览器检查公开页与独立组件样例。无现有登录会话，未读取真实私人页面。
- [x] fresh verification 后提交 `界面：统一人生世界线平台与记录页面`。

## Task 5: 视觉验收与回归

**Files:**
- Create: `docs/releases/2026-09-15_handwritten-ui-verification.md`
- Create: `e2e/handwritten-ui.spec.ts`（只读页面/展示交互；不得对用户远程项目运行创建账号或写入测试）
- Modify: 本计划中复选项与精确验证记录

- [x] 运行 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`、`bash scripts/check-secrets.sh`、`git diff --check`。
- [x] 使用内置浏览器，覆盖 1440×900、390×844、当前窗口及参考原尺寸 2084×1156；未取得用户会话，使用固定组件样例，不创建远程数据。
- [x] 通过内置浏览器执行公开页及展示交互 smoke；新增 Playwright 文件只运行 --list 收集（2 项），未通过另一套浏览器驱动执行。完整数据库 E2E 未运行，不切向用户远程库。
- [x] 使用 view_image 同时检查批准概念图和实际页面截图，记录至少五点：文字、布局、手写字形、配色、留白、插画、移动端、动效；修复可修复差异。
- [x] 逐页列出未覆盖状态、字体的已知字形差异、无法访问的认证页面，不声称未验证页面达到像素级一致。
- [x] fresh verification 后提交 `验证：完成手写界面响应式与功能回归`；不自动合并/推送。

## 开工基线与待确认项

- 2026-09-15：当前工作区干净，位于普通 checkout 的 main 分支（git-dir 与 common-dir 都为 `.git`）。
- Node `v24.16.0`、pnpm `11.5.0`；`pnpm test` 通过：70 个测试文件、230 项测试，退出码 0。
- 已检查实际路由、公共样式、导航、认证表单、Home 聚合和现行 Phase 5 计划。数据库、服务端写入不在本轮修改范围。
- 用户已确认“直接 main 改造即可”，在当前目录执行并逐工作包提交。
- 视觉设计已获批准；已接入本地霞鹜文楷 WOFF 子集与独立透明吉他插画。具体限制见验证记录。

## 执行记录

- Task 1：`e9b3ce0`；Task 2：`1399834`；Task 3：`ead88eb`；Task 4：`3a016a5`。
- Task 5：目录按确认图收紧到每页 4 条，目标/类型/状态操作放入展开区域；增加导航与按钮对比度回归；修复未分层全局边线规则盖住错误红边的问题。
- 单元测试先后确认分页、搜索、分区输入保留的 RED → GREEN；最后全量 74 文件 / 237 项通过，生产构建通过。
- 临时样例页面已移除，生产构建路由不含该入口。生成类型残留已移到 `/private/tmp/everpath-handwritten-preview-generated-types-20260915`，可恢复。
- 未执行：远程账号登录后的真实数据联调、数据库写入 E2E、Supabase DB 测试。没有执行 Docker、迁移或推送。
- 详细证据与视觉差异：`docs/releases/2026-09-15_handwritten-ui-verification.md`。
