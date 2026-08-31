# Everpath Personal OpenAI API Key Settings Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为每个登录用户提供可从全站顶栏进入的一屏 OpenAI 设置页，安全验证、加密保存、替换和删除个人 API Key，并让既有 AI 功能优先使用个人 Key。

**Architecture:** 使用 Supabase RLS 表保存 AES-256-GCM 密文与最小状态，服务端以环境主密钥和绑定用户的 AAD 完成加解密。设置 Server Actions 负责认证、OpenAI 轻量验证和写入；现有非敏感 AI Route Handlers 改为异步解析“Fake → 个人 Key → 全局 Key”，敏感上下文安全门保持关闭。

**Tech Stack:** Next.js 16.3.3 App Router、React 19.2.8、TypeScript 5、Tailwind CSS 4、Lucide React、OpenAI SDK 7.7.0、Node `crypto`、Supabase/PostgreSQL RLS、Zod、Vitest、Testing Library、Playwright、pgTAP。

**Spec:** `docs/superpowers/specs/2026-08-30_personal-openai-api-key-settings-design.md`

## Global Constraints

- 个人 API Key 的明文只能在一次服务端请求内存在，不得进入数据库、React props、URL、Cookie、浏览器存储、日志、测试快照或 Git。
- `USER_API_KEY_ENCRYPTION_KEY` 必须是 Base64 编码的 32 字节随机值，只进入未跟踪的服务器环境；缺失或无效时不得生成临时替代值。
- 加密固定使用 AES-256-GCM、每次新 96-bit IV，以及 `everpath:user-api-key:v1:<user_id>:openai` AAD。
- 个人 Key 只有 OpenAI 轻量认证验证成功后才保存；任何不确定或失败状态都不写数据库。
- Provider 优先级固定为显式 Fake、个人 Key、全局 `OPENAI_API_KEY`、不可用。
- 个人凭据存在但损坏时不得静默回退全局 Key；敏感上下文 AI 仍返回 `sensitive_context_disabled`。
- 设置页不增加模型、Base URL、组织 ID、其他 Provider 或新的 AI 能力。
- UI 复用现有 Ivory、Ink、Everpath Green、Button、Input、Dialog 与 Lucide 线性图标；桌面 1440×900 保持一屏，移动 390×844 无横向溢出。
- 不新增依赖；pnpm 是唯一包管理器。
- 每个任务遵循 RED → GREEN → REFACTOR；fresh verification 通过后创建中文 commit，不 amend、不 squash。

---

### Task 1: 个人凭据安全存储、验证与 Server Actions

**Files:**
- Create: `supabase/migrations/202608310019_user_ai_credentials.sql`
- Create: `supabase/tests/00019_user_ai_credentials_rls.sql`
- Create: `src/features/settings/credential-schema.ts`
- Create: `src/features/settings/credential-crypto.ts`
- Create: `src/features/settings/credential-crypto.test.ts`
- Create: `src/features/settings/credential-store.ts`
- Create: `src/features/settings/openai-key-validator.ts`
- Create: `src/features/settings/actions.ts`
- Create: `src/features/settings/actions.test.ts`
- Modify: `.env.example`
- Modify: `README.md`

**Interfaces:**
- Produces: `encryptPersonalApiKey(apiKey: string, userId: string, environment?: NodeJS.ProcessEnv): EncryptedCredential`。
- Produces: `decryptPersonalApiKey(credential: EncryptedCredential, userId: string, environment?: NodeJS.ProcessEnv): string`。
- Produces: `validateOpenAiApiKey(apiKey: string, options?: { timeoutMs?: number }): Promise<OpenAiKeyValidationResult>`。
- Produces: `findOpenAiCredential(client, userId): Promise<StoredOpenAiCredential | null>`、`upsertOpenAiCredential(...)`、`removeOpenAiCredential(...)`。
- Produces: `getPersonalOpenAiCredentialStatus(): Promise<PersonalOpenAiCredentialStatus>`。
- Produces: `savePersonalOpenAiCredential(formData: FormData): Promise<CredentialActionResult>` 与 `deletePersonalOpenAiCredential(): Promise<CredentialActionResult>`。
- Consumes: `createServerClient()` 与 OpenAI SDK `client.models.list({ signal })`；验证请求不包含 Prompt 或人生档案。

- [ ] **Step 1: 写凭据表与 RLS 的失败测试**

