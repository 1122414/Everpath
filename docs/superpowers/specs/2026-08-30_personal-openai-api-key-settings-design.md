# Everpath 个人 OpenAI API Key 设置设计规格

**状态：** 用户已批准，待实施计划

**日期：** 2026-08-30

**目标：** 在登录后的全站顶栏加入设置入口，让每个用户独立验证、加密保存和删除自己的 OpenAI API Key；现有 AI 功能优先使用个人 Key，未配置时回退服务器全局 Key。

## 1. 已确认决策

1. 每个登录用户独立保存一把 OpenAI API Key，不共享其他用户的额度或凭据。
2. 保存前必须向 OpenAI 发起一次不包含人生档案内容的轻量验证；验证失败不写数据库。
3. 个人 Key 使用服务端 AES-256-GCM 加密后写入 Supabase，禁止保存明文。
4. AES 主密钥只存在于服务端环境变量 `USER_API_KEY_ENCRYPTION_KEY`，不得进入数据库、浏览器、日志或 Git。
5. 现有 AI 调用按“显式 Fake Provider → 个人 Key → 全局 `OPENAI_API_KEY` → 不可用”的顺序解析。
6. 删除个人 Key 后自动恢复全局 Key；没有全局 Key 时，现有 AI 入口继续返回明确的不可用状态。
7. 设置页面只展示是否已配置、末四位和最近验证时间，完整 Key 永不回显。
8. 现有敏感上下文 AI 安全门保持不变。即使用户配置个人 Key，Digital Self 等敏感读取也不得因此自动放开。
9. 本功能只增加凭据设置与已有 AI Provider 的选择逻辑，不新增 AI 能力、Provider、模型选择或后续 Phase 产品功能。

## 2. 不采用的方案

### 2.1 浏览器本地存储

浏览器脚本能够读取 Local Storage 或 IndexedDB，且服务端 Route Handler 无法在不回传密钥的情况下可靠使用，因此不采用。

### 2.2 数据库明文或可逆编码

Base64、普通 Hash 或直接写入 PostgreSQL 都不能保护可重复使用的 API Key。Hash 又无法支持后续真实调用，因此不采用。

### 2.3 当前阶段接入 Supabase Vault

Vault 能集中保存机密，但按用户读取会引入新的服务角色、权限函数和本地测试复杂度。当前应用已有用户会话与 RLS，采用应用层加密能保持更小的权限面；若未来出现多 Provider、密钥轮换或组织级凭据，再单独评估 Vault。

## 3. 信息架构与界面

### 3.1 全站入口

- 使用 Lucide 线性齿轮图标，与现有 Living Archive 视觉一致。
- 桌面端放在 `+ 记录` 与头像之间；移动端放在顶部操作区，不占用五个产品一级导航位置。
- 图标链接到 `/settings`，具有 `aria-label="设置"`、可见焦点和至少约 44px 的移动触控目标。
- 位于 `/settings` 时图标具有当前页语义与克制的品牌柔色背景。

### 3.2 设置页

设置页保持一屏、低文案密度，只提供一张“OpenAI 服务”主卡：

- 未配置：密码输入框、`验证并保存` 主按钮、个人 Key 优先与全局回退的简短说明。
- 已配置：`已配置 · ••••1234`、最近验证时间、新 Key 替换输入框、`更新 Key` 和 `删除个人 Key`。
- 保存中：按钮禁用并显示验证状态，避免重复提交。
- 保存成功：清空输入框，只刷新掩码状态，不返回完整 Key。
- 删除：二次确认后删除；成功后显示“将使用服务器默认配置”或“AI 当前未配置”。
- 错误：区分无效 Key、OpenAI 拒绝、验证超时、加密配置缺失和保存失败；不展示 SDK 原始错误或敏感响应。

设置页不提供模型、Base URL、组织 ID 或其他高级字段，继续使用服务器 `OPENAI_MODEL`，避免扩大本轮范围。

## 4. 数据模型与隔离

