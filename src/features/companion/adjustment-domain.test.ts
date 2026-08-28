import { describe, expect, it } from "vitest";

import type { Path } from "@/features/paths/types";

import { buildAdjustmentDraft } from "./adjustment-domain";
import type { StallInsight } from "./types";

const insight: StallInsight = {
  category: "difficulty",
  neutralLabel: "近期多次出现同类难度阻力",
  rationale: "最新六条足迹中有 2 条出现同类难点。",
  uncertainty: "不代表能力、人格或长期状态。",
  operation: "插入一个聚焦练习阶段。",
  evidence: [
    { id: "trace-1", content: "太难", happenedAt: "2026-08-28T08:00:00Z", createdAt: "2026-08-28T08:00:00Z" },
    { id: "trace-2", content: "又卡住", happenedAt: "2026-08-27T08:00:00Z", createdAt: "2026-08-27T08:00:00Z" },
  ],
};

function pathWithStages(count: number): Path {
  return {
    id: "e1000000-0000-4000-8000-000000000001",
    title: "吉他之径",
    type: "skill",
    goal: "完整演奏一首歌",
    status: "active",
    currentStageId: "stage-1",
    createdAt: "2026-08-20T08:00:00Z",
    updatedAt: "2026-08-28T08:00:00Z",
    stages: Array.from({ length: count }, (_, index) => ({
      id: `stage-${index + 1}`,
      pathId: "e1000000-0000-4000-8000-000000000001",
      position: index + 1,
      title: index === 0 ? "稳定节拍" : `阶段 ${index + 1}`,
      description: `学习内容 ${index + 1}`,
      completionCriteria: `证据 ${index + 1}`,
      practiceActions: [],
      isActive: true,
      routeRevision: 1,
    })),
  };
}

describe("buildAdjustmentDraft", () => {
  it("阶段少于八个时在当前阶段后插入聚焦练习，保留当前位置和 before 快照", () => {
    const path = pathWithStages(3);
    const draft = buildAdjustmentDraft(path, insight);

    expect(draft.before.stages).toHaveLength(3);
    expect(draft.after.stages).toHaveLength(4);
    expect(draft.after.stages[1]).toMatchObject({
      title: "聚焦练习：稳定节拍",
      practiceActions: ["完成一次只针对当前难点的短练习"],
    });
    expect(draft.after.currentStagePosition).toBe(1);
    expect(path.stages).toHaveLength(3);
  });

  it("已有八阶段时不新增阶段，只收窄当前阶段指导", () => {
    const draft = buildAdjustmentDraft(pathWithStages(8), insight);

    expect(draft.after.stages).toHaveLength(8);
    expect(draft.after.stages[0].learningContent).toContain("只处理一个反复出现的难点");
    expect(draft.after.stages[0].practiceActions).toEqual([
      "完成一次只针对当前难点的短练习",
    ]);
    expect(draft.after.stages.slice(1)).toEqual(draft.before.stages.slice(1));
  });
});
