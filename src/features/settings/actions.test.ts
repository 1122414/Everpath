import { randomBytes } from "node:crypto";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createServerClient } from "@/lib/supabase/server";

import {
  deletePersonalOpenAiCredential,
  getPersonalOpenAiCredentialStatus,
  savePersonalOpenAiCredential,
} from "./actions";
import { decryptPersonalApiKey, encryptPersonalApiKey } from "./credential-crypto";
import {
  findOpenAiCredential,
  removeOpenAiCredential,
  upsertOpenAiCredential,
} from "./credential-store";
import { validateOpenAiApiKey } from "./openai-key-validator";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("./credential-store", () => ({
  findOpenAiCredential: vi.fn(),
  removeOpenAiCredential: vi.fn(),
  upsertOpenAiCredential: vi.fn(),
}));
vi.mock("./openai-key-validator", () => ({ validateOpenAiApiKey: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const userId = "23000000-0000-4000-8000-000000000001";
const apiKey = "sk-valid-personal-key";
const masterKey = randomBytes(32).toString("base64");

function formData(value: string) {
  const data = new FormData();
  data.set("apiKey", value);
  return data;
}

function authenticatedClient(currentUserId: string | null = userId) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: currentUserId ? { id: currentUserId } : null },
      }),
    },
  };
}

describe("personal OpenAI credential actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("USER_API_KEY_ENCRYPTION_KEY", masterKey);
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.mocked(createServerClient).mockResolvedValue(authenticatedClient() as never);
    vi.mocked(findOpenAiCredential).mockResolvedValue(null);
    vi.mocked(upsertOpenAiCredential).mockResolvedValue(undefined);
    vi.mocked(removeOpenAiCredential).mockResolvedValue(undefined);
    vi.mocked(validateOpenAiApiKey).mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("只有验证成功才加密并写入当前用户", async () => {
    const result = await savePersonalOpenAiCredential(formData(apiKey));

    expect(result).toEqual(expect.objectContaining({
      ok: true,
      status: expect.objectContaining({ configured: true, keyHint: "-key" }),
    }));
    expect(validateOpenAiApiKey).toHaveBeenCalledWith(apiKey);

    const stored = vi.mocked(upsertOpenAiCredential).mock.calls[0]?.[1];
    expect(stored).toEqual(expect.objectContaining({
      userId,
      provider: "openai",
      keyHint: "-key",
      encryptionVersion: 1,
    }));
    expect(JSON.stringify(stored)).not.toContain(apiKey);
    expect(decryptPersonalApiKey(stored!, userId, {
      USER_API_KEY_ENCRYPTION_KEY: masterKey,
    })).toBe(apiKey);
  });

  it("验证失败不加密也不写数据库", async () => {
    vi.mocked(validateOpenAiApiKey).mockResolvedValue({ ok: false, reason: "invalid" });

    const result = await savePersonalOpenAiCredential(formData("sk-invalid-personal-key"));

    expect(result).toEqual({ ok: false, message: "这个 API Key 无效或没有访问权限。" });
    expect(upsertOpenAiCredential).not.toHaveBeenCalled();
  });

  it("拒绝未登录、过短与过长输入且不调用 OpenAI", async () => {
    vi.mocked(createServerClient).mockResolvedValueOnce(authenticatedClient(null) as never);
    await expect(savePersonalOpenAiCredential(formData(apiKey))).resolves.toEqual({
      ok: false,
      message: "登录已过期，请重新登录。",
    });

    await expect(savePersonalOpenAiCredential(formData("short"))).resolves.toEqual(
      expect.objectContaining({ ok: false, fieldErrors: expect.any(Object) }),
    );
    await expect(savePersonalOpenAiCredential(formData("k".repeat(513)))).resolves.toEqual(
      expect.objectContaining({ ok: false, fieldErrors: expect.any(Object) }),
    );

    expect(validateOpenAiApiKey).not.toHaveBeenCalled();
  });

  it("验证成功但主密钥缺失时不写数据库", async () => {
    vi.stubEnv("USER_API_KEY_ENCRYPTION_KEY", "");

    await expect(savePersonalOpenAiCredential(formData(apiKey))).resolves.toEqual({
      ok: false,
      message: "个人 Key 加密尚未配置，请联系部署管理员。",
    });
    expect(upsertOpenAiCredential).not.toHaveBeenCalled();
  });

  it("公开状态只返回掩码与验证时间", async () => {
    const encrypted = encryptPersonalApiKey(apiKey, userId, {
      USER_API_KEY_ENCRYPTION_KEY: masterKey,
    });
    vi.mocked(findOpenAiCredential).mockResolvedValue({
      ...encrypted,
      userId,
      provider: "openai",
      keyHint: "-key",
      validatedAt: "2026-08-31T00:00:00.000Z",
    });

    const status = await getPersonalOpenAiCredentialStatus();

    expect(status).toEqual({
      configured: true,
      keyHint: "-key",
      validatedAt: "2026-08-31T00:00:00.000Z",
      fallbackAvailable: false,
    });
    expect(JSON.stringify(status)).not.toContain(apiKey);
    expect(JSON.stringify(status)).not.toContain(encrypted.encryptedSecret);
  });

  it("删除只使用当前用户身份并恢复全局回退状态", async () => {
    vi.stubEnv("OPENAI_API_KEY", "global-provider-key");

    const result = await deletePersonalOpenAiCredential();

    expect(removeOpenAiCredential).toHaveBeenCalledWith(expect.anything(), userId);
    expect(result).toEqual({
      ok: true,
      message: "个人 Key 已删除，将使用服务器默认配置。",
      status: {
        configured: false,
        keyHint: null,
        validatedAt: null,
        fallbackAvailable: true,
      },
    });
  });
});
