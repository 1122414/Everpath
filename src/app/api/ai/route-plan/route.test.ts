import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAiProvider } from "@/features/ai";
import { AiProviderTimeoutError } from "@/features/ai/provider";
import { getRoutePlanContext } from "@/features/companion/context";
import { createServerClient } from "@/lib/supabase/server";

import { POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("@/features/companion/context", () => ({ getRoutePlanContext: vi.fn() }));
vi.mock("@/features/ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/ai")>();
  return { ...actual, createAiProvider: vi.fn() };
});

const user = { id: "90000000-0000-4000-8000-000000000001" };
const pathId = "91000000-0000-4000-8000-000000000001";
const context = {
  path: {
    id: pathId,
    title: "吉他之径",
    type: "skill" as const,
    goal: "完整演奏三首歌",
    currentStage: {
      id: "92000000-0000-4000-8000-000000000001",
      title: "基础节奏",
      learningContent: "练习稳定节拍",
      evidenceGuidance: "保存一次录音",
    },
  },
  recentTraces: Array.from({ length: 7 }, (_, index) => ({
    id: `93000000-0000-4000-8000-00000000000${index}`,
    content: `近期足迹 ${index}`,
    happenedAt: `2026-08-${String(index + 20).padStart(2, "0")}T08:00:00Z`,
  })),
};
const planningContext = {
  currentLevel: "会两个和弦",
  weeklyMinutes: 180,
  learningPreference: "practice" as const,
  relevantExperience: "使用过节拍器",
};
const draft = {
  goal: context.path.goal,
  capabilities: ["节奏稳定", "完整演奏"],
  stages: [
    {
      order: 1,
      title: "稳定节拍",
      learningContent: "用节拍器练习",
      practiceActions: ["完成一次慢速练习"],
      evidenceGuidance: "保存一段录音",
    },
    {
      order: 2,
      title: "完整演奏",
      learningContent: "串联歌曲结构",
      practiceActions: ["完整演奏一首歌"],
      evidenceGuidance: "保存完整录音",
    },
  ],
  contextSummary: "基于当前阶段和最近足迹。",
  uncertainties: ["仍需用下一次实践验证。"],
};

function request(body: unknown) {
  return new Request("http://localhost/api/ai/route-plan", {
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
    from: vi.fn(),
    rpc: vi.fn(),
  } as never);
}

describe("POST /api/ai/route-plan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authenticate();
    vi.mocked(getRoutePlanContext).mockResolvedValue(context);
  });

  it("在读取 Path 或调用 Provider 前拒绝未登录请求", async () => {
    authenticate(false);

    const response = await POST(request({ pathId, context: planningContext }));

    expect(response.status).toBe(401);
    expect(getRoutePlanContext).not.toHaveBeenCalled();
    expect(createAiProvider).not.toHaveBeenCalled();
  });

  it("拒绝越界规划输入且不读取 Path", async () => {
    const response = await POST(
      request({ pathId, context: { ...planningContext, weeklyMinutes: 10 } }),
    );

    expect(response.status).toBe(400);
    expect(getRoutePlanContext).not.toHaveBeenCalled();
    expect(createAiProvider).not.toHaveBeenCalled();
  });

  it("Path 不可见时返回信息不足且不调用 Provider", async () => {
    vi.mocked(getRoutePlanContext).mockResolvedValue(null);

    const response = await POST(request({ pathId, context: planningContext }));

    expect(response.status).toBe(422);
    expect(createAiProvider).not.toHaveBeenCalled();
  });

  it("只发送当前 Path 和最多六条 Trace，返回 Draft 且不写数据库", async () => {
    const generateRoutePlan = vi.fn().mockResolvedValue(draft);
    vi.mocked(createAiProvider).mockReturnValue({
      status: "ready",
      provider: { generateRoutePlan } as never,
    });
    const client = await createServerClient();

    const response = await POST(request({ pathId, context: planningContext }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ draft });
    expect(getRoutePlanContext).toHaveBeenCalledWith(user.id, pathId);
    expect(generateRoutePlan).toHaveBeenCalledWith(
      {
        path: {
          id: pathId,
          title: "吉他之径",
          type: "skill",
          goal: "完整演奏三首歌",
          currentStage: {
            title: "基础节奏",
            learningContent: "练习稳定节拍",
            evidenceGuidance: "保存一次录音",
          },
        },
        context: planningContext,
        recentTraces: context.recentTraces.slice(0, 6).map(({ content, happenedAt }) => ({
          content,
          happenedAt,
        })),
      },
      expect.any(AbortSignal),
    );
    expect(client.from).not.toHaveBeenCalled();
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it("把 Provider 不可用、超时和非法输出映射为可恢复错误", async () => {
    vi.mocked(createAiProvider)
      .mockReturnValueOnce({ status: "unavailable", reason: "missing_api_key" })
      .mockReturnValueOnce({
        status: "ready",
        provider: {
          generateRoutePlan: vi.fn().mockRejectedValue(new AiProviderTimeoutError()),
        } as never,
      })
      .mockReturnValueOnce({
        status: "ready",
        provider: {
          generateRoutePlan: vi.fn().mockResolvedValue({
            ...draft,
            stages: [{ ...draft.stages[0], order: 2 }],
          }),
        } as never,
      });

    const unavailable = await POST(request({ pathId, context: planningContext }));
    const timeout = await POST(request({ pathId, context: planningContext }));
    const invalid = await POST(request({ pathId, context: planningContext }));

    expect(unavailable.status).toBe(503);
    expect(timeout.status).toBe(504);
    expect(invalid.status).toBe(502);
    await expect(invalid.json()).resolves.toEqual({
      error: {
        code: "AI_INVALID_OUTPUT",
        message: "这次路线草案无法使用，请重试或保留原路线。",
      },
    });
  });
});
