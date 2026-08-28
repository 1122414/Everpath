# 万径 Everpath：Phase 1 前端界面与 Figma 设计建议

> 当前产品决策：**方案 C —— 人生档案为核心，Path 为最强功能。**
>
> 本文档面向 Figma / Codex Desktop，用于 Phase 1「立径」Web MVP。
>
> 设计关键词：**温暖、克制、人生档案、路径、时间感、轻微幻想感。**
>
> 避免关键词：**AI 紫、科技大屏、任务管理器、廉价 RPG、过度游戏化。**

---

# 1. 视觉概念：Living Archive

Everpath 的视觉母题定义为：

> **Living Archive —— 会生长的人生档案馆。**

它应该同时有三种感觉：

1. **书籍 / 档案**：人生值得被认真保存，而非一次性 Feed
2. **地图 / 路径**：人正在走不同的路
3. **现代软件**：交互轻、清晰、响应快，不模拟真实羊皮纸或复古 RPG UI

### 不要做

- 黑底 + 蓝紫霓虹 + 发光球
- 大面积玻璃拟态
- RPG 血条、经验值、等级数字
- 羊皮卷、木纹、中世纪边框
- 大量“✨ AI”装饰图标
- 生产力 Dashboard 式 4 个 KPI 卡片

---

# 2. 品牌

## 中文名

**万径**

## 英文名

**Everpath**

## 主 Slogan

**记录你走过的路，也找到下一条路。**

## 辅助定位

**记录你如何成为今天的自己。**

---

# 3. Color System

Phase 1 推荐 Light First。

## 3.1 Primitive Colors

```css
--ivory-50:   #FCFBF7;
--ivory-100:  #F7F5EF;
--ivory-200:  #EEEAE0;

--ink-900:    #20231F;
--ink-700:    #454A44;
--ink-500:    #73776F;
--ink-300:    #B8BBB4;

--green-800:  #29493A;
--green-700:  #355C4A;
--green-600:  #456E59;
--green-500:  #557B65;
--green-100:  #E5EEE8;

--gold-600:   #B48747;
--gold-500:   #C69A58;
--gold-100:   #F3E9D7;

--violet-600: #756A8A;
--violet-100: #ECE8F1;

--blue-500:   #70809B;
--blue-100:   #E8EDF3;

--coral-500:  #B36A5E;
--coral-100:  #F2E4E1;
```

## 3.2 Semantic Tokens

```css
--bg-page:          var(--ivory-100);
--bg-surface:       #FFFFFF;
--bg-surface-soft:  var(--ivory-50);

--text-primary:     var(--ink-900);
--text-secondary:   var(--ink-500);
--text-muted:       var(--ink-300);

--brand-primary:    var(--green-700);
--brand-hover:      var(--green-800);
--brand-soft:       var(--green-100);

--path-accent:      var(--green-500);
--milestone-accent: var(--gold-500);
--belief-accent:    var(--blue-500);
--correction-accent:var(--coral-500);
--worldline-accent: var(--violet-600);
```

### 使用规则

- 墨绿：品牌、当前 Path、主要 CTA
- 金色：真正重要的节点 / 进境，不作为普通按钮色
- 灰紫：只给 Worldline，形成现实 / 幻想边界
- 珊瑚：修正项、风险、需要注意的变化；不要等同 Error Red
- 蓝灰：信念、思考、认知类内容

---

# 4. Typography

## 中文

### UI / 正文

优先：

- Noto Sans SC / 思源黑体
- 系统中文 sans fallback

### 大标题 / 档案标题

可以使用：

- Noto Serif SC / 思源宋体

但不要让正文全站宋体。

## 英文

- UI：Inter 或项目稳定 Sans
- Display：Libre Baskerville / DM Serif 类风格

**实际实现前必须确认 Web Font 加载成本与中文字体可用性。**

## 建议层级

```text
Display Hero     56/64, Serif 或高品质 Sans
Page Title       36/44
Section Title    24/32
Card Title       18/26
Body             15~16/24
Meta             13/20
Caption          12/18
```