在 `00019_user_ai_credentials_rls.sql` 使用两个测试用户，先断言表、主键与 RLS，再覆盖匿名不可见、A 可增删改查自己、A 看不到或改不到 B、所有权字段不可转移、删除账号级联清理。示例核心断言：

```sql
select has_table('public', 'user_ai_credentials', 'Credential table exists');

set local role authenticated;
select set_config('request.jwt.claim.sub', '21000000-0000-0000-0000-000000000001', true);

select lives_ok($$
  insert into public.user_ai_credentials(
    user_id, provider, encrypted_secret, initialization_vector,
    authentication_tag, key_hint, encryption_version, validated_at
  ) values (
    auth.uid(), 'openai', 'cipher-a', 'iv-a', 'tag-a', '1234', 1, now()
  )
$$, 'User A stores only their own ciphertext');

select is(
  (select count(*) from public.user_ai_credentials
   where user_id = '21000000-0000-0000-0000-000000000002'),
  0::bigint,
  'User A cannot read User B credential'
);
```

- [ ] **Step 2: 运行数据库测试并确认 RED**

Run: `pnpm exec supabase test db`

Expected: FAIL，`public.user_ai_credentials` 不存在；现有 00000–00018 测试仍先通过。

- [ ] **Step 3: 实现最小迁移**

迁移创建固定 Provider、版本、长度约束、更新时间触发器和四个 owner RLS policies：

```sql
create table public.user_ai_credentials (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider = 'openai'),
  encrypted_secret text not null check (char_length(encrypted_secret) between 1 and 8192),
  initialization_vector text not null check (char_length(initialization_vector) between 12 and 64),
  authentication_tag text not null check (char_length(authentication_tag) between 16 and 64),
  key_hint text not null check (key_hint ~ '^[[:graph:]]{4}$'),
  encryption_version smallint not null default 1 check (encryption_version = 1),
  validated_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

alter table public.user_ai_credentials enable row level security;
create policy "Users select own AI credentials" on public.user_ai_credentials
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users insert own AI credentials" on public.user_ai_credentials
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update own AI credentials" on public.user_ai_credentials
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users delete own AI credentials" on public.user_ai_credentials
  for delete to authenticated using ((select auth.uid()) = user_id);
```

- [ ] **Step 4: 运行数据库测试并确认 GREEN**

Run: `pnpm exec supabase db reset && pnpm exec supabase test db`

Expected: PASS，00019 的全部断言通过且旧 RLS 测试无回归。

- [ ] **Step 5: 写加密模块失败测试**

`credential-crypto.test.ts` 先锁定随机 IV、AAD、篡改与环境配置行为：

```ts
it("同一用户同一 Key 每次产生不同密文并可解密", () => {
  const first = encryptPersonalApiKey("sk-personal-secret", userId, environment);
  const second = encryptPersonalApiKey("sk-personal-secret", userId, environment);
  expect(first.encryptedSecret).not.toBe(second.encryptedSecret);
  expect(decryptPersonalApiKey(first, userId, environment)).toBe("sk-personal-secret");
  expect(JSON.stringify(first)).not.toContain("sk-personal-secret");
});

it("拒绝其他用户、篡改标签和无效主密钥", () => {
  const credential = encryptPersonalApiKey("sk-personal-secret", userId, environment);
  expect(() => decryptPersonalApiKey(credential, otherUserId, environment)).toThrow();
  expect(() => decryptPersonalApiKey({ ...credential, authenticationTag: "AAAA" }, userId, environment)).toThrow();
  expect(() => encryptPersonalApiKey("sk-personal-secret", userId, {})).toThrow();
});
```

- [ ] **Step 6: 运行加密测试并确认 RED**

Run: `pnpm vitest run src/features/settings/credential-crypto.test.ts`

Expected: FAIL，因为 `credential-crypto.ts` 尚不存在。

- [ ] **Step 7: 实现 AES-256-GCM 加解密**

`credential-crypto.ts` 使用 `node:crypto` 的 `randomBytes(12)`、`createCipheriv("aes-256-gcm", ...)`、`setAAD()`、`getAuthTag()`；主密钥严格解析为 32 字节。公开结构固定为：

```ts
export type EncryptedCredential = {
  encryptedSecret: string;
  initializationVector: string;
  authenticationTag: string;
  encryptionVersion: 1;
};
```

所有二进制字段以 Base64 编码，AAD 由内部 `credentialAad(userId)` 生成，错误只使用不含 Key 的固定消息。

- [ ] **Step 8: 运行加密测试并确认 GREEN**

Run: `pnpm vitest run src/features/settings/credential-crypto.test.ts`

