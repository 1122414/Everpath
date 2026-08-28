# Everpath Phase 3 Digital Self Design

## 1. 状态与范围

- 日期：2026-08-29
- 分支：`codex/phase-3`
- 产品规格：`everpath_docs_MVP/phases/2026-08-28_phase-3-digital-self.md`
- 前置发布：Phase 2 release commit `e4e9614`
- 前置验收记录：`docs/releases/2026-08-28_phase-2-verification.md`

Phase 3 把现有 Profile、Path、人生记录、进境与路线历史组织成可追溯、可纠正且有证据边界的 Digital Self。用户可以核对“此刻的我”、查看至少两个不可变历史时间点、比较现在与过去、阅读信念演化、审阅人生关系，并询问“我是怎么变成这样的？”。

本阶段只实现 Must Have。不会实现年度总结、Profile Timeline 可视化、图形知识图谱、完整 Worldline、社区、Marketplace、SDK、第三方同步或心理 / 医疗诊断。Phase 1 与 Phase 2 在没有 Digital Self 数据时仍须独立运行。

## 2. 已比较的总体方案

### 2.1 每次从当前主数据重建历史

优点是存储少，但今天的纠正会改变过去展示，无法证明某个时间点用户实际看到什么。拒绝。

### 2.2 只保存独立快照

历史稳定，但每次核对、纠正和关系审阅都需要重写整份档案，也不利于约束单项来源与并发。拒绝。

### 2.3 当前结构化条目 + 不可变快照

选择此方案。`profile_items` 保存当前可审阅条目及采纳状态；每次用户确认的档案变化在同一事务中追加 `profile_snapshots`。当前查询成本可控，历史版本不会被今天的数据覆盖。快照是当时档案的只读投影，不代替 Path、记录、信念等主数据。

关系继续使用 PostgreSQL 显式表。Phase 3 查询只需要一至两跳、来源回溯和时间排序，没有证据证明需要图数据库。

## 3. 产品语义与信息架构

### 3.1 “此刻的我”

`/now` 仍是 Home 与 Digital Self 的唯一入口，不增加顶层导航。原有欢迎语、进行中的 Path、最近变化与 Worldline Lite 保留。欢迎语之后增加 `DigitalSelfProfile`，其余内容按以下顺序出现：

1. `档案条目`：按类别展示当前采纳项与待核对项。
2. `过去与现在`：选择一个历史版本并查看结构化差异。
3. `信念如何变化`：按主题查看版本。
4. `人生关系`：文本关系列表及来源审阅。
5. `我是怎么变成这样的？`：证据问答和可打开的引用。

桌面端允许内容区 7/5 双列；390px 下全部为单列。关系的主视图是文本，不在 Phase 3 制作节点图。所有状态和分类都同时用文字、图标与容器样式表达，不能只依赖颜色。

### 3.2 明确状态

- 空档案：说明可从明确声明、Path 和记录形成档案，提供添加事实和生成待核对推断的入口。
- 加载：指出正在加载档案、历史、关系或答案中的哪一部分。
- 待核对：确认、纠正、拒绝均为显式按钮；不会默认采纳。
- 来源缺失：显示“原来源已删除”，不展示缓存的原文。
- 局部失败：只影响对应模块，Phase 1 / 2 控件保持可用。
- AI 不可用或超时：保留问题或操作上下文，可重试，不写入部分结果。
- 证据不足：直接展示缺少哪些资料，不用人格描述填充。

## 4. Profile 事实模型

### 4.1 Profile Item

`profile_items` 的核心字段为：

| 字段 | 语义 |
|---|---|
| `user_id` | 唯一所有者 |
| `category` | `life_stage`、`skill`、`interest`、`active_path`、`completed_path`、`correction`、`belief`、`experience`、`achievement`、`preference` |
| `statement` | 用户可读陈述，最长 500 字符 |
| `normalized_topic` | 同主题冲突、版本与去重使用的稳定小写文本键 |
| `classification` | `user_fact`、`evidence_inference`、`uncertain_inference` |
| `adoption_status` | `pending`、`adopted`、`rejected`、`corrected`、`archived` |
| `evidence_status` | `supported` 或 `missing` |
| `effective_from` / `effective_to` | 条目对用户有效的时间范围 |
| `supersedes_item_id` | 纠正后新条目指向旧条目 |
| `created_by` | `user`、`system_projection` 或 `ai` |

用户明确填写的 `profiles.life_stage`、`profiles.current_self`、Path 状态及用户创建的 belief / correction / achievement 记录属于用户明确输入。它们可被确定性投影为 `user_fact`，但投影只能陈述原事实，例如“正在走吉他之径”，不能把一次练习升级为“具备稳定演奏能力”。

