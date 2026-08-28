import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAiProvider } from "@/features/ai";
import { AiProviderTimeoutError } from "@/features/ai/provider";
import { getRoutePlanContext } from "@/features/companion/context";
import { saveSuggestionSession } from "@/features/companion/queries";
import { createServerClient } from "@/lib/supabase/server";

import { POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({ createServerClient: vi.fn() }));
vi.mock("@/features/companion/context", () => ({ getRoutePlanContext: vi.fn() }));
vi.mock("@/features/companion/queries", () => ({ saveSuggestionSession: vi.fn() }));
vi.mock("@/features/ai", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/ai")>();
  return { ...actual, createAiProvider: vi.fn() };
});

const user = { id: "a0000000-0000-4000-8000-000000000001" };
const pathId = "a1000000-0000-4000-8000-000000000001";
const stageId = "a2000000-0000-4000-8000-000000000001";
const context = {
  path: {
    id: pathId,
    title: "吉他之径",
    type: "skill" as const,
    goal: "完整演奏一首歌",
    currentStage: {
      id: stageId,
      title: "稳定节拍",
      learningContent: "用节拍器建立节奏",
      evidenceGuidance: "保存一次录音",
    },
  },
  recentTraces: Array.from({ length: 7 }, (_, index) => ({
    id: `a3000000-0000-4000-8000-00000000000${index}`,
    content: `近期足迹 ${index}`,
    happenedAt: `2026-08-${String(index + 20).padStart(2, "0")}T08:00:00Z`,
  })),
};
const result = {
  contextNote: "结合当前阶段和最近一次真实足迹。",
  usedTraceIndexes: [0],
  actions: [
    {
      title: "完成一次慢速节拍练习",
      why: "为当前阶段建立可回听反馈。",
      minutes: 20,
      evidencePrompt: "记录最容易中断的小节。",
    },
    {
      title: "回听并标记调整点",
      why: "把反馈变成下一次行动。",
      minutes: 15,
      evidencePrompt: "写下一个保留点和一个调整点。",
    },
  ],
};

function request(body: unknown) {
  return new Request("http://localhost/api/ai/next-actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function authenticate(authenticated = true) {
  vi.mocked(createServerClient).mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: authenticated ? user : null }, error: null }),
    },
  } as never);
}

describe("POST /api/ai/next-actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authenticate();
    vi.mocked(getRoutePlanContext).mockResolvedValue(context);
    vi.mocked(saveSuggestionSession).mockResolvedValue("session-1");
  });

  it("未登录或分钟数越界时不读取 Path、不调用 Provider", async () => {
    authenticate(false);
    const unauthorized = await POST(request({ pathId, availableMinutes: 45 }));
    authenticate();
    const invalid = await POST(request({ pathId, availableMinutes: 4 }));

    expect(unauthorized.status).toBe(401);
    expect(invalid.status).toBe(400);
    expect(getRoutePlanContext).not.toHaveBeenCalled();
    expect(createAiProvider).not.toHaveBeenCalled();
  });

  it("只向 Provider 发送当前阶段和最多五条足迹，验证后映射真实证据 ID 并持久化", async () => {
    const generateNextActions = vi.fn().mockResolvedValue(result);
    vi.mocked(createAiProvider).mockReturnValue({
      status: "ready",
      provider: { generateNextActions } as never,
    });

    const response = await POST(request({ pathId, availableMinutes: 45 }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ result, sessionId: "session-1" });
    expect(generateNextActions).toHaveBeenCalledWith(
      {
        path: context.path,
        availableMinutes: 45,
        recentTraces: context.recentTraces.slice(0, 5).map(({ content, happenedAt }) => ({
          content,
          happenedAt,
        })),
      },
      expect.any(AbortSignal),
    );
    expect(saveSuggestionSession).toHaveBeenCalledWith({
      userId: user.id,
      pathId,
      stageId,
      availableMinutes: 45,
      contextNote: result.contextNote,
      actions: result.actions,
      evidenceRecordIds: [context.recentTraces[0].id],
    });
  });

  it("没有近期足迹时保存明确说明和空证据引用", async () => {
    vi.mocked(getRoutePlanContext).mockResolvedValue({ ...context, recentTraces: [] });
    const noTraceResult = {
      ...result,
      contextNote: "尚无近期足迹，先建立一条可观察反馈。",
      usedTraceIndexes: [],
      actions: [result.actions[0]],
    };
    vi.mocked(createAiProvider).mockReturnValue({
      status: "ready",
      provider: { generateNextActions: vi.fn().mockResolvedValue(noTraceResult) } as never,
    });

    const response = await POST(request({ pathId, availableMinutes: 20 }));

    expect(response.status).toBe(200);
    expect(saveSuggestionSession).toHaveBeenCalledWith(
      expect.objectContaining({ evidenceRecordIds: [], contextNote: noTraceResult.contextNote }),
    );
  });

  it("上下文不足、Provider 不可用和超时都返回局部可恢复错误", async () => {
    vi.mocked(getRoutePlanContext).mockResolvedValueOnce(null);
    const missing = await POST(request({ pathId, availableMinutes: 45 }));

    vi.mocked(getRoutePlanContext).mockResolvedValue(context);
    vi.mocked(createAiProvider)
      .mockReturnValueOnce({ status: "unavailable", reason: "missing_api_key" })
      .mockReturnValueOnce({
        status: "ready",
        provider: {
          generateNextActions: vi.fn().mockRejectedValue(new AiProviderTimeoutError()),
        } as never,
      });
    const unavailable = await POST(request({ pathId, availableMinutes: 45 }));
    const timeout = await POST(request({ pathId, availableMinutes: 45 }));

    expect(missing.status).toBe(422);
    expect(unavailable.status).toBe(503);
    expect(timeout.status).toBe(504);
  });

  it("Provider 非法输出不会持久化，合法输出持久化失败时明确返回 503", async () => {
    vi.mocked(createAiProvider)
      .mockReturnValueOnce({
        status: "ready",
        provider: {
          generateNextActions: vi.fn().mockResolvedValue({
            ...result,
            actions: [{ ...result.actions[0], minutes: 4 }],
          }),
        } as never,
      })
      .mockReturnValueOnce({
        status: "ready",
        provider: { generateNextActions: vi.fn().mockResolvedValue(result) } as never,
      });

    const invalid = await POST(request({ pathId, availableMinutes: 45 }));
    expect(invalid.status).toBe(502);
    expect(saveSuggestionSession).not.toHaveBeenCalled();

    vi.mocked(saveSuggestionSession).mockRejectedValue(new Error("private db detail"));
    const persistenceFailure = await POST(request({ pathId, availableMinutes: 45 }));
    expect(persistenceFailure.status).toBe(503);
  });
});