不要为了“文艺”让大量小字号低对比文字影响可读性。

---

# 5. Layout System

## 5.1 Desktop 基准

设计基准：**1440px**。

```text
Page max-width: 1200~1240px
Outer margin:   96~120px（1440 宽时）
Grid:           12 columns
Gutter:         24px
Section gap:    72~96px Landing / 40~64px App
```

App 内部推荐：

```text
Top Nav: 64px
Content max: 1180~1200px
Main column + Aside: 8 / 4 或 7 / 5
Card radius: 14~18px
Small control radius: 10~12px
```

避免极端圆角“AI 卡片风”。

## 5.2 Responsive

### ≥ 1280

完整双栏、横向 Path 卡片、人生关系视觉。

### 768~1279

减少留白，双栏可变 7/5 或部分堆叠。

### < 768

- 顶部导航压缩
- Home Hero 单栏
- Path 卡片纵向
- Path 路线使用垂直 Timeline
- `+记录` 使用 Floating Action Button 或底部突出动作
- 不强行保留桌面人生关系图

Phase 1 先做 Responsive Web，不做原生 App 导航结构。

---

# 6. Global Navigation

登录后一级导航严格控制为：

```text
万径 Everpath

此刻
路径
人生
世界线
                         [+ 记录]   Avatar
```

### 不要增加

- 伴学（Phase 2，且未来也应寄生 Path）
- 成就单独一级导航
- 修正单独一级导航
- 信念单独一级导航
- 社区
- 商城

这些属于记录类型或未来模块，不应污染 IA。

---

# 7. Landing Page

## 7.1 Header

左：

```text
万径 Everpath
```

中 / 右：

```text
它如何工作
路径
人生档案
世界线
登录
[开始我的万径]
```

首屏导航不超过 5 个主要动作。

---

## 7.2 Hero

### 左 52~56%

Eyebrow 可非常克制：

`YOUR LIFE, IN PATHS`

H1：

> **记录你走过的路，**  
> **也找到下一条路。**

Body：

> Everpath 将你的技能、经历、信念、修正与成就连接起来，逐渐形成一份真正属于你的数字人生档案。

CTA：

`[开始我的万径]` `[看看它如何工作]`

辅助文案：

`不是打卡，不是经验值。记录真实发生在你身上的变化。`

### 右 44~48%

使用一张“人生路径图”产品 Mockup，而不是设备模型。

建议视觉：

```text
                   英语
                    ●
                   ╱
            吉他 ●
                │
                ● 此刻的我 ───── ● AI Agent
               ╱          ╲
          阅读 ●            ● 表达能力
                             │
                             ○ 沟通
```

周围浮 3~4 个真实 App Card：

- `吉他 · 初窥门径`
- `新的信念 · 8 月 23 日`
- `人生阶段 · 职业探索期`
- `世界线 · 魔法文明`

Mockup 要像真实产品 UI，不要做纯营销插画。

---

## 7.3 Section 2：零散记录 → 人生档案

大标题：

> **你的人生，不该只剩下一堆零散笔记。**

视觉流程：

```text
一次经历
↓
一个认识
↓
改变一个信念
↓
影响一条路径
↓
成为今天的你
```

---

## 7.4 Section 3：Path

标题：

> **每一种成长，都有自己的路。**

左侧展示完整 Path UI。

右侧说明：

- 吉他和 Python 不共享同一种“等级模板”
- 每条 Path 有自己的阶段名称和达成依据
- 用户决定何时进境

重点展示：**阶段，不展示 67%**。

---

## 7.5 Section 4：人生记录

标题：

> **留下的不是日志，是你发生过的变化。**

展示一段漂亮 Timeline：

```text
8/26  Python · 进境
      独立编程 → 工程实践

8/23  新的信念
      “工具最终应该沉淀成自己的能力。”

8/20  修正
      做事过早追求完整：明显 → 有所改善
```

---

