import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { confirmRoutePlan } from "./actions";
import { requestRoutePlan } from "./api-client";
import { RoutePlanner } from "./route-planner";

vi.mock("./actions", () => ({ confirmRoutePlan: vi.fn() }));
vi.mock("./api-client", () => ({ requestRoutePlan: vi.fn() }));

const draft = {
  goal: "完整演奏三首歌",
  capabilities: ["节奏稳定", "完整演奏"],
  stages: [
    {
      order: 1,
      title: "稳定节拍",
      learningContent: "用节拍器练习",
      practiceActions: ["完成一次慢速练习"],
      evidenceGuidance: "保存一段录音",
    },
    {
      order: 2,
      title: "完整演奏",
      learningContent: "串联歌曲结构",
      practiceActions: ["完整演奏一首歌"],
      evidenceGuidance: "保存完整录音",
    },
  ],
  contextSummary: "基于当前阶段和最近足迹。",
  uncertainties: ["仍需用下一次实践验证。"],
};

function renderPlanner() {
  return render(
    <RoutePlanner
      pathId="91000000-0000-4000-8000-000000000001"
      pathTitle="吉他之径"
      currentGoal="完整演奏一首歌"
      currentStagePosition={1}
    />,
  );
}

async function fillContext(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("我现在的水平"), "会两个和弦");
  fireEvent.change(screen.getByLabelText("每周可投入分钟数"), {
    target: { value: "180" },
  });
  await user.selectOptions(screen.getByLabelText("偏好的学习方式"), "practice");
  await user.type(screen.getByLabelText("已有相关经验"), "使用过节拍器");
}

describe("RoutePlanner", () => {
  beforeEach(() => vi.clearAllMocks());

  it("从确认上下文生成可编辑 Draft，拒绝 Draft 不修改正式路线", async () => {
    const user = userEvent.setup();
    vi.mocked(requestRoutePlan).mockResolvedValue(draft);
    renderPlanner();
    await fillContext(user);

    await user.click(screen.getByRole("button", { name: "生成新路线草案" }));

    expect(await screen.findByRole("heading", { name: "编辑路线草案" })).toBeVisible();
    expect(screen.getByText("基于当前阶段和最近足迹。")).toBeVisible();
    const stageTitle = screen.getByLabelText("规划阶段 1 名称");
    await user.clear(stageTitle);
    await user.type(stageTitle, "我的节拍练习");
    expect(stageTitle).toHaveValue("我的节拍练习");
    expect(confirmRoutePlan).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "保留原路线" }));
    expect(screen.queryByRole("heading", { name: "编辑路线草案" })).not.toBeInTheDocument();
    expect(confirmRoutePlan).not.toHaveBeenCalled();
  });

  it("只有明确确认才提交编辑后的路线", async () => {
    const user = userEvent.setup();
    vi.mocked(requestRoutePlan).mockResolvedValue(draft);
    vi.mocked(confirmRoutePlan).mockResolvedValue({ ok: true, versionNumber: 2 });
    renderPlanner();
    await fillContext(user);
    await user.click(screen.getByRole("button", { name: "生成新路线草案" }));
    await screen.findByRole("heading", { name: "编辑路线草案" });

    const goal = screen.getByLabelText("路线目标");
    await user.clear(goal);
    await user.type(goal, "完整演奏并公开三首歌");
    expect(confirmRoutePlan).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "确认并更新路线" }));

    await waitFor(() => expect(confirmRoutePlan).toHaveBeenCalledTimes(1));
    const submitted = vi.mocked(confirmRoutePlan).mock.calls[0]?.[0] as FormData;
    expect(submitted.get("goal")).toBe("完整演奏并公开三首歌");
    expect(submitted.getAll("stageTitle")).toEqual(["稳定节拍", "完整演奏"]);
    expect(await screen.findByText("路线已更新，并保留了旧版本。")).toBeVisible();
  });

  it("生成或确认失败时保留输入并提供可恢复错误", async () => {
    const user = userEvent.setup();
    vi.mocked(requestRoutePlan)
      .mockRejectedValueOnce(new Error("provider detail"))
      .mockResolvedValueOnce(draft);
    vi.mocked(confirmRoutePlan).mockResolvedValue({
      ok: false,
      message: "更新路线失败，请检查后重试。",
    });
    renderPlanner();
    await fillContext(user);

    await user.click(screen.getByRole("button", { name: "生成新路线草案" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "路线草案生成失败，请重试或保留原路线。",
    );
    expect(screen.getByLabelText("我现在的水平")).toHaveValue("会两个和弦");

    await user.click(screen.getByRole("button", { name: "生成新路线草案" }));
    await screen.findByRole("heading", { name: "编辑路线草案" });
    await user.click(screen.getByRole("button", { name: "确认并更新路线" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "更新路线失败，请检查后重试。",
    );
    expect(screen.getByLabelText("规划阶段 1 名称")).toHaveValue("稳定节拍");
  });
});
