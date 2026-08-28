import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAiProvider } from "@/features/ai";
import { AiProviderTimeoutError } from "@/features/ai/provider";
import {
  getWorldlineContext,
  saveWorldlineSession,
} from "@/features/worldline/queries";
import { createServerClient } from "@/lib/supabase/server";

import { POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("@/features/worldline/queries", () => ({
  getWorldlineContext: vi.fn(),
  saveWorldlineSession: vi.fn(),
}));
vi.mock("@/features/ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/ai")>();
  return { ...actual, createAiProvider: vi.fn() };
});

const user = { id: "80000000-0000-4000-8000-000000000001" };
const context = {
  profile: {
    id: user.id,
    lifeStage: "职业初期",
    currentSelf: "正在成为稳定的创作者",
  },
  paths: Array.from({ length: 5 }, (_, index) => ({
    id: `81000000-0000-4000-8000-00000000000${index}`,
    title: `Path ${index}`,
    goal: `目标 ${index}`,
  })),
  records: Array.from({ length: 7 }, (_, index) => ({
    id: `82000000-0000-4000-8000-00000000000${index}`,
    type: "belief" as const,
    content: `真实记录 ${index}`,
  })),
};

const providerResult = {
  role: "霓虹档案修复师",
  explanation: "你持续整理真实经历，因此善于在噪声里找出路径。",
  realReferences: [
    { sourceType: "path" as const, sourceIndex: 0, summary: "模型改写的摘要" },
    { sourceType: "record" as const, sourceIndex: 0, summary: "模型改写的记录" },
  ],
  simulation: "你在雨夜接下一份损坏记忆的修复委托。",
};

const savedSession = {
  id: "83000000-0000-4000-8000-000000000001",
  presetWorld: "cyberpunk" as const,
  realReferences: [
    {
      sourceType: "path" as const,
      sourceId: context.paths[0].id,
      summary: "Path 0：目标 0",
    },
    {
      sourceType: "record" as const,
      sourceId: context.records[0].id,
      summary: "一个新的认识：真实记录 0",
    },
  ],
  role: providerResult.role,
  explanation: providerResult.explanation,
  simulation: providerResult.simulation,
  createdAt: "2026-08-28T12:00:00Z",
};

function request(body: unknown) {
  return new Request("http://localhost/api/ai/worldline-lite", {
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

describe("POST /api/ai/worldline-lite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authenticate();
  });

  it("先拒绝未登录请求", async () => {
    authenticate(false);
    const response = await POST(request({ presetWorld: "magic" }));

    expect(response.status).toBe(401);
    expect(getWorldlineContext).not.toHaveBeenCalled();
    expect(createAiProvider).not.toHaveBeenCalled();
  });

  it("拒绝非预设世界", async () => {
    const response = await POST(request({ presetWorld: "custom-world" }));

    expect(response.status).toBe(400);
    expect(getWorldlineContext).not.toHaveBeenCalled();
  });

  it("档案信息不足时返回可恢复状态且不调用 Provider", async () => {
    vi.mocked(getWorldlineContext).mockResolvedValue({
      profile: { id: user.id, lifeStage: null, currentSelf: null },
      paths: [],
      records: [],
    });

    const response = await POST(request({ presetWorld: "magic" }));

    expect(response.status).toBe(422);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "INSUFFICIENT_PROFILE",
        message: "先补充一条 Path、人生记录或“此刻的我”，再开始推演。",
      },
    });
    expect(createAiProvider).not.toHaveBeenCalled();
    expect(saveWorldlineSession).not.toHaveBeenCalled();
  });

  it("只向 Provider 发送有界上下文，并用真实来源替换模型摘要后保存", async () => {
    const generateWorldlineLite = vi.fn().mockResolvedValue(providerResult);
    vi.mocked(getWorldlineContext).mockResolvedValue(context);
    vi.mocked(createAiProvider).mockReturnValue({
      status: "ready",
      provider: { generateWorldlineLite } as never,
    });
    vi.mocked(saveWorldlineSession).mockResolvedValue(savedSession);

    const response = await POST(request({ presetWorld: "cyberpunk" }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ session: savedSession });
    expect(generateWorldlineLite).toHaveBeenCalledWith(
      {
        presetWorld: "赛博都市",
        profileSummary: "人生阶段：职业初期；此刻的我：正在成为稳定的创作者",
        pathSummaries: [
          "Path 0：目标 0",
          "Path 1：目标 1",
          "Path 2：目标 2",
          "Path 3：目标 3",
        ],
        recentRecords: [
          "一个新的认识：真实记录 0",
          "一个新的认识：真实记录 1",
          "一个新的认识：真实记录 2",
          "一个新的认识：真实记录 3",
          "一个新的认识：真实记录 4",
          "一个新的认识：真实记录 5",
        ],
      },
      expect.any(AbortSignal),
    );
    expect(saveWorldlineSession).toHaveBeenCalledWith(
      user.id,
      expect.objectContaining({
        presetWorld: "cyberpunk",
        realReferences: savedSession.realReferences,
      }),
    );
  });

  it("Provider 超时或返回越界引用时不保存半成品会话", async () => {
    vi.mocked(getWorldlineContext).mockResolvedValue(context);
    vi.mocked(createAiProvider)
      .mockReturnValueOnce({
        status: "ready",
        provider: {
          generateWorldlineLite: vi
            .fn()
            .mockRejectedValue(new AiProviderTimeoutError()),
        } as never,
      })
      .mockReturnValueOnce({
        status: "ready",
        provider: {
          generateWorldlineLite: vi.fn().mockResolvedValue({
            ...providerResult,
            realReferences: [
              { sourceType: "record", sourceIndex: 99, summary: "越界" },
            ],
          }),
        } as never,
      });

    const timeoutResponse = await POST(request({ presetWorld: "magic" }));
    const invalidResponse = await POST(request({ presetWorld: "medieval" }));

    expect(timeoutResponse.status).toBe(504);
    expect(invalidResponse.status).toBe(502);
    expect(saveWorldlineSession).not.toHaveBeenCalled();
  });

  it("会话保存失败时返回可恢复错误", async () => {
    vi.mocked(getWorldlineContext).mockResolvedValue(context);
    vi.mocked(createAiProvider).mockReturnValue({
      status: "ready",
      provider: {
        generateWorldlineLite: vi.fn().mockResolvedValue(providerResult),
      } as never,
    });
    vi.mocked(saveWorldlineSession).mockRejectedValue(new Error("RLS details"));

    const response = await POST(request({ presetWorld: "cyberpunk" }));
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.error.code).toBe("SESSION_SAVE_FAILED");
    expect(JSON.stringify(body)).not.toContain("RLS details");
  });
});