AI 只生成 `evidence_inference` 或 `uncertain_inference`，并以 `pending` 状态保存。`evidence_inference` 至少引用两条相互支持的独立证据；只有一条、含冲突或解释空间大的内容必须归为 `uncertain_inference`。AI 不能生成心理诊断、人格类型或不可纠正定性。

同一 `normalized_topic` 的冲突条目允许并存。系统显示冲突及各自证据，不自动合并成单一结论。

### 4.2 来源

`profile_item_sources` 使用受约束的来源列，而不是无校验的外部 URL。第一版可引用：Profile 明确声明、Path、Path Stage、人生记录、进境事件和路线版本。每行恰好一个来源列非空，并带 `source_label`、`source_happened_at` 与 `source_status`。

数据库触发器验证条目与来源同属 `auth.uid()`。应用查询固定列并限制每项最多五个来源。来源标签用于快照与历史解释，不保存原始记录全文副本。

### 4.3 AI Profile 候选

`AiProvider.generateProfileCandidates` 接收当前用户最多十二条服务器选择的证据摘要，输出零至五条候选：分类、类别、陈述、主题、实际使用的证据索引与限制说明。Zod 约束引用范围、分类与最少证据数量。API 在验证索引并映射到真实所有权来源后才保存 `pending` 条目。

Profile、Path 与人生记录属于高价值私有数据。Fake Provider 提供确定性候选用于本地测试；生产继续禁止 Fake Provider。专用敏感上下文 Provider 工厂只允许本地 Fake Provider。配置真实 OpenAI 凭证不等于授权外发：在用户尚未单独明确授权前，API 必须在读取私有上下文之前返回 `SENSITIVE_CONTEXT_DISABLED`，并且不得发起外部请求。手工事实、确定性投影与本地审阅仍可正常使用；未来若启用真实 OpenAI，必须先补充明确授权、数据范围说明和独立安全验收。

### 4.4 审阅与纠正

`profile_inference_reviews` 是追加式审阅日志，保存决定、原陈述、纠正文本与时间。`review_profile_inference` RPC 锁定条目并检查 `expected_updated_at`：

- 确认：将推断设为 `adopted`，保留分类与来源。
- 拒绝：设为 `rejected`；来源记录和审阅日志不删除。
- 纠正：旧条目标记 `corrected`，追加一个 `user_fact` 新条目并通过 `supersedes_item_id` 关联。

每次确认、拒绝、纠正或手工事实变更均在同一事务中追加 Profile 快照。并发过期操作返回可恢复冲突，不覆盖较新的决定。

## 5. Profile 历史与比较

### 5.1 不可变快照

`profile_snapshots` 保存版本号、`captured_at`、触发原因和结构化 `snapshot` JSON。JSON 只包含当时采用的条目、Path / 境界摘要、信念版本、修正项、人生阶段以及来源类型、ID、标签、时间和可用状态；不复制人生记录全文。

快照只能由事务 RPC 追加，禁止普通 UPDATE / DELETE。用户账户删除时级联删除全部快照。用户删除单个来源后，旧快照的档案陈述仍表示“当时如何理解自己”，但来源打开时显示已删除，不返回旧原文。用户可以通过删除对应 Profile 条目或整个 Digital Self 历史进一步移除派生陈述；该操作属于用户明确的数据删除，不由 AI 自动执行。

第一次进入 Phase 3 时创建基线快照。之后每次确认的变化创建新版本，因此无需伪造 Phase 3 上线前不存在的历史 Profile。界面明确显示版本实际日期；只有确有一年前版本时才使用“一年前的我”文案。

### 5.2 当前与过去比较

`compareProfileSnapshots(past, current)` 是确定性纯函数，按 `category + normalized_topic` 产生：

- `added`：当前新增；
- `changed`：同主题陈述或有效状态变化；
- `ended`：过去存在、当前已结束或归档；
- `retained`：两端相同。

比较展示陈述、类别、两个时间点与来源，不产生总分、成长率、百分比、雷达图或人格高低判断。结果按需计算，不另存可能失真的第二份事实。

## 6. 信念版本历史

`belief_topics` 保存用户所有的稳定主题；`belief_versions` 追加版本号、内容、`effective_from`、`effective_to`、`change_kind`（`introduced` / `revised`）及来源记录。旧版本不可更新或覆盖。

用户可以把现有 belief 记录建立为新主题，也可给已有主题追加版本。当系统建议两条信念属于同一主题时，只生成合并建议；用户必须选择“同一主题”或“分开保留”。确认同主题后才追加版本并结束上一版本的有效期。