Expected: PASS，且测试输出不包含测试 Key 明文。

- [ ] **Step 9: 写 OpenAI 验证、存储与 Action 失败测试**

`actions.test.ts` mock OpenAI 验证边界、当前 Supabase 用户和表操作，至少覆盖：

```ts
it("只有验证成功才加密并写入当前用户", async () => {
  vi.mocked(validateOpenAiApiKey).mockResolvedValue({ ok: true });
  const result = await savePersonalOpenAiCredential(formData("sk-valid-personal-key"));
  expect(result.ok).toBe(true);
  expect(upsert).toHaveBeenCalledWith(expect.objectContaining({
    userId: "user-1",
    provider: "openai",
    keyHint: "-key",
  }));
  expect(JSON.stringify(upsert.mock.calls)).not.toContain("sk-valid-personal-key");
});

it("验证失败不加密也不写数据库", async () => {
  vi.mocked(validateOpenAiApiKey).mockResolvedValue({ ok: false, reason: "invalid" });
  const result = await savePersonalOpenAiCredential(formData("sk-invalid-personal-key"));
  expect(result).toEqual(expect.objectContaining({ ok: false }));
  expect(upsert).not.toHaveBeenCalled();
});
```

同时覆盖未登录、输入为空/超长、验证超时、环境主密钥错误、查询状态只返回掩码、删除只传当前用户 ID。

- [ ] **Step 10: 运行 Action 测试并确认 RED**

Run: `pnpm vitest run src/features/settings/actions.test.ts`

Expected: FAIL，因为 settings schema、validator、store 与 actions 尚不存在。

- [ ] **Step 11: 实现 schema、OpenAI 验证、store 与 actions**

固定公开类型：

```ts
export type PersonalOpenAiCredentialStatus = {
  configured: boolean;
  keyHint: string | null;
  validatedAt: string | null;
  fallbackAvailable: boolean;
};

export type CredentialActionResult =
  | { ok: true; message: string; status: PersonalOpenAiCredentialStatus }
  | { ok: false; message: string; fieldErrors?: { apiKey?: string[] } };
```

`personalOpenAiKeySchema` 只 trim、限制 8–512 字符，不锁死 `sk-`。`validateOpenAiApiKey` 创建临时 `OpenAI({ apiKey, maxRetries: 0 })`，以 AbortController 包裹 `client.models.list({ signal })`，统一映射 `invalid | timeout | provider_error`。Action 认证后依次验证、加密、upsert；`finally` 清理 timeout；成功后 `revalidatePath("/settings")`。

- [ ] **Step 12: 配置本地环境与文档**

`.env.example` 新增但不填写：

```dotenv
# Base64-encoded 32-byte server-only key used to encrypt per-user API keys.
USER_API_KEY_ENCRYPTION_KEY=
```

README 说明可用 Node `crypto.randomBytes(32).toString("base64")` 生成并写入 `.env.local`。实际执行时只在本机未跟踪 `.env.local` 设置随机值，不在终端输出该值。

- [ ] **Step 13: 运行 Task 1 fresh verification**

Run:

```bash
pnpm vitest run src/features/settings/credential-crypto.test.ts src/features/settings/actions.test.ts
pnpm exec supabase test db
pnpm lint
pnpm typecheck
bash scripts/check-secrets.sh
git diff --check
```

Expected: 全部 exit 0；仓库扫描不命中真实 Key 或加密主密钥。

- [ ] **Step 14: 提交安全工作包**

```bash
git add .env.example README.md supabase/migrations/202608310019_user_ai_credentials.sql supabase/tests/00019_user_ai_credentials_rls.sql src/features/settings
git commit -m "安全：实现个人 API Key 加密存储"
```

### Task 2: 顶栏设置图标与一屏设置页

**Files:**
- Create: `src/components/layout/settings-link.tsx`
- Create: `src/features/settings/personal-openai-key-form.tsx`
- Create: `src/features/settings/personal-openai-key-form.test.tsx`
- Create: `src/app/(app)/settings/page.tsx`
- Modify: `src/components/layout/app-nav.tsx`
- Modify: `src/components/layout/app-nav-links.test.tsx`

**Interfaces:**
- Consumes: `PersonalOpenAiCredentialStatus`、`savePersonalOpenAiCredential(formData)`、`deletePersonalOpenAiCredential()`。
- Produces: `SettingsLink()`，在 `/settings` 时输出 `aria-current="page"`。
- Produces: `PersonalOpenAiKeyForm({ initialStatus })`，只保留客户端输入与 pending/result 状态，不接收任何密文或明文初始值。
- Route: `/settings` Server Component 调用 `getPersonalOpenAiCredentialStatus()` 后渲染一屏设置卡。