新增 `public.user_ai_credentials`：

| 字段 | 用途 |
|---|---|
| `user_id uuid` | 关联 `auth.users(id)`，级联删除 |
| `provider text` | 本轮固定为 `openai` |
| `encrypted_secret text` | Base64 编码的 AES-GCM 密文 |
| `initialization_vector text` | 每次写入重新生成的 96-bit 随机 IV |
| `authentication_tag text` | GCM 完整性标签 |
| `key_hint text` | 仅保存末四位，不足四位则拒绝输入 |
| `encryption_version smallint` | 本轮固定为 `1`，为安全迁移留下最小标识 |
| `validated_at timestamptz` | 最近一次 OpenAI 验证成功时间 |
| `created_at / updated_at` | 审计时间 |

主键为 `(user_id, provider)`。表启用 RLS，只允许 `auth.uid() = user_id` 的所有者读写和删除自己的行；匿名用户与其他用户没有权限。浏览器即使读取自己的行也只能得到带完整性保护的密文，解密主密钥从不下发。

密文使用以下 Additional Authenticated Data：

```text
everpath:user-api-key:v1:<user_id>:openai
```

这会把密文绑定到具体用户、Provider 和版本，阻止不同账号之间交换密文后被成功解密。

## 5. 服务端边界

### 5.1 加密模块

新增仅服务端可导入的凭据加密模块：

- 从 `USER_API_KEY_ENCRYPTION_KEY` 读取 Base64 编码的 32 字节主密钥。
- 主密钥缺失、长度错误或 Base64 无效时返回明确配置错误，不生成临时密钥。
- 每次保存生成新 IV，使用 AES-256-GCM 加密并返回密文、IV、认证标签和版本。
- 解密必须校验认证标签和 AAD；失败时返回凭据损坏错误，不回退全局 Key 掩盖问题。
- 任何错误对象、日志与返回值都不得包含明文 Key。

本地开发会生成一次随机主密钥写入未跟踪的 `.env.local`；`.env.example` 只保留变量名和生成说明，不包含真实值。

### 5.2 OpenAI 验证

保存动作先用待保存 Key 发起不带用户档案和 Prompt 的轻量认证请求，并设置短超时。只有 OpenAI 明确接受且请求正常完成才进入加密写入。

- 401 / 403：提示 Key 无效或没有访问权限，不保存。
- 网络失败 / 超时：提示稍后重试，不保存。
- 429 或其他 Provider 错误：明确说明验证未通过，不把不确定状态标记为成功。
- 验证过程不写用户 Key，不记录 Authorization Header。

### 5.3 Server Actions 与查询

提供三个受认证边界：

1. `getPersonalOpenAiCredentialStatus`：只返回 `configured`、`keyHint`、`validatedAt` 和是否存在全局回退。
2. `savePersonalOpenAiCredential`：Zod 校验 → 认证 → OpenAI 验证 → 加密 → 按当前用户 upsert。
3. `deletePersonalOpenAiCredential`：认证 → 只删除当前用户的 `openai` 行。

输入只接受去除首尾空白后的 Key，设置合理长度上限；不以固定 `sk-` 前缀作为唯一合法性规则，避免误拒 OpenAI 后续 Key 形态。

## 6. AI Provider 解析与调用

新增异步的用户级 Provider 解析层，接受已经认证的用户 ID 和当前 Supabase 会话：

```text
开发 / E2E 显式 AI_PROVIDER=fake
  → Fake Provider
否则读取当前用户 openai 凭据
  → 存在：解密并创建 OpenAI Provider
  → 不存在：使用全局 OPENAI_API_KEY
  → 两者都没有：missing_api_key
```

个人 Key 继续使用全局 `OPENAI_MODEL`。`path-draft`、`route-plan`、`next-actions` 与 `worldline-lite` 在完成认证、且在读取各自允许的最小上下文之前解析用户 Provider。现有错误响应保持兼容；凭据损坏使用独立的安全错误，不输出数据库或密码学细节。

