import { describe, expect, test, vi } from "vitest";

import { FakeAiProvider } from "./fake-provider";
import { createAiProvider, createSensitiveContextAiProvider } from "./index";
import { OpenAiProvider } from "./openai-provider";
import {
  AiProviderOutputError,
  AiProviderSensitiveContextError,
  AiProviderTimeoutError,
} from "./provider";
import type { RoutePlanInput } from "@/features/companion/schemas";
import type { NextActionsInput } from "@/features/companion/schemas";
import type { ProfileCandidateInput } from "@/features/digital-self/schemas";

const { parseResponse } = vi.hoisted(() => ({
  parseResponse: vi.fn(),
}));

vi.mock("openai", () => {
  class MockOpenAI {
    static APIConnectionTimeoutError = class extends Error {};

    responses = { parse: parseResponse };
  }

  return { default: MockOpenAI };
});

const pathInput = {
  goal: "建立稳定的前端工程实践能力",
  context: "已经掌握 React 基础",
};

const worldlineInput = {
  presetWorld: "蒸汽幻想世界",
  profileSummary: "正在成长为可靠的前端工程师",
  pathSummaries: ["前端工程实践"],
  recentRecords: ["完成了第一个可访问组件"],
};

function routeInput(
  title: string,
  goal: string,
  weeklyMinutes = 180,
): RoutePlanInput {
  return {
    path: {
      id: "91000000-0000-4000-8000-000000000001",
      title,
      type: title.includes("拖延") ? "cultivation" : "skill",
      goal,
      currentStage: {
        title: "当前阶段",
        learningContent: "当前学习内容",
        evidenceGuidance: "保留真实证据",
      },
    },
    context: {
      currentLevel: "已经开始实践",
      weeklyMinutes,
      learningPreference: "practice",
      relevantExperience: "有少量相关经验",
    },
    recentTraces: [
      { content: "完成了一次真实练习", happenedAt: "2026-08-28T08:00:00Z" },
    ],
  };
}

function actionsInput(availableMinutes: number, withTrace = true): NextActionsInput {
  return {
    path: {
      id: "91000000-0000-4000-8000-000000000001",
      title: "吉他之径",
      type: "skill",
      goal: "完整演奏三首歌",
      currentStage: {
        id: "92000000-0000-4000-8000-000000000001",
        title: "稳定节拍",
        learningContent: "用节拍器建立稳定节奏",
        evidenceGuidance: "保存一次可回听录音",
      },
    },
    availableMinutes,
    recentTraces: withTrace
      ? [{ content: "上次练习在第八小节中断", happenedAt: "2026-08-28T08:00:00Z" }]
      : [],
  };
}

function profileCandidateInput(sourceCount: 1 | 2): ProfileCandidateInput {
  const evidence: ProfileCandidateInput["evidence"] = [
    {
      type: "record",
      id: "12300000-0000-4000-8000-000000000001",
      label: "第一次公开分享",
      summary: "完成了清晰开场",
      happenedAt: "2026-07-01T08:00:00Z",
    },
    {
      type: "record",
      id: "12300000-0000-4000-8000-000000000002",
      label: "第二次公开分享",
      summary: "收到结构清楚的反馈",
      happenedAt: "2026-08-01T08:00:00Z",
    },
  ];
  return {
    evidence: evidence.slice(0, sourceCount),
  };
}

