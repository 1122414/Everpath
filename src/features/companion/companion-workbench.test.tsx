import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Path } from "@/features/paths/types";

import { CompanionWorkbench } from "./companion-workbench";
import type { AdjustmentProposal, StallInsight } from "./types";

const path: Path = {
  id: "e1000000-0000-4000-8000-000000000001",
  title: "吉他之径",
  type: "skill",
  goal: "完整演奏",
  status: "active",
  currentStageId: "e2000000-0000-4000-8000-000000000001",
  stages: [{
    id: "e2000000-0000-4000-8000-000000000001",
    pathId: "e1000000-0000-4000-8000-000000000001",
    position: 1,
    title: "稳定节拍",
    description: "建立稳定节奏",
    completionCriteria: "保存一次录音",
  }],
  createdAt: "2026-08-28T08:00:00Z",
  updatedAt: "2026-08-28T08:00:00Z",
};
const insight: StallInsight = {
  category: "difficulty",
  neutralLabel: "近期多次出现同类难度阻力",
  rationale: "两条近期足迹出现了同类阻力。",
  uncertainty: "不代表能力、人格或长期状态。",
  operation: "插入一个聚焦练习阶段。",
  evidence: [],
};
const rejected: AdjustmentProposal = {
  id: "e4000000-0000-4000-8000-000000000001",
  pathId: path.id,
  category: "difficulty",
  rationale: insight.rationale,
  operation: insight.operation,
  status: "rejected",
  acceptedVersionNumber: null,
  decidedAt: "2026-08-28T09:00:00Z",
  createdAt: "2026-08-28T08:30:00Z",
  before: {
    title: path.title,
    goal: path.goal,
    currentStagePosition: 1,
    stages: [{ title: "稳定节拍", learningContent: "练习", practiceActions: [], evidenceGuidance: "录音" }],
  },
  after: {
    title: path.title,
    goal: path.goal,
    currentStagePosition: 1,
    stages: [
      { title: "稳定节拍", learningContent: "练习", practiceActions: [], evidenceGuidance: "录音" },
      { title: "聚焦练习", learningContent: "练习难点", practiceActions: ["短练习"], evidenceGuidance: "记录变化" },
    ],
  },
};

describe("CompanionWorkbench", () => {
  it("把下一步行动作为主区，并在 7/5 栅格中收拢所有伴行能力", () => {
    render(
      <CompanionWorkbench
        path={path}
        insight={insight}
        proposals={[rejected]}
        versions={[]}
      />,
    );

    const workbench = screen.getByRole("region", { name: "伴行工作台" });
    const primary = screen.getByRole("region", { name: "优先行动" });
    const supporting = screen.getByRole("complementary", { name: "规划与资源" });
    expect(workbench).toHaveClass("lg:grid-cols-12");
    expect(primary).toHaveClass("lg:col-span-7");
    expect(supporting).toHaveClass("lg:col-span-5");
    expect(primary).toContainElement(screen.getByRole("heading", { name: "按这次可用时间想下一步" }));
    expect(workbench).toContainElement(screen.getByRole("heading", { name: "重新规划这条路" }));
    expect(workbench).toContainElement(screen.getByRole("heading", { name: "当前阶段学习资源" }));
    expect(screen.getByText("已拒绝 · 路线未改变")).toBeVisible();
  });

  it("不出现游戏化或声称自动推进的文案", () => {
    const { container } = render(
      <CompanionWorkbench path={path} insight={null} proposals={[]} versions={[]} />,
    );

    expect(container.textContent).not.toMatch(/签到|连续打卡|\d+%|\bXP\b|经验值|升级|自动推进|自动进境/);
  });
});
