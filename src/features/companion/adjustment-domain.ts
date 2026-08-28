import type { Path } from "@/features/paths/types";

import type { RouteSnapshot, RouteSnapshotStage, StallInsight } from "./types";

function snapshot(path: Path): RouteSnapshot {
  const currentIndex = path.stages.findIndex((stage) => stage.id === path.currentStageId);
  return {
    title: path.title,
    goal: path.goal,
    currentStagePosition: Math.max(1, currentIndex + 1),
    stages: path.stages.map((stage) => ({
      title: stage.title,
      learningContent: stage.description?.trim() || "尚未补充阶段学习内容",
      practiceActions: stage.practiceActions ?? [],
      evidenceGuidance: stage.completionCriteria?.trim() || "用下一次真实行动建立证据",
    })),
  };
}

function uniqueFocusTitle(stages: RouteSnapshotStage[], currentTitle: string) {
  const base = `聚焦练习：${currentTitle}`;
  const titles = new Set(stages.map((stage) => stage.title));
  if (!titles.has(base)) return base;
  let suffix = 2;
  while (titles.has(`${base}（${suffix}）`)) suffix += 1;
  return `${base}（${suffix}）`;
}

export function buildAdjustmentDraft(path: Path, insight: StallInsight): {
  before: RouteSnapshot;
  after: RouteSnapshot;
} {
  const before = snapshot(path);
  const currentIndex = before.currentStagePosition - 1;
  const current = before.stages[currentIndex];
  const stages = before.stages.map((stage) => ({
    ...stage,
    practiceActions: [...stage.practiceActions],
  }));
  const practiceAction = {
    consistency: "完成一次 15 分钟内可结束的恢复练习",
    difficulty: "完成一次只针对当前难点的短练习",
    scope: "完成一个最小可验证结果",
  }[insight.category];

  if (stages.length < 8) {
    stages.splice(currentIndex + 1, 0, {
      title: uniqueFocusTitle(stages, current.title),
      learningContent: "只处理一个反复出现的难点，用短练习建立可比较反馈。",
      practiceActions: [practiceAction],
      evidenceGuidance: "记录难点前后的变化，以及下一次只调整的一件事。",
    });
  } else {
    stages[currentIndex] = {
      ...current,
      learningContent: `${current.learningContent}；本次只处理一个反复出现的难点。`,
      practiceActions: [practiceAction],
      evidenceGuidance: "记录难点前后的变化，以及下一次只调整的一件事。",
    };
  }

  return {
    before,
    after: { ...before, stages },
  };
}