## 7.6 Section 5：Worldline Lite

前面真实价值讲清楚后再出现世界线。

标题：

> **如果把现在的你，放进另一个世界呢？**

展示现实能力映射：

```text
抽象思维 → 符文系统理解
工程能力 → 魔法装置设计
体能不足 → 正面战斗弱势
```

核心示例文案：

> 你可能不会成为勇者，但可能会重新定义这个世界的魔法。

CTA：`开启一条世界线`

---

## 7.7 Final CTA / Footer

Final：

> **从第一条路开始。**

`[开始我的万径]`

Footer 第一版只保留必要信息，不做大公司式 8 列导航。

---

# 8. App Home：此刻的我

## 8.1 First Viewport

不要 KPI Dashboard。

推荐布局：

```text
┌───────────────────────────────────────────────────────────┐
│ 2026 · 此刻的我                         人生路径轻视觉     │
│                                                           │
│ 你正在经历「职业探索期」               ●──○               │
│                                        ╲ ●──●             │
│ 正在走 6 条路径                                             │
│ 最近完成 2 次进境                                           │
│ 记录了 14 条信念                                            │
│                                                           │
│ [记录此刻]                                                 │
└───────────────────────────────────────────────────────────┘
```

右侧轻视觉只能辅助，不要比真实内容更抢眼。

---

## 8.2 正在走的路

Section：`正在走的路`

PathCard 示例：

```text
吉他
技能径

初窥门径
──────●────○────○

最近：昨天练习 35 分钟
下一步：稳定 G → C 切换
```

禁止出现 `63%`。

第一屏展示 3~4 张，更多进入 Paths。

---

## 8.3 最近发生在我身上的变化

不要命名 Activity。

Timeline 混合展示：

- Progression
- Belief
- Correction
- Milestone
- Achievement
- Trace（重要足迹）

使用不同语义 Accent，但整体低饱和。

---

## 8.4 Worldline Preview

首页底部放一张强视觉但克制的 Worldline 卡：

```text
另一条世界线

如果现在的你进入魔法文明……

你可能成为：符文学者

[进入世界线]
```

这张卡不应抢过首页前半段真实人生内容。

---

# 9. Paths Page

目标不是“大量数据管理”，而是让用户直观看见：

> 我现在正在走哪些路。

## Header

```text
我的路径
6 条正在进行 · 2 条已经走完

[+ 建立一条新路径]
```

## Group

默认可分：

- 正在走
- 暂停
- 已完成

Type Filter 放次级位置，不要首屏就做复杂筛选器。

## Empty State

不要说：`暂无数据`

用：

> **从一条你真正想走的路开始。**  
> 想学一个技能、改变一个习惯，或者探索一个新的方向，都可以成为一条 Path。

`[建立第一条路径]`

---

# 10. Create Path Flow

第一版推荐 Dialog / Focused Page，不做 8 步 Wizard。

## Step 1

`你想走一条怎样的路？`

输入：

> 我想学吉他，可以自由弹唱自己喜欢的歌。

## Step 2

AI 最多追问 2~3 个真正影响路线的问题：

- 现在是什么水平？
- 想达到什么程度？
- 大概愿意投入多少时间？

## Step 3

生成 Path Draft：

```text
吉他 · 自娱弹唱

初识琴弦
↓
初窥门径
↓
自如弹唱
↓
随心而奏
```

用户必须可以：

- 改阶段名
- 改描述
- 删除阶段
- 增加阶段
- 确认创建

---

# 11. Path Detail —— Phase 1 最高优先级

推荐 Desktop 双栏：

```text
┌───────────────────────────────┬───────────────────────┐
│ Path 主内容 8 cols            │ 当前阶段 / 快速记录 4 │
│                               │                       │
│ 吉他                          │ 当前：初窥门径        │
│ 自娱弹唱                      │                       │
│                               │ [记录一次足迹]        │
│ ● 初识琴弦                    │ [我认为可以进境]      │
│ │                             │                       │
│ ● 初窥门径 ← 当前             │ 最近记录              │
│ │                             │ ...                   │
│ ○ 自如弹唱                    │                       │
│ │                             │                       │
│ ◇ 随心而奏                    │                       │
│                               │                       │
│ 当前阶段详情                  │                       │
└───────────────────────────────┴───────────────────────┘
```

