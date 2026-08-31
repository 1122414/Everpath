import { beforeEach, describe, expect, it, vi } from "vitest";

import { AiProviderTimeoutError } from "@/features/ai/provider";
import { createAiProviderForUser } from "@/features/ai/user-provider";
import { createServerClient } from "@/lib/supabase/server";

import { POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({
  createServerClient: vi.fn(),
}));

vi.mock("@/features/ai/user-provider", () => {
  return { createAiProviderForUser: vi.fn() };
});

const validDraft = {
  title: "稳定写作",
  type: "creation" as const,
  goal: "完成并公开一组短篇作品",
  stages: [
    {
      order: 1,
      title: "建立节奏",
      description: "每周完成一次短写作。",
      suggestedEvidence: ["连续四周留下作品"],
    },
    {
      order: 2,
      title: "完成作品",
      description: "完成一篇可公开的短篇。",
      suggestedEvidence: ["保存定稿", "记录公开链接"],
    },
  ],
};

function request(body: unknown) {
  return new Request("http://localhost/api/ai/path-draft", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function authenticatedClient() {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: "user-1" } },
        error: null,
      }),
    },
    from: vi.fn(),
    rpc: vi.fn(),
  };
}

describe("POST /api/ai/path-draft", () => {
  beforeEach(() => vi.clearAllMocks());

  it("在解析输入和调用 Provider 前拒绝未登录请求", async () => {
    vi.mocked(createServerClient).mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: { user: null },
          error: null,
        }),
      },
    } as never);

    const response = await POST(request({ goal: "" }));

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      error: { code: "UNAUTHORIZED", message: "请先登录后再生成 Path 草案。" },
    });
    expect(createAiProviderForUser).not.toHaveBeenCalled();
  });

  it("对非法输入返回字段错误且不调用 Provider", async () => {
    const client = authenticatedClient();
    vi.mocked(createServerClient).mockResolvedValue(client as never);

    const response = await POST(
      request({ goal: " ", currentLevel: "a".repeat(301) }),
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body.error.code).toBe("INVALID_INPUT");
    expect(body.error.fieldErrors.goal).toBeDefined();
    expect(body.error.fieldErrors.currentLevel).toBeDefined();
    expect(createAiProviderForUser).not.toHaveBeenCalled();
    expect(client.from).not.toHaveBeenCalled();
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it("返回经过业务 Schema 归一化的可编辑草案且不写数据库", async () => {
    const client = authenticatedClient();
    const generatePathDraft = vi.fn().mockResolvedValue(validDraft);
    vi.mocked(createServerClient).mockResolvedValue(client as never);
    vi.mocked(createAiProviderForUser).mockResolvedValue({
      status: "ready",
      provider: { generatePathDraft } as never,
    });

    const response = await POST(
      request({
        goal: "完成并公开一组短篇作品",
        currentLevel: "已经能完成千字短篇",
        targetState: "形成稳定作品集",
        timeCommitment: "每周四小时",
      }),
    );

    expect(response.status).toBe(200);
    expect(createAiProviderForUser).toHaveBeenCalledWith({
      userId: "user-1",
      supabase: client,
    });
    await expect(response.json()).resolves.toEqual({
      draft: {
        title: "稳定写作",
        type: "creation",
        goal: "完成并公开一组短篇作品",
        stages: [
          {
            title: "建立节奏",
            description: "每周完成一次短写作。",
            completionCriteria: "连续四周留下作品",
          },
          {
            title: "完成作品",
            description: "完成一篇可公开的短篇。",
            completionCriteria: "保存定稿；记录公开链接",
          },
        ],
      },
    });
    expect(generatePathDraft).toHaveBeenCalledWith(
      {
        goal: "完成并公开一组短篇作品",
        context: "当前基础：已经能完成千字短篇\n希望抵达：形成稳定作品集",
        constraints: ["可投入时间：每周四小时"],
      },
      expect.any(AbortSignal),
    );
    expect(client.from).not.toHaveBeenCalled();
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it("把 Provider 超时映射为可恢复的 504", async () => {
    vi.mocked(createServerClient).mockResolvedValue(authenticatedClient() as never);
    vi.mocked(createAiProviderForUser).mockResolvedValue({
      status: "ready",
      provider: {
        generatePathDraft: vi.fn().mockRejectedValue(new AiProviderTimeoutError()),
      } as never,
    });

    const response = await POST(request({ goal: "练习公开表达" }));

    expect(response.status).toBe(504);
    await expect(response.json()).resolves.toEqual({
      error: {
        code: "AI_TIMEOUT",
        message: "生成草案超时了。你可以重试，或继续手动建立。",
      },
    });
  });

  it("拒绝非法 Provider 输出，不暴露原始错误且不写数据库", async () => {
    const client = authenticatedClient();
    vi.mocked(createServerClient).mockResolvedValue(client as never);
    vi.mocked(createAiProviderForUser).mockResolvedValue({
      status: "ready",
      provider: {
        generatePathDraft: vi.fn().mockResolvedValue({
          ...validDraft,
          stages: [{ ...validDraft.stages[0], order: 2 }],
        }),
      } as never,
    });

    const response = await POST(request({ goal: "练习公开表达" }));
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(body).toEqual({
      error: {
        code: "AI_INVALID_OUTPUT",
        message: "这次生成的草案无法使用。你可以重试，或继续手动建立。",
      },
    });
    expect(JSON.stringify(body)).not.toContain("stages");
    expect(client.from).not.toHaveBeenCalled();
    expect(client.rpc).not.toHaveBeenCalled();
  });
});
