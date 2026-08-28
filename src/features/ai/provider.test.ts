import { describe, expect, test } from "vitest";

import { FakeAiProvider } from "./fake-provider";
import { createAiProvider } from "./index";
import { AiProviderOutputError, AiProviderTimeoutError } from "./provider";
import type { RoutePlanInput } from "@/features/companion/schemas";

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
});
