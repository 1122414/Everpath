import { beforeEach, describe, expect, it, vi } from "vitest";

import { createSensitiveContextAiProvider } from "@/features/ai";
import { AiProviderTimeoutError } from "@/features/ai/provider";
import {
  getProfileCandidateContext,
  saveProfileCandidates,
} from "@/features/digital-self/queries";
import { createServerClient } from "@/lib/supabase/server";

import { POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("@/features/digital-self/queries", () => ({
  getProfileCandidateContext: vi.fn(),
  saveProfileCandidates: vi.fn(),
}));
vi.mock("@/features/ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/ai")>();
  return { ...actual, createSensitiveContextAiProvider: vi.fn() };
});

const user = { id: "12000000-0000-4000-8000-000000000001" };
const evidence = Array.from({ length: 13 }, (_, index) => ({
  type: "record" as const,
  id: `12300000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  label: `证据 ${index + 1}`,
  summary: `第 ${index + 1} 条真实记录`,
  happenedAt: `2026-08-${String(index + 1).padStart(2, "0")}T08:00:00Z`,
}));
const result = {
  candidates: [
    {
      category: "skill" as const,
      statement: "多次记录支持表达结构正在改善",
      normalizedTopic: "表达结构改善",
      classification: "evidence_inference" as const,
      usedEvidenceIndexes: [0, 1],
      limitation: "仍需后续实践继续验证",
    },
  ],
};

function request(body: unknown) {
  return new Request("http://localhost/api/ai/profile-candidates", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function authenticate(authenticated = true) {
  vi.mocked(createServerClient).mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: authenticated ? user : null },
        error: null,
      }),
    },
  } as never);
}

describe("POST /api/ai/profile-candidates", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authenticate();
    vi.mocked(getProfileCandidateContext).mockResolvedValue(evidence);
    vi.mocked(saveProfileCandidates).mockResolvedValue(["item-1"]);
    vi.mocked(createSensitiveContextAiProvider).mockReturnValue({
      status: "ready",
      provider: {
        generateProfileCandidates: vi.fn().mockResolvedValue(result),
      } as never,
    });
  });

  it("未登录和额外客户端字段都不会读取私人上下文或调用 Provider", async () => {
    authenticate(false);
    const unauthorized = await POST(request({}));
    authenticate();
    const invalid = await POST(request({ evidence: ["客户端不能指定"] }));

    expect(unauthorized.status).toBe(401);
    expect(invalid.status).toBe(400);
    expect(getProfileCandidateContext).not.toHaveBeenCalled();
    expect(createSensitiveContextAiProvider).not.toHaveBeenCalled();
  });

  it("只发送最多十二条服务器证据，验证引用后原子保存", async () => {
    const generateProfileCandidates = vi.fn().mockResolvedValue(result);
    vi.mocked(createSensitiveContextAiProvider).mockReturnValue({
      status: "ready",
      provider: { generateProfileCandidates } as never,
    });

    const response = await POST(request({}));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      result,
      createdIds: ["item-1"],
    });
    expect(generateProfileCandidates).toHaveBeenCalledWith(
      { evidence: evidence.slice(0, 12) },
      expect.any(AbortSignal),
    );
    expect(saveProfileCandidates).toHaveBeenCalledWith({
      candidates: result.candidates,
      evidence: evidence.slice(0, 12),
    });
  });

  it("无证据、Provider 不可用和超时返回局部可恢复错误", async () => {
    vi.mocked(getProfileCandidateContext).mockResolvedValueOnce([]);
    const missing = await POST(request({}));

    vi.mocked(getProfileCandidateContext).mockResolvedValue(evidence);
    vi.mocked(createSensitiveContextAiProvider)
      .mockReturnValueOnce({ status: "unavailable", reason: "missing_api_key" })
      .mockReturnValueOnce({
        status: "ready",
        provider: {
          generateProfileCandidates: vi.fn().mockRejectedValue(new AiProviderTimeoutError()),
        } as never,
      });
    const unavailable = await POST(request({}));
    const timeout = await POST(request({}));

    expect(missing.status).toBe(422);
    expect(unavailable.status).toBe(503);
    expect(timeout.status).toBe(504);
  });

  it("非法引用不会保存，批量持久化失败不泄露数据库细节", async () => {
    vi.mocked(createSensitiveContextAiProvider)
      .mockReturnValueOnce({
        status: "ready",
        provider: {
          generateProfileCandidates: vi.fn().mockResolvedValue({
            candidates: [{ ...result.candidates[0], usedEvidenceIndexes: [12, 11] }],
          }),
        } as never,
      })
      .mockReturnValueOnce({
        status: "ready",
        provider: { generateProfileCandidates: vi.fn().mockResolvedValue(result) } as never,
      });

    const invalid = await POST(request({}));
    expect(invalid.status).toBe(502);
    expect(saveProfileCandidates).not.toHaveBeenCalled();

    vi.mocked(saveProfileCandidates).mockRejectedValue(new Error("private RLS detail"));
    const persistenceFailure = await POST(request({}));
    expect(persistenceFailure.status).toBe(503);
    await expect(persistenceFailure.json()).resolves.toMatchObject({
      error: { code: "PERSISTENCE_FAILED" },
    });
  });
});