- [ ] **Step 1: 写导航和设置表单失败测试**

导航测试增加：

```tsx
it("设置图标进入独立设置页且不改变五个产品导航", () => {
  vi.mocked(usePathname).mockReturnValue("/settings");
  render(<SettingsLink />);
  expect(screen.getByRole("link", { name: "设置" })).toHaveAttribute("href", "/settings");
  expect(screen.getByRole("link", { name: "设置" })).toHaveAttribute("aria-current", "page");
});
```

表单测试增加未配置、已配置、保存成功清空、失败提示和删除确认：

```tsx
it("已配置状态只显示末四位并可确认删除", async () => {
  render(<PersonalOpenAiKeyForm initialStatus={configuredStatus} />);
  expect(screen.getByText(/••••1234/)).toBeVisible();
  expect(screen.queryByDisplayValue(/secret/i)).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "删除个人 Key" }));
  expect(screen.getByRole("dialog", { name: "删除个人 Key？" })).toBeVisible();
});
```

- [ ] **Step 2: 运行组件测试并确认 RED**

Run: `pnpm vitest run src/components/layout/app-nav-links.test.tsx src/features/settings/personal-openai-key-form.test.tsx`

Expected: FAIL，因为 `SettingsLink`、设置表单与路由尚不存在。

- [ ] **Step 3: 实现设置图标和顶栏落点**

`SettingsLink` 使用 `usePathname()` 与 Lucide `Settings`，复用现有 focus ring；桌面和移动共用一个 44px 图标入口。`AppNav` 将入口放在 RecordComposer 与头像之间，移动底部 `grid-cols-5` 产品导航不变。

- [ ] **Step 4: 实现一屏设置页和安全表单**

`/settings` 使用 Server Component 读取状态；客户端表单以 `useTransition` 调用 actions。密码输入固定：

```tsx
<Input
  label="OpenAI API Key"
  name="apiKey"
  type="password"
  autoComplete="off"
  value={apiKey}
  onChange={(event) => setApiKey(event.target.value)}
  maxLength={512}
  required
/>
```

成功后 `setApiKey("")` 并用 action 返回的公开 status 更新掩码。删除使用现有 Radix Dialog 二次确认；所有消息只包含固定中文文案。

- [ ] **Step 5: 运行组件测试并确认 GREEN**

Run: `pnpm vitest run src/components/layout/app-nav-links.test.tsx src/features/settings/personal-openai-key-form.test.tsx`

Expected: PASS；DOM 与测试输出都不含输入 Key。

- [ ] **Step 6: 运行 Task 2 fresh verification**

Run:

```bash
pnpm vitest run src/components/layout/app-nav-links.test.tsx src/features/settings/personal-openai-key-form.test.tsx
pnpm lint
pnpm typecheck
git diff --check
```

Expected: 全部 exit 0。

- [ ] **Step 7: 提交界面工作包**

```bash
git add src/app/'(app)'/settings src/components/layout src/features/settings/personal-openai-key-form.tsx src/features/settings/personal-openai-key-form.test.tsx
git commit -m "界面：加入个人 AI 设置入口"
```

### Task 3: 用户级 AI Provider 解析与现有 Route Handlers 接入

**Files:**
- Create: `src/features/ai/user-provider.ts`
- Create: `src/features/ai/user-provider.test.ts`
- Modify: `src/features/ai/index.ts`
- Modify: `src/features/ai/provider.test.ts`
- Modify: `src/app/api/ai/path-draft/route.ts`
- Modify: `src/app/api/ai/path-draft/route.test.ts`
- Modify: `src/app/api/ai/route-plan/route.ts`
- Modify: `src/app/api/ai/route-plan/route.test.ts`
- Modify: `src/app/api/ai/next-actions/route.ts`
- Modify: `src/app/api/ai/next-actions/route.test.ts`
- Modify: `src/app/api/ai/worldline-lite/route.ts`
- Modify: `src/app/api/ai/worldline-lite/route.test.ts`

**Interfaces:**
- Produces: `createAiProviderForUser({ userId, supabase, environment? }): Promise<AiProviderAvailability>`。
- Extends unavailable reason with `personal_credential_unavailable | credential_decryption_failed`，两者只映射为安全的既有 `AI_UNAVAILABLE` HTTP 文案。
- Consumes: `findOpenAiCredential`、`decryptPersonalApiKey` 与现有 `createAiProvider(environment)`。
- Does not modify: `createSensitiveContextAiProvider` 或三个敏感上下文 Route Handlers。

