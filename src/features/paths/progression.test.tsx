import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PathDetail } from "./path-detail";
import { progressionCreateSchema } from "./schema";
import { StageRoute } from "./stage-route";
import type { Path } from "./types";

const path: Path = {
  id: "41000000-0000-4000-8000-000000000001",
  title: "持续写作之径",
  type: "creation",
  goal: "完成一组短篇作品",
  status: "active",
  currentStageId: "42000000-0000-4000-8000-000000000002",
  stages: [
    {
      id: "42000000-0000-4000-8000-000000000001",
      pathId: "41000000-0000-4000-8000-000000000001",
      position: 1,
      title: "建立节奏",
      description: null,
      completionCriteria: null,
    },
    {
      id: "42000000-0000-4000-8000-000000000002",
      pathId: "41000000-0000-4000-8000-000000000001",
      position: 2,
      title: "稳定完成",
      description: "每周完成一个短篇",
      completionCriteria: "连续四周完成",
    },
    {
      id: "42000000-0000-4000-8000-000000000003",
      pathId: "41000000-0000-4000-8000-000000000001",
      position: 3,
      title: "公开发布",
      description: null,
      completionCriteria: null,
    },
  ],
  createdAt: "2026-08-28T00:00:00.000Z",
  updatedAt: "2026-08-28T00:00:00.000Z",
};

describe("Path Detail 与进境", () => {
  it("用文字和形状区分已完成、当前与未开始阶段", () => {
    render(<StageRoute path={path} />);

    expect(screen.getByText("已完成")).toBeInTheDocument();
    expect(screen.getByText("当前阶段")).toBeInTheDocument();
    expect(screen.getByText("未开始")).toBeInTheDocument();
    expect(screen.queryByText(/\d+%/)).not.toBeInTheDocument();
    expect(screen.queryByText(/升级/)).not.toBeInTheDocument();
  });

  it("在没有 Trace 时展示真实空状态", () => {
    render(<PathDetail path={path} traces={[]} progressionEvents={[]} />);

    expect(screen.getByText("还没有足迹")).toBeInTheDocument();
    expect(screen.getByText(/记录一次真实发生的行动/)).toBeInTheDocument();
    const routeHeading = screen.getByRole("heading", { name: "完整阶段路线" });
    const companionHeading = screen.getByRole("heading", { name: "伴行工作台" });
    expect(
      routeHeading.compareDocumentPosition(companionHeading) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("进境理由必填并保留去重后的已选 Trace IDs", () => {
    const invalid = progressionCreateSchema.safeParse({
      pathId: path.id,
      targetStageId: path.stages[2].id,
      reason: "   ",
      happenedAt: "2026-08-28",
      traceIds: [],
    });
    expect(invalid.success).toBe(false);

    const valid = progressionCreateSchema.parse({
      pathId: path.id,
      targetStageId: path.stages[2].id,
      reason: "  我已经形成稳定节奏  ",
      happenedAt: "2026-08-28",
      traceIds: [
        "43000000-0000-4000-8000-000000000001",
        "43000000-0000-4000-8000-000000000001",
        "43000000-0000-4000-8000-000000000002",
      ],
    });

    expect(valid.reason).toBe("我已经形成稳定节奏");
    expect(valid.traceIds).toEqual([
      "43000000-0000-4000-8000-000000000001",
      "43000000-0000-4000-8000-000000000002",
    ]);
  });
});