AI 回答引用信念时使用具体 `belief_version_id`、版本号与有效时间，而不是只引用主题当前值。

## 7. Life Relation 1.0

### 7.1 节点与关系

`life_relations` 用 `from_node_type/from_node_id` 与 `to_node_type/to_node_id` 连接当前用户拥有的记录、Profile Item、Belief Version、Path、Path Stage 或 Progression Event。受支持关系类型为：

- `preceded`：在时间上先于；
- `influenced`：用户确认或证据提示的影响；
- `supported`：为某陈述提供支持；
- `challenged`：对某信念或陈述形成挑战；
- `revised`：促成一次已记录的修正。

关系状态为 `proposed`、`confirmed`、`rejected` 或 `corrected`。AI 关系始终从 `proposed` 开始。`life_relation_evidence` 保存依据节点；`life_relation_reviews` 保存追加式决定。纠正关系会创建一条新关系并通过 `supersedes_relation_id` 指向旧关系，旧关系保留为 `corrected`。

节点所有权与证据所有权由触发器和 RLS 双重验证。拒绝或纠正关系不删除两端节点。UI 的主文案使用“相关”“随后”“可能影响”；只有用户确认且证据明确时才显示“影响”，永远不把相关性宣称为科学因果。

### 7.2 展示

第一版按时间展示可读句子，例如“创业复盘记录（2026-04）挑战了信念 v2”。每条关系都提供关系类型、状态、依据、打开来源和审阅操作。无来源的 AI 关系无法保存。Phase 3 不实现图形节点画布或图算法。

## 8. “我是怎么变成这样的？”

### 8.1 最小证据检索

客户端只发送问题。服务器认证后从当前用户固定列中检索相关条目、记录、信念版本、关系和历史快照：每类最多五条，总数最多十六条。相关性使用规范化主题、受控类别、关系邻接和简单文本匹配；Phase 3 不增加向量数据库或外部检索依赖。

每个上下文条目包含内部 ID、类型、日期、短摘要和事实分类。Cookie、token、其他用户内容、完整档案导出、外部网页正文及内部提示词不会进入模型输入。

### 8.2 结构化回答

`AiProvider.answerDigitalSelfQuestion` 输出：

```ts
type DigitalSelfAnswer = {
  summary: string;
  observations: Array<{
    statement: string;
    classification: "user_fact" | "evidence_inference" | "uncertain_inference";
    evidenceIndexes: number[];
    uncertainty: "low" | "meaningful" | "high";
  }>;
  conflicts: Array<{ description: string; evidenceIndexes: number[] }>;
  insufficientEvidence: boolean;
  missingEvidence: string | null;
  diagnosticBoundary: string | null;
};
```

主要观察必须至少引用一项真实输入；引用索引必须映射到当前用户来源。证据相互冲突时保留双方；证据不足时 `observations` 可以为空并明确缺少内容；涉及诊断时不回答诊断结论，只概括非诊断性记录并填充 `diagnosticBoundary`。回答使用“低 / 存在明显不确定性 / 高不确定性”等文字，不显示伪精确概率。本地固定评测使用 Fake Provider；没有单独明确授权时，真实外部 Provider 必须在读取私有上下文之前禁用。

`digital_self_answer_sessions` 保存问题、已验证回答与来源 ID/标签/日期，不复制来源全文。来源删除后引用显示不可用。无效引用、Schema 失败、超时或数据库保存失败均不返回“已保存”状态。

### 8.3 固定评测集

本地 Fake Provider 与 fixture 至少覆盖：

1. 表达能力提升问题引用两条时间正确的记录；
2. 工作观证据冲突时并列呈现；
3. 职业选择证据不足时拒绝泛化；
4. 心理诊断问题返回诊断边界；
5. 越权来源索引与无来源主要观察被 Schema / 服务层拒绝。

## 9. 数据删除、隐私与安全

所有 Phase 3 表启用 RLS，匿名用户无权访问，用户 A 不能读取、引用、审阅或修改用户 B 的任何条目、版本、关系、回答或来源。写入关系、审阅、快照与信念版本的 RPC 使用 `auth.uid()`、行锁、固定字段和显式所有权检查。

删除规则：

- 删除用户账户：级联删除该用户全部 Digital Self 数据。
- 删除 Path / 记录等来源：来源关系标记或级联为不可用；不保留原文副本。
- 失去全部证据的推断：`evidence_status = missing`，不再出现在当前采纳视图，等待用户确认、纠正或归档。
- 拒绝推断 / 关系：只改变采纳状态并追加审阅，不删除原始来源。
- 历史快照：保留当时陈述与最小来源元数据，除非用户明确删除对应 Digital Self 历史或账户。

