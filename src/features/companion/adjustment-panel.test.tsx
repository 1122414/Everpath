import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { decideAdjustmentProposal } from "./actions";
import { AdjustmentPanel } from "./adjustment-panel";
import { RouteHistory } from "./route-history";
import type { AdjustmentProposal, StallInsight } from "./types";

vi.mock("./actions", () => ({
  createAdjustmentProposal: vi.fn(),
  decideAdjustmentProposal: vi.fn(),
}));

const insight: StallInsight = {
  category: "difficulty",
  neutralLabel: "近期多次出现同类难度阻力",
  rationale: "两条足迹出现同类难点。",
  uncertainty: "不代表能力、人格或长期状态。",
  operation: "插入一个聚焦练习阶段。",
  evidence: [],
};
const proposal: AdjustmentProposal = {
  id: "e4000000-0000-4000-8000-000000000001",
  pathId: "e1000000-0000-4000-8000-000000000001",
  category: "difficulty",
  rationale: insight.rationale,
  operation: insight.operation,
  status: "pending",
  acceptedVersionNumber: null,
  decidedAt: null,
  createdAt: "2026-08-28T08:00:00Z",
  before: {
    title: "吉他之径", goal: "完整演奏", currentStagePosition: 1,
    stages: [
      { title: "稳定节拍", learningContent: "练习", practiceActions: [], evidenceGuidance: "录音" },
      { title: "完整演奏", learningContent: "串联", practiceActions: [], evidenceGuidance: "完整录音" },
    ],
  },
  after: {
    title: "吉他之径", goal: "完整演奏", currentStagePosition: 1,
    stages: [
      { title: "稳定节拍", learningContent: "练习", practiceActions: [], evidenceGuidance: "录音" },
      { title: "聚焦练习：稳定节拍", learningContent: "只处理难点", practiceActions: ["短练习"], evidenceGuidance: "记录变化" },
      { title: "完整演奏", learningContent: "串联", practiceActions: [], evidenceGuidance: "完整录音" },
    ],
  },
};

describe("AdjustmentPanel", () => {
  beforeEach(() => vi.clearAllMocks());

  it("证据不足时不显示创建提案按钮", () => {
    render(<AdjustmentPanel pathId={proposal.pathId} insight={null} proposals={[]} />);
    expect(screen.queryByRole("button", { name: "生成路线调整提案" })).not.toBeInTheDocument();
  });

  it("待决定提案展示 before/after 差异，并分开接受与拒绝", () => {
    render(<AdjustmentPanel pathId={proposal.pathId} insight={insight} proposals={[proposal]} />);

    expect(screen.getByRole("heading", { name: "路线调整草案" })).toBeVisible();
    expect(screen.getByText("新增：聚焦练习：稳定节拍")).toBeVisible();
    expect(screen.getByRole("button", { name: "接受并更新路线" })).toBeVisible();
    expect(screen.getByRole("button", { name: "暂不采用" })).toBeVisible();
  });

  it("决定失败时保留草案与非评判错误，可再次操作", async () => {
    const user = userEvent.setup();
    vi.mocked(decideAdjustmentProposal).mockResolvedValue({ ok: false, message: "路线已经变化，请重新生成调整提案。" });
    render(<AdjustmentPanel pathId={proposal.pathId} insight={insight} proposals={[proposal]} />);

    await user.click(screen.getByRole("button", { name: "接受并更新路线" }));
    await waitFor(() => expect(decideAdjustmentProposal).toHaveBeenCalledOnce());
    expect(await screen.findByRole("alert")).toHaveTextContent("路线已经变化，请重新生成调整提案。");
    expect(screen.getByText("新增：聚焦练习：稳定节拍")).toBeVisible();
  });
});

describe("RouteHistory", () => {
  it("保留已拒绝提案，并显示路线来源、原因、时间和版本", () => {
    render(
      <RouteHistory
        proposals={[{ ...proposal, status: "rejected", decidedAt: "2026-08-28T09:00:00Z" }]}
        versions={[{
          versionNumber: 2,
          source: "adjustment",
          reason: "插入一个聚焦练习阶段。",
          createdAt: "2026-08-28T09:30:00Z",
        }]}
      />,
    );

    expect(screen.getByText("已拒绝 · 路线未改变")).toBeVisible();
    expect(screen.getByText("版本 2 · 路线调整")).toBeVisible();
    expect(screen.getAllByText("插入一个聚焦练习阶段。")).toHaveLength(2);
    expect(screen.getAllByText(/2026/).length).toBeGreaterThan(0);
  });
});