`createSensitiveContextAiProvider` 的 `sensitive_context_disabled` 行为不变。个人 Key 只是调用凭据，不等于用户授权将完整人生档案发送给外部模型。

## 7. 错误与安全策略

- 客户端提交后，服务端响应绝不包含输入 Key、密文、IV、认证标签或主密钥。
- 不在 React props、URL、查询参数、Cookie、Local Storage、错误监控或审计元数据中保存 Key。
- 不对 Key 做自动补全、浏览器持久化或可见回显。
- 替换 Key 必须完整覆盖旧密文并生成新 IV；旧密文不保留历史。
- 用户删除账号时凭据随外键级联删除。
- 个人凭据存在但无法解密时返回“个人 AI 配置需要重新保存”，不静默消耗全局额度。
- 全局 Key 回退仅发生在“用户没有个人凭据”时。
- 密钥设置不改变现有私人数据最小化、AI 输出校验和敏感上下文禁用规则。

## 8. 测试策略

### 8.1 单元测试

- 同一明文两次加密产生不同密文，均可正确解密。
- 错误主密钥、错误用户 AAD、篡改密文或标签均无法解密。
- 数据库持久化对象与公开状态中不包含明文。
- Provider 解析覆盖 Fake 优先、个人优先、全局回退、全部缺失和个人凭据损坏。
- 敏感上下文 Provider 仍保持禁用。

### 8.2 组件与 Action 测试

- 设置图标可访问、当前页状态正确，并且移动端仍保留五个产品导航。
- 未配置与已配置状态只展示必要信息，完整 Key 不会回显。
- OpenAI 验证失败时不执行 upsert；成功时只保存加密结果。
- 删除只作用于当前用户，成功后状态回到回退或不可用。
- 重复提交、超时和服务端配置缺失均有明确反馈。

### 8.3 数据库与 E2E

- 匿名、用户 A、用户 B 的 select / insert / update / delete RLS 矩阵。
- 用户 A 不能读取或修改用户 B 的密文。
- 1440×900 与 390×844 能从顶栏进入一屏设置页，无横向溢出，键盘焦点可见。
- E2E 不使用真实个人 Key；OpenAI 验证通过可由测试注入边界覆盖。

## 9. 工作包与中文提交边界

1. 设计规格：`文档：确定个人 API Key 设置方案`
2. 实施计划：`计划：拆解个人 API Key 设置实现`
3. 加密存储、迁移和 RLS：`安全：实现个人 API Key 加密存储`
4. 设置图标与一屏设置页：`界面：加入个人 AI 设置入口`
5. 用户级 Provider 解析与现有 AI 路由接入：`功能：接入个人 OpenAI API Key`
6. 全量验证与发布证据：`验证：完成个人 AI 设置安全验收`

每个业务工作包遵循 RED → GREEN → REFACTOR，并在中文 commit 前运行与风险相称的 fresh verification；不得 amend、squash 或重写之前提交。

## 10. 完成条件

- 登录用户能从桌面与移动顶栏进入设置页。
- 有效个人 Key 经验证、加密后只写入当前用户行，页面永不回显完整值。
- 无效、超时或被拒绝的 Key 不写数据库。
- 个人 Key 优先于全局 Key；删除或未配置时正确回退。
- 个人凭据损坏不静默回退全局额度。
- 敏感上下文 AI 仍然被禁止。
- RLS 证明用户之间无法读写凭据行。
- lint、typecheck、全部单元测试、生产构建、关键 E2E、数据库测试、密钥扫描和 `git diff --check` 全部获得新鲜通过结果。

## 11. 明确不做

- 不支持 Anthropic、Google、Azure OpenAI、自定义 Base URL 或兼容 API。
- 不支持网页修改全局服务器 Key。
- 不支持按 Path、功能或模型分别配置 Key。
- 不保存历史 Key，不提供导出或恢复完整 Key。
- 不开放当前被禁用的敏感上下文 AI。
- 不新增 AI 功能、伴学能力或外部数据权限。