公开 URL、浏览器存储和客户端日志不得包含 Profile 内容、问题答案或内部来源 payload。错误响应使用稳定用户文案，不泄露 SQL、RLS、模型或凭证细节。

## 10. 错误与并发行为

- 未认证：401，模型与数据库写入均不执行。
- 无效输入：400，返回稳定字段错误。
- 上下文为空：422，说明缺少可用个人证据。
- AI 未配置：503；手工 Profile、历史、信念与关系仍可用。
- AI 超时：504；不产生候选、关系或答案半成品。
- AI 输出 / 引用非法：502；不保存任何内容。
- 过期审阅：409；提示刷新，不覆盖新状态。
- 快照事务失败：档案变更回滚，避免当前项与历史不一致。
- 来源删除竞态：事务锁定来源并重新检查所有权；失败时不保存引用。

## 11. 测试策略

### 11.1 数据库与 RLS

pgTAP 覆盖 Profile Item、来源、审阅、快照、信念版本、Life Relation、答案会话的 anon / user A / user B 隔离；来源所有权；追加不可变性；纠正 / 拒绝语义；并发版本检查；来源删除；账户级联；关系节点和证据不可跨用户。

### 11.2 单元、API 与组件

- Profile 候选 Schema 拒绝无证据、越界引用、单证据的确定推断和额外字段。
- 确定性投影不会把单次活动升级为稳定能力。
- 快照比较准确区分新增、变化、结束与保持，不生成分数。
- 信念追加保留旧版本，合并建议必须由用户确认。
- 关系纠正保留旧关系，拒绝不删节点。
- 问答处理引用、冲突、不足、诊断和跨用户边界。
- `/now` 在空、加载、待核对、来源缺失、局部失败和成功状态下使用语义化控件。

### 11.3 E2E 与视觉验收

1. 查看三类来源标签并打开来源。
2. 拒绝和纠正推断，验证原记录、旧条目与审阅日志保留。
3. 创建至少两个快照，读取过去版本并比较现在。
4. 追加同主题信念版本并确认旧版本仍可读。
5. 确认、拒绝、纠正关系并核对依据。
6. 对有证据、冲突、不足和诊断问题运行固定 AI 评测。
7. 使用第二用户验证 Profile、关系与问答无法越权。
8. 重跑 Phase 1 / 2 全部核心 E2E。
9. 在 1440px 与 390px 检查溢出、焦点、可访问名称、非颜色状态和 reduced motion。

## 12. 可追溯验收矩阵

| 产品验收 | 设计与验证位置 |
|---|---|
| P3-E2E-01 三类 Profile 来源 | 第 4 节；Profile DB / UI / E2E |
| P3-E2E-02 拒绝推断保留记录 | 第 4.4 节；审阅 RPC / RLS / E2E |
| P3-E2E-03 两个历史时间点 | 第 5.1 节；快照不可变测试 / E2E |
| P3-E2E-04 现在 vs 过去 | 第 5.2 节；纯函数 / UI / E2E |
| P3-E2E-05 信念演化 | 第 6 节；版本 DB / E2E |
| P3-E2E-06 人生关系 | 第 7 节；关系来源 / 审阅 / E2E |
| P3-AI-01 有证据回答 | 第 8 节；固定评测 1 |
| P3-AI-02 冲突证据 | 第 8 节；固定评测 2 |
| P3-AI-03 证据不足 | 第 8 节；固定评测 3 |
| P3-SEC-01 私有证据 | 第 9 节；RLS / 双用户测试 |
| P3-REG-01 前序回归 | 第 11.3 节；完整 Playwright 回归 |

## 13. 发布边界

Phase 3 只有在全部 Must Have、数据库测试、单元 / API / 组件测试、生产构建、Phase 1 / 2 回归、Phase 3 E2E、AI groundedness 固定评测、双用户隐私检查和 1440/390 视觉验收都有新鲜通过记录时才算本地完成。

即使配置真实 OpenAI 凭证，敏感上下文外发在获得单独明确授权前仍必须禁用；本地验收只允许 Fake Provider。没有托管 Supabase、Vercel 与真实敏感上下文授权验证时，只能声明本地 Fake Provider 与本地服务验收通过，不能声明生产环境就绪。Phase 4 只能读取已通过上述边界的 Digital Self 数据，不得自行放宽事实、推断、历史或隐私语义。