- [ ] **Step 1: 写 Provider 优先级失败测试**

```ts
it("显式 Fake 不查询个人凭据", async () => {
  const result = await createAiProviderForUser({
    userId, supabase, environment: { NODE_ENV: "test", AI_PROVIDER: "fake" },
  });
  expect(result.status).toBe("ready");
  expect(findOpenAiCredential).not.toHaveBeenCalled();
});

it("个人 Key 优先于全局 Key", async () => {
  vi.mocked(findOpenAiCredential).mockResolvedValue(storedCredential);
  vi.mocked(decryptPersonalApiKey).mockReturnValue("personal-key");
  await createAiProviderForUser({
    userId, supabase, environment: { OPENAI_API_KEY: "global-key" },
  });
  expect(OpenAiProvider).toHaveBeenCalledWith(expect.objectContaining({ apiKey: "personal-key" }));
});

it("个人凭据损坏不回退全局 Key", async () => {
  vi.mocked(findOpenAiCredential).mockResolvedValue(storedCredential);
  vi.mocked(decryptPersonalApiKey).mockImplementation(() => { throw new Error("corrupt"); });
  await expect(createAiProviderForUser({ userId, supabase, environment: { OPENAI_API_KEY: "global-key" } }))
    .resolves.toEqual({ status: "unavailable", reason: "credential_decryption_failed" });
});
```

另测无个人行时使用全局 Key、两者缺失返回 `missing_api_key`、数据库查询失败不消耗全局额度，以及敏感 Provider 仍返回 `sensitive_context_disabled`。

- [ ] **Step 2: 运行 Provider 测试并确认 RED**

Run: `pnpm vitest run src/features/ai/user-provider.test.ts src/features/ai/provider.test.ts`

Expected: FAIL，因为 `createAiProviderForUser` 尚不存在。

- [ ] **Step 3: 实现异步用户 Provider 解析**

```ts
export async function createAiProviderForUser({
  userId,
  supabase,
  environment = process.env,
}: CreateAiProviderForUserOptions): Promise<AiProviderAvailability> {
  if (environment.AI_PROVIDER?.trim() === "fake") {
    return createAiProvider(environment);
  }

  const credential = await findOpenAiCredential(supabase, userId);
  if (!credential) return createAiProvider(environment);

  try {
    const apiKey = decryptPersonalApiKey(credential, userId, environment);
    return createAiProvider({ ...environment, OPENAI_API_KEY: apiKey });
  } catch {
    return { status: "unavailable", reason: "credential_decryption_failed" };
  }
}
```

Store 查询要区分“没有行”和“查询失败”；只有没有行才回退全局。

- [ ] **Step 4: 运行 Provider 测试并确认 GREEN**

Run: `pnpm vitest run src/features/ai/user-provider.test.ts src/features/ai/provider.test.ts`

Expected: PASS，敏感上下文既有断言保持通过。

- [ ] **Step 5: 先修改四个 Route Handler 测试并确认 RED**

将非敏感路由测试 mock 改为 `createAiProviderForUser`，并新增参数断言：

```ts
expect(createAiProviderForUser).toHaveBeenCalledWith(expect.objectContaining({
  userId: "user-1",
  supabase: expect.anything(),
}));
```

Run:

```bash
pnpm vitest run src/app/api/ai/path-draft/route.test.ts src/app/api/ai/route-plan/route.test.ts src/app/api/ai/next-actions/route.test.ts src/app/api/ai/worldline-lite/route.test.ts
```

Expected: FAIL，因为路由仍调用同步 `createAiProvider()`。

- [ ] **Step 6: 接入四个非敏感 AI Route Handlers**

每个路由在 `auth.getUser()` 成功后使用同一个 Supabase 会话：

```ts
const availability = await createAiProviderForUser({
  userId: user.id,
  supabase,
});
```

保持原有输入校验、上下文最小化、timeout、Schema 错误和 HTTP 文案；不要改敏感上下文三个路由。

- [ ] **Step 7: 运行路由测试并确认 GREEN**

Run:

