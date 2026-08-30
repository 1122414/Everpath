import { describe, expect, it, vi } from "vitest";

import { validateOpenAiApiKey } from "./openai-key-validator";

describe("validateOpenAiApiKey", () => {
  it("使用不含 Prompt 的模型列表请求验证 Key", async () => {
    const list = vi.fn().mockResolvedValue({ data: [] });

    await expect(validateOpenAiApiKey("sk-valid-key", {
      createClient: () => ({ models: { list } }),
    })).resolves.toEqual({ ok: true });

    expect(list).toHaveBeenCalledWith(expect.objectContaining({
      signal: expect.any(AbortSignal),
    }));
  });

  it("把认证与权限拒绝映射为无效 Key", async () => {
    for (const status of [401, 403]) {
      const list = vi.fn().mockRejectedValue({ status });

      await expect(validateOpenAiApiKey("sk-rejected-key", {
        createClient: () => ({ models: { list } }),
      })).resolves.toEqual({ ok: false, reason: "invalid" });
    }
  });

  it("在超时后中止验证且不把不确定状态当作成功", async () => {
    const list = vi.fn(({ signal }: { signal?: AbortSignal }) => new Promise(
      (_resolve, reject) => signal?.addEventListener("abort", () => reject(
        new DOMException("aborted", "AbortError"),
      )),
    ));

    await expect(validateOpenAiApiKey("sk-timeout-key", {
      timeoutMs: 5,
      createClient: () => ({ models: { list } }),
    })).resolves.toEqual({ ok: false, reason: "timeout" });
  });

  it("把其他 OpenAI 错误映射为 Provider 错误", async () => {
    const list = vi.fn().mockRejectedValue({ status: 429 });

    await expect(validateOpenAiApiKey("sk-rate-limited-key", {
      createClient: () => ({ models: { list } }),
    })).resolves.toEqual({ ok: false, reason: "provider_error" });
  });
});
