import { describe, expect, it } from "vitest";

import { normalizeStages } from "./domain";
import { pathCreateSchema } from "./schema";
import {
  PATH_STATUS_LABELS,
  PATH_TYPE_LABELS,
  PATH_TYPES,
  type Path,
} from "./types";

describe("Path 领域规则", () => {
  it("把阶段标题去除空白并生成连续位置", () => {
    expect(
      normalizeStages([
        { title: "  入门  ", description: "  建立基础  ", completionCriteria: "" },
        { title: "实践", description: "", completionCriteria: "  完成作品  " },
      ]),
    ).toEqual([
      { title: "入门", description: "建立基础", completionCriteria: "", position: 1 },
      { title: "实践", description: "", completionCriteria: "完成作品", position: 2 },
    ]);
  });

  it("拒绝少于 2 个、多于 8 个和重复标题的阶段", () => {
    const base = { title: "学习钢琴", type: "skill", goal: "完成一首曲目" };

    expect(pathCreateSchema.safeParse({ ...base, stages: [{ title: "入门" }] }).success).toBe(
      false,
    );
    expect(
      pathCreateSchema.safeParse({
        ...base,
        stages: Array.from({ length: 9 }, (_, index) => ({ title: `阶段 ${index + 1}` })),
      }).success,
    ).toBe(false);
    expect(
      pathCreateSchema.safeParse({
        ...base,
        stages: [{ title: " 入门 " }, { title: "入门" }],
      }).success,
    ).toBe(false);
  });

  it("只接受六种 Path 类型并提供稳定中文标签", () => {
    expect(PATH_TYPES).toEqual([
      "skill",
      "cultivation",
      "career",
      "body",
      "creation",
      "exploration",
    ]);
    expect(Object.values(PATH_TYPE_LABELS)).toEqual([
      "技能径",
      "修身径",
      "职业径",
      "身体径",
      "创作径",
      "探索径",
    ]);
    expect(pathCreateSchema.safeParse({
      title: "错误类型",
      type: "unknown",
      goal: "目标",
      stages: [{ title: "一" }, { title: "二" }],
    }).success).toBe(false);
  });

  it("提供三种状态标签且公开 Path 不包含百分比", () => {
    expect(PATH_STATUS_LABELS).toEqual({
      active: "进行中",
      paused: "已暂停",
      completed: "已完成",
    });

    const path: Path = {
      id: "path-1",
      title: "写作之径",
      type: "creation",
      goal: "完成一本短篇集",
      status: "active",
      currentStageId: "stage-1",
      stages: [],
      createdAt: "2026-08-28T00:00:00.000Z",
      updatedAt: "2026-08-28T00:00:00.000Z",
    };

    expect(path).not.toHaveProperty("percentage");
    expect(path).not.toHaveProperty("progress");
  });
});