```bash
pnpm vitest run src/features/ai/user-provider.test.ts src/features/ai/provider.test.ts src/app/api/ai/path-draft/route.test.ts src/app/api/ai/route-plan/route.test.ts src/app/api/ai/next-actions/route.test.ts src/app/api/ai/worldline-lite/route.test.ts src/app/api/ai/profile-candidates/route.test.ts src/app/api/ai/life-relations/route.test.ts src/app/api/ai/digital-self-question/route.test.ts
```

Expected: 全部 PASS，三个敏感 Route 测试证明安全门无回归。

- [ ] **Step 8: 运行 Task 3 fresh verification**

Run:

```bash
pnpm lint
pnpm typecheck
pnpm test
bash scripts/check-secrets.sh
git diff --check
```

Expected: 全部 exit 0，完整测试输出不包含任何个人 Key。

- [ ] **Step 9: 提交 Provider 工作包**

```bash
git add src/features/ai src/app/api/ai/path-draft src/app/api/ai/route-plan src/app/api/ai/next-actions src/app/api/ai/worldline-lite
git commit -m "功能：接入个人 OpenAI API Key"
```

### Task 4: 浏览器验收、全量验证与发布证据

**Files:**
- Create: `e2e/personal-openai-settings.spec.ts`
- Create: `docs/releases/2026-08-31_personal-openai-settings-verification.md`
- Modify: implementation files only if verification exposes a scoped defect

**Interfaces:**
- Consumes: `/settings`、设置图标、公开状态与删除确认。
- Produces: 1440×900 与 390×844 可访问性证据，以及全部规定命令的新鲜结果。
- Does not consume: 真实 OpenAI Key；E2E 不提交真实凭据。

- [ ] **Step 1: 写设置入口 E2E 验收并确认 RED**

```ts
for (const viewport of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const) {
  test(`个人 AI 设置：${viewport.name}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await signUpForPlatform(page, `personal-ai-${viewport.name}`);
    await page.getByRole("link", { name: "设置" }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(page.getByRole("heading", { level: 1, name: "设置" })).toBeVisible();
    await expect(page.getByLabel("OpenAI API Key")).toHaveAttribute("type", "password");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
}
```

先在 Task 2 代码未加载或服务未重启的隔离测试环境运行，确认缺少入口时失败；若当前开发服务器热更新后已存在入口，则用测试分支基线提交前的 route 缺失证据作为 RED 记录，不弱化断言。

- [ ] **Step 2: 完成必要的响应式与无障碍修正**

只修复 E2E 暴露的设置页布局、焦点、命名或溢出问题；不改变密钥业务边界。桌面页面级滚动差值不超过 1px，移动端允许自然纵向滚动但无横向溢出。

- [ ] **Step 3: 本地运行时安全配置与冒烟**

在未跟踪 `.env.local` 中补充一次生成的 `USER_API_KEY_ENCRYPTION_KEY`，重启开发服务器。手动确认：设置页可打开、输入框不回填、无真实 Key 时不会误报“已配置”。不在命令输出、截图或验收文档写入主密钥。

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

Expected: 全部 exit 0；记录实际测试数量与耗时，未使用真实 OpenAI Key 的线上验证不得宣称完成。

- [ ] **Step 5: 编写验收记录**

`2026-08-31_personal-openai-settings-verification.md` 逐项记录：

- 四个工作包对应 commit。
- 每条实际命令、exit code、测试数量和耗时。
- 1440×900 / 390×844 E2E 结果。
- RLS 用户隔离、密文篡改、个人优先、全局回退和敏感上下文禁用证据。
- 明确说明 E2E 使用测试边界，未保存或输出真实个人 Key。

- [ ] **Step 6: 提交验收工作包**

```bash
git add e2e/personal-openai-settings.spec.ts docs/releases/2026-08-31_personal-openai-settings-verification.md
git commit -m "验证：完成个人 AI 设置安全验收"
```

## Plan Self-Review

- Spec coverage: 设置入口、一屏 UI、AES-GCM/AAD、主密钥、OpenAI 保存前验证、每用户 RLS、替换/删除、个人优先/全局回退、损坏不回退、敏感上下文保持禁用、响应式和全量验证均有明确 Task。
- Placeholder scan: 无 TBD、TODO、implement later、“同 Task N”或未定义接口。
- Type consistency: `EncryptedCredential`、`PersonalOpenAiCredentialStatus`、`CredentialActionResult` 与 `createAiProviderForUser` 的名称和职责在生产者与消费者任务中一致。
- Scope: 不新增 Provider、模型设置、Base URL、服务角色、Vault 或 AI 能力；所有改动服务于已批准的个人 OpenAI Key 设置。
