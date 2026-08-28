import { describe, expect, it } from "vitest";

import { routePlanDraftSchema, routePlanInputSchema } from "./schemas";

const validInput = {
  path: {
    id: "91000000-0000-4000-8000-000000000001",
    title: "吉他之径",
    type: "skill",
    goal: "完整演奏三首歌",
    currentStage: {
      title: "基础节奏",
      learningContent: "练习稳定节拍",
      evidenceGuidance: "保存一次录音",
    },
  },
  context: {
    currentLevel: "会两个和弦",
    weeklyMinutes: 180,
    learningPreference: "practice",
    relevantExperience: "使用过节拍器",
  },
  recentTraces: [
    { content: "完成了二十分钟节拍练习", happenedAt: "2026-08-28T08:00:00Z" },
  ],
};

const validDraft = {
  goal: "完整演奏三首歌",
  capabilities: ["稳定节奏", "和弦转换"],
  stages: [
    {
      order: 1,
      title: "稳定节拍",
      learningContent: "跟随节拍器建立稳定节奏",
      practiceActions: ["完成二十分钟节拍练习"],
      evidenceGuidance: "保存一次无中断录音",
    },
    {
      order: 2,
      title: "完整演奏",
      learningContent: "串联歌曲结构",
      practiceActions: ["完整演奏一首歌"],
      evidenceGuidance: "保存一次完整录音",
    },
  ],
  contextSummary: "基于当前和弦经验与每周三小时练习时间。",
  uncertainties: ["尚不了解常用歌曲风格。"],
};

describe("routePlanInputSchema", () => {
  it("接受严格的当前 Path、规划上下文和最多六条 Trace", () => {
    const parsed = routePlanInputSchema.parse({
      ...validInput,
      recentTraces: Array.from({ length: 6 }, (_, index) => ({
        content: `足迹 ${index + 1}`,
        happenedAt: `2026-08-${String(index + 20).padStart(2, "0")}T08:00:00Z`,
      })),
    });

    expect(parsed.recentTraces).toHaveLength(6);
    expect(parsed.context.learningPreference).toBe("practice");
  });

  it("拒绝越界时间、过多 Trace 和额外私有上下文字段", () => {
    expect(
      routePlanInputSchema.safeParse({
        ...validInput,
        context: { ...validInput.context, weeklyMinutes: 10 },
      }).success,
    ).toBe(false);
    expect(
      routePlanInputSchema.safeParse({
        ...validInput,
        recentTraces: Array.from({ length: 7 }, () => validInput.recentTraces[0]),
      }).success,
    ).toBe(false);
    expect(
      routePlanInputSchema.safeParse({
        ...validInput,
        profileSummary: "不应发送整个人生档案",
      }).success,
    ).toBe(false);
  });
});

describe("routePlanDraftSchema", () => {
  it("接受连续阶段和每阶段一到三个实践行动", () => {
    expect(routePlanDraftSchema.parse(validDraft)).toEqual(validDraft);
  });

  it("拒绝不连续顺序、空行动和伪精确完成日期", () => {
    expect(
      routePlanDraftSchema.safeParse({
        ...validDraft,
        stages: validDraft.stages.map((stage, index) => ({
          ...stage,
          order: index + 2,
        })),
      }).success,
    ).toBe(false);
    expect(
      routePlanDraftSchema.safeParse({
        ...validDraft,
        stages: [{ ...validDraft.stages[0], practiceActions: [] }, validDraft.stages[1]],
      }).success,
    ).toBe(false);
    expect(
      routePlanDraftSchema.safeParse({
        ...validDraft,
        exactCompletionDate: "2026-10-01",
      }).success,
    ).toBe(false);
  });
});