## 当前阶段详情

包含：

- 这一境意味着什么
- 建议达到的表现
- 我的证据
- 我的相关足迹
- “为什么我觉得自己达到 / 尚未达到”

## 进境交互

按钮不要写 `升级`。

使用：

`我认为可以进境`

打开 Dialog：

> 你为什么认为自己已经走到这里？

- 文本理由
- 选择已有 Trace
- 可选日期
- 确认

AI 可以提示，但用户最终确认。

---

# 12. Global +记录

建议作为高频入口。

点击后不要先让用户理解数据库实体。

问：

> **发生了什么？**

快速类型：

```text
一次进展
一个人生节点
一个新的认识
一个想改变的问题
一项成就
```

系统可根据入口映射到 Trace / Milestone / Belief / Correction / Achievement。

如果用户从 Path Detail 打开，默认关联当前 Path。

---

# 13. Life Page

Phase 1 **只做 Timeline，不做 Knowledge Graph。**

Header：

```text
人生

你走过的路，最终都在这里留下痕迹。
```

Timeline 支持：

- 年份分组
- 月份 / 日期
- 类型图标 / Accent
- 关联 Path Tag

右上可轻量 Filter：

```text
全部 / 节点 / 进境 / 信念 / 修正 / 成就
```

不要做复杂时间缩放、关系图、年度统计面板。

---

# 14. Worldline Lite

视觉上允许比主 App 稍强，但仍属于同一个 Design System。

## Empty / Entry

标题：

> **带着现在的自己，去另一条世界线。**

World Cards：

- 魔法文明
- 赛博都市
- 中世纪

Phase 1 不提供自由世界规则编辑器。

## Result

必须展示：

1. `这个世界中的你`
2. `为什么会这样`
3. 引用的真实 Profile / Path 信息
4. 1 次短推演

例如：

```text
你可能成为：符文学者

参考了现实中的：
- 抽象思维 / 编程经验
- 工程实践能力
- 当前缺少正面战斗能力
```

不要直接跳进 Chat RPG。

---

# 15. Component List

Phase 1 Design System 只做必要组件。

## P0

```text
Button
IconButton
Input
Textarea
Dialog
Drawer
NavItem
Tag / Badge
Avatar
PathCard
StageNode
RecordCard
TimelineItem
SectionHeader
EmptyState
Skeleton
Toast
```

## P1

```text
PathMiniMap
WorldCard
BeliefCard
CorrectionStatus
ProgressionDialog
RecordComposer
```

不要为了组件库“完整”提前做 50 个组件。

---

# 16. Component Style Rules

## Card

- 背景：白 / soft ivory
- 1px 低对比 border 或极轻阴影，二选一为主
- 14~18px radius
- 不使用强玻璃模糊
- hover 是轻微 border / translate / shadow 变化，不强光效

## Button

Primary：Everpath Green

Secondary：Surface + border

Ghost：导航 / 次级操作

Danger 不使用 Correction Coral 代替真正 destructive red；语义分开。

## Icons

- 统一线性图标
- 默认 Lucide 类风格
- 不混用 Emoji 作为核心 UI icon
- Marketing 可以极少量使用抽象装饰，但 App 内保持一致

---

# 17. Motion

Everpath 的 motion 应该表达“生长 / 展开 / 时间推进”，而不是游戏特效。

推荐：

- 卡片 hover 120~180ms
- Drawer / Dialog 180~240ms
- Stage 进境：路径节点柔和点亮 + 小范围连接线推进
- Timeline 新记录：轻量 fade + rise

禁止：

- 粒子爆炸
- 大面积金光
- RPG 升级闪屏
- 每个按钮都有动画