describe("FakeAiProvider", () => {
  test("从输入确定性地产生合法 Path Draft 与 Worldline Lite", async () => {
    const provider = new FakeAiProvider();

    const draft = await provider.generatePathDraft(pathInput);
    const worldline = await provider.generateWorldlineLite(worldlineInput);

    expect(draft.goal).toBe(pathInput.goal);
    expect(draft.stages).toHaveLength(3);
    expect(draft.stages.map((stage) => stage.order)).toEqual([1, 2, 3]);
    expect(worldline.explanation).toContain(worldlineInput.profileSummary);
    expect(worldline.realReferences[0]?.summary).toBe(
      worldlineInput.recentRecords[0],
    );
  });

  test("超时模式返回可识别的 timeout error", async () => {
    const provider = new FakeAiProvider({ mode: "timeout" });

    await expect(provider.generatePathDraft(pathInput)).rejects.toBeInstanceOf(
      AiProviderTimeoutError,
    );
  });

  test("非法原始结果在返回前被 Schema 拒绝", async () => {
    const provider = new FakeAiProvider({ mode: "invalid" });

    await expect(provider.generatePathDraft(pathInput)).rejects.toBeInstanceOf(
      AiProviderOutputError,
    );
  });

  test("空结果在返回前被拒绝", async () => {
    const provider = new FakeAiProvider({ mode: "empty" });

    await expect(provider.generateWorldlineLite(worldlineInput)).rejects.toBeInstanceOf(
      AiProviderOutputError,
    );
  });

  test("吉他、编程与修正拖延产生显著不同的路线结构", async () => {
    const provider = new FakeAiProvider();

    const [guitar, programming, procrastination] = await Promise.all([
      provider.generateRoutePlan(routeInput("吉他之径", "完整演奏三首歌")),
      provider.generateRoutePlan(routeInput("编程之径", "独立交付一个 Web 应用")),
      provider.generateRoutePlan(routeInput("修正拖延", "降低开始重要事情的阻力")),
    ]);

    const titles = [guitar, programming, procrastination].map((draft) =>
      draft.stages.map((stage) => stage.title).join("/"),
    );
    expect(new Set(titles).size).toBe(3);
    expect(titles[0]).toContain("节拍");
    expect(titles[1]).toContain("项目");
    expect(titles[2]).toContain("启动");
  });

  test("每周投入增加行动密度但不生成精确完成日期", async () => {
    const provider = new FakeAiProvider();
    const [light, intensive] = await Promise.all([
      provider.generateRoutePlan(routeInput("吉他之径", "完整演奏三首歌", 60)),
      provider.generateRoutePlan(routeInput("吉他之径", "完整演奏三首歌", 600)),
    ]);
    const actionCount = (draft: typeof light) =>
      draft.stages.reduce((sum, stage) => sum + stage.practiceActions.length, 0);

    expect(actionCount(intensive)).toBeGreaterThan(actionCount(light));
    expect(JSON.stringify(intensive)).not.toMatch(/completionDate|完成日期|\d{4}-\d{2}-\d{2}/);
  });

  test("路线规划非法原始结果也由结构化 Schema 拒绝", async () => {
    const provider = new FakeAiProvider({ mode: "invalid" });

    await expect(
      provider.generateRoutePlan(routeInput("吉他之径", "完整演奏三首歌")),
    ).rejects.toBeInstanceOf(AiProviderOutputError);
  });

  test("15、45、90 分钟分别产生一、二、三条且不超时长的行动", async () => {
    const provider = new FakeAiProvider();
    const [short, medium, long] = await Promise.all([
      provider.generateNextActions(actionsInput(15)),
      provider.generateNextActions(actionsInput(45)),
      provider.generateNextActions(actionsInput(90)),
    ]);

    expect(short.actions).toHaveLength(1);
    expect(medium.actions).toHaveLength(2);
    expect(long.actions).toHaveLength(3);
    for (const [result, minutes] of [[short, 15], [medium, 45], [long, 90]] as const) {
      expect(result.actions.reduce((sum, action) => sum + action.minutes, 0)).toBeLessThanOrEqual(minutes);
    }
    expect(medium.usedTraceIndexes).toEqual([0]);
  });

  test("没有近期足迹时明确说明未引用证据", async () => {
    const provider = new FakeAiProvider();
    const result = await provider.generateNextActions(actionsInput(15, false));

    expect(result.usedTraceIndexes).toEqual([]);
    expect(result.contextNote).toContain("尚无近期足迹");
  });

  test("两条证据产生有证据推断，一条证据只能产生不确定推断", async () => {
    const provider = new FakeAiProvider();

    const supported = await provider.generateProfileCandidates(profileCandidateInput(2));
    const uncertain = await provider.generateProfileCandidates(profileCandidateInput(1));

    expect(supported.candidates[0]).toMatchObject({
      classification: "evidence_inference",
      usedEvidenceIndexes: [0, 1],
    });
    expect(uncertain.candidates[0]).toMatchObject({
      classification: "uncertain_inference",
      usedEvidenceIndexes: [0],
    });
  });

  test("非法 Profile 候选在返回前被结构化 Schema 拒绝", async () => {
    const provider = new FakeAiProvider({ mode: "invalid" });

    await expect(
      provider.generateProfileCandidates(profileCandidateInput(2)),
    ).rejects.toBeInstanceOf(AiProviderOutputError);
  });
});

