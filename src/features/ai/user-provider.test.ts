import { randomBytes } from "node:crypto";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { encryptPersonalApiKey } from "@/features/settings/credential-crypto";
import { findOpenAiCredential } from "@/features/settings/credential-store";

import { createAiProviderForUser } from "./user-provider";

vi.mock("@/features/settings/credential-store", () => ({
  findOpenAiCredential: vi.fn(),
}));

const userId = "24000000-0000-4000-8000-000000000001";
const masterKey = randomBytes(32).toString("base64");
const supabase = {} as never;

function selectedKeyProvider(environment: Record<string, string | undefined>) {
  if (environment.AI_PROVIDER === "fake") {
    return {
      status: "ready" as const,
      provider: { selectedKey: "fake" } as never,
    };
  }
  if (!environment.OPENAI_API_KEY) {
    return { status: "unavailable" as const, reason: "missing_api_key" as const };
  }
  return {
    status: "ready" as const,
    provider: { selectedKey: environment.OPENAI_API_KEY } as never,
  };
}

function storedPersonalCredential(apiKey: string) {
  return {
    ...encryptPersonalApiKey(apiKey, userId, {
      USER_API_KEY_ENCRYPTION_KEY: masterKey,
    }),
    userId,
    provider: "openai" as const,
    keyHint: apiKey.slice(-4),
    validatedAt: "2026-08-31T00:00:00.000Z",
  };
}

describe("createAiProviderForUser", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("显式 Fake 不读取个人凭据", async () => {
    const result = await createAiProviderForUser({
      userId,
      supabase,
      environment: { NODE_ENV: "test", AI_PROVIDER: "fake" },
      createProvider: selectedKeyProvider,
    });

    expect(result.status).toBe("ready");
    expect(findOpenAiCredential).not.toHaveBeenCalled();
  });

  it("个人 Key 优先于全局 Key", async () => {
    vi.mocked(findOpenAiCredential).mockResolvedValue(
      storedPersonalCredential("personal-provider-key"),
    );

    const result = await createAiProviderForUser({
      userId,
      supabase,
      environment: {
        OPENAI_API_KEY: "global-provider-key",
        USER_API_KEY_ENCRYPTION_KEY: masterKey,
      },
      createProvider: selectedKeyProvider,
    });

    expect(result).toEqual({
      status: "ready",
      provider: { selectedKey: "personal-provider-key" },
    });
  });

  it("没有个人凭据时回退全局 Key", async () => {
    vi.mocked(findOpenAiCredential).mockResolvedValue(null);

    const result = await createAiProviderForUser({
      userId,
      supabase,
      environment: { OPENAI_API_KEY: "global-provider-key" },
      createProvider: selectedKeyProvider,
    });

    expect(result).toEqual({
      status: "ready",
      provider: { selectedKey: "global-provider-key" },
    });
  });

  it("个人凭据损坏时不回退全局 Key", async () => {
    const stored = storedPersonalCredential("personal-provider-key");
    vi.mocked(findOpenAiCredential).mockResolvedValue({
      ...stored,
      authenticationTag: randomBytes(16).toString("base64"),
    });

    await expect(createAiProviderForUser({
      userId,
      supabase,
      environment: {
        OPENAI_API_KEY: "global-provider-key",
        USER_API_KEY_ENCRYPTION_KEY: masterKey,
      },
      createProvider: selectedKeyProvider,
    })).resolves.toEqual({
      status: "unavailable",
      reason: "credential_decryption_failed",
    });
  });

  it("凭据查询失败时不回退全局额度", async () => {
    vi.mocked(findOpenAiCredential).mockRejectedValue(new Error("database unavailable"));

    await expect(createAiProviderForUser({
      userId,
      supabase,
      environment: { OPENAI_API_KEY: "global-provider-key" },
      createProvider: selectedKeyProvider,
    })).resolves.toEqual({
      status: "unavailable",
      reason: "personal_credential_unavailable",
    });
  });

  it("个人与全局 Key 都缺失时保持明确不可用", async () => {
    vi.mocked(findOpenAiCredential).mockResolvedValue(null);

    await expect(createAiProviderForUser({
      userId,
      supabase,
      environment: {},
      createProvider: selectedKeyProvider,
    })).resolves.toEqual({
      status: "unavailable",
      reason: "missing_api_key",
    });
  });
});