---

# 18. Loading / Empty / Error 状态

Figma 必须至少覆盖以下状态，不允许只画 Happy Path：

## Home

- 新用户空档案
- 有 1 条 Path
- 有多条 Path

## Path Detail

- Path 刚创建，没有 Trace
- 正常数据
- AI Path Draft 生成中
- AI 生成失败

## Life

- 空 Timeline
- 正常 Timeline

## Worldline

- 未有足够 Profile 数据
- 推演中
- 推演成功
- 推演失败

Error 文案保持人性化，不使用“未知错误 500”。

---

# 19. Accessibility

Phase 1 就要做：

- 文字对比度足够
- focus visible
- keyboard navigation
- Button touch target 至少合理尺寸
- 不只靠颜色表达记录类型
- Path 路线的当前 / 已完成 / 未完成同时使用 shape / text / icon 区分
- 动画尊重 reduced motion

---

# 20. Figma 执行建议

建议 Codex / Figma Agent 依次执行：

```text
1. 创建 Everpath Figma 文件
2. Foundations：颜色 / 字体 / spacing / radius / shadow
3. 核心 Components
4. Landing 1440
5. App Home 1440
6. Path Detail 1440
7. Paths 1440
8. Life 1440
9. Worldline Lite 1440
10. 关键页面 390px Mobile Web
11. Empty / Loading / Error States
12. Design QA
```

**先设计 Landing + Home + Path Detail 三张最关键页面，经确认后再扩展其他页面。**

Figma 中尽量使用 Variables / Component Instances，而非页面级 hardcode。

---

# 21. 给 Figma / Codex 的设计提示词

```text
为「万径 Everpath」设计 Phase 1 Web MVP。

产品定位：人生档案为核心、Path 为最强功能。它记录用户的技能路径、人生节点、信念、修正、成就，逐渐形成“此刻的我”。不是 Todo，不是习惯打卡，不是廉价 RPG。

视觉方向：Living Archive——会生长的人生档案馆。温暖、克制、具有书籍/档案的时间感和路径/地图的空间感，同时保持现代 Web 产品的清晰与轻量。

主背景 #F7F5EF，主文字 #20231F，品牌深绿 #355C4A，进境/节点少量金 #C69A58，世界线克制灰紫 #756A8A。禁止常见 AI 蓝紫霓虹、玻璃拟态、经验值、人物等级、大面积游戏 HUD。

优先页面：
1. Landing
2. 登录后「此刻的我」
3. Path Detail
4. Paths
5. Life Timeline
6. Worldline Lite

Path Detail 是 Phase 1 最高优先级。成长使用自定义“境界/阶段”，不使用统一百分比进度。用户拥有最终晋级解释权。

先建立 Design Tokens 和最小组件集，再生成页面；所有页面使用同一套 variables/components；同时设计关键 Empty/Loading/Error 状态和 390px Mobile Web 响应式版本。
```

---

# 22. Phase 1 UI 验收清单

在前端 UI 宣布完成前逐项检查：

- [ ] 一眼看出 Everpath 与 Todo / Habit Tracker 不同
- [ ] Home 第一屏回答“现在的我”，而非“今天完成多少任务”
- [ ] Path Detail 是最完整、最有辨识度的页面
- [ ] 没有统一人生等级或经验值
- [ ] 没有虚假百分比成长指标
- [ ] Path 阶段名称可因领域不同而不同
- [ ] 用户可以记录自己为什么认为达成进境
- [ ] Life 是时间轴，不提前做图谱
- [ ] Worldline 在真实人生内容之后出现
- [ ] Worldline 使用专属灰紫但仍属于同一系统
- [ ] 页面不依赖大面积渐变、发光或玻璃拟态
- [ ] 空状态可引导用户完成第一条 Path / 第一条记录
- [ ] 1440 与 390 两种关键宽度均可用
- [ ] keyboard / focus / contrast / reduced motion 已考虑
- [ ] 设计中不存在 Phase 2 伴学重功能