describe("createAiProvider", () => {
  test("缺少服务端 OPENAI_API_KEY 时显式返回 unavailable", () => {
    expect(createAiProvider({})).toEqual({
      status: "unavailable",
      reason: "missing_api_key",
    });
  });

  test("开发和测试环境可显式启用 Fake Provider", () => {
    const availability = createAiProvider({
      NODE_ENV: "test",
      AI_PROVIDER: "fake",
    });

    expect(availability.status).toBe("ready");
    if (availability.status === "ready") {
      expect(availability.provider).toBeInstanceOf(FakeAiProvider);
    }
  });

  test("生产环境拒绝 Fake Provider", () => {
    expect(
      createAiProvider({ NODE_ENV: "production", AI_PROVIDER: "fake" }),
    ).toEqual({
      status: "unavailable",
      reason: "fake_provider_forbidden",
    });
  });

  test("敏感上下文工厂只允许本地 Fake Provider，不把真实密钥视为授权", () => {
    expect(
      createSensitiveContextAiProvider({ OPENAI_API_KEY: "test-key" }),
    ).toEqual({
      status: "unavailable",
      reason: "sensitive_context_disabled",
    });
    expect(
      createSensitiveContextAiProvider({ NODE_ENV: "test", AI_PROVIDER: "fake" }).status,
    ).toBe("ready");
  });
});

describe("OpenAiProvider", () => {
  test("下一步行动提示词与五条足迹输入上限一致", async () => {
    parseResponse.mockResolvedValueOnce({
      output_parsed: {
        contextNote: "参考了一条近期足迹。",
        usedTraceIndexes: [0],
        actions: [
          {
            title: "完成一次短练习",
            why: "延续最近的真实进展",
            minutes: 15,
            evidencePrompt: "保存练习记录",
          },
        ],
      },
    });
    const provider = new OpenAiProvider({ apiKey: "test-key" });

    await provider.generateNextActions(actionsInput(15));

    expect(parseResponse).toHaveBeenCalledOnce();
    expect(parseResponse.mock.calls[0]?.[0].instructions).toContain(
      "最多五条近期足迹",
    );
  });

  test("未获敏感数据出站授权时不向 OpenAI 发送数字自我证据", async () => {
    parseResponse.mockClear();
    const provider = new OpenAiProvider({ apiKey: "test-key" });

    await expect(
      provider.generateProfileCandidates(profileCandidateInput(2)),
    ).rejects.toBeInstanceOf(AiProviderSensitiveContextError);
    await expect(
      provider.generateLifeRelationCandidates({
        nodes: [
          {
            type: "record" as const,
            id: "15300000-0000-4000-8000-000000000001",
            label: "人生记录",
            summary: "一条私有人生记录",
            happenedAt: "2026-08-01T08:00:00Z",
          },
          {
            type: "path" as const,
            id: "15100000-0000-4000-8000-000000000001",
            label: "表达之径",
            summary: "一条私有 Path",
            happenedAt: "2026-08-02T08:00:00Z",
          },
        ],
      }),
    ).rejects.toBeInstanceOf(AiProviderSensitiveContextError);
    await expect(
      provider.answerDigitalSelfQuestion({
        question: "我是怎么变化的？",
        evidence: [
          {
            type: "record",
            id: "15300000-0000-4000-8000-000000000001",
            label: "人生记录",
            summary: "一条私有人生记录",
            happenedAt: "2026-08-01T08:00:00Z",
            classification: "user_fact",
          },
        ],
      }),
    ).rejects.toBeInstanceOf(AiProviderSensitiveContextError);
    expect(parseResponse).not.toHaveBeenCalled();
  });
});
