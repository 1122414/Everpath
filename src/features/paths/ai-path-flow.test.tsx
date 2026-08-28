import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { requestAiPathDraft } from "./ai-draft-client";
import { AiPathFlow } from "./ai-path-flow";

vi.mock("./ai-draft-client", () => ({
  requestAiPathDraft: vi.fn(),
}));

vi.mock("./actions", () => ({
  createPath: vi.fn(),
}));

const draft = {
  title: "稳定写作",
  type: "creation" as const,
  goal: "完成并公开一组短篇作品",
  stages: [
    {
      title: "建立节奏",
      description: "每周完成一次短写作。",
      completionCriteria: "连续四周留下作品",
    },
    {
      title: "完成初稿",
      description: "完成第一篇短篇。",
      completionCriteria: "保存完整初稿",
    },
    {
      title: "公开作品",
      description: "完成编辑并公开。",
      completionCriteria: "记录公开链接",
    },
  ],
};

describe("AI Path 草案流程", () => {
  beforeEach(() => vi.clearAllMocks());

  it("从目标和最多三项固定问题进入加载态，再得到可编辑草案", async () => {
    const user = userEvent.setup();
    let resolveDraft: (value: typeof draft) => void = () => undefined;
    vi.mocked(requestAiPathDraft).mockReturnValue(
      new Promise((resolve) => {
        resolveDraft = resolve;
      }),
    );
    render(<AiPathFlow />);

    await user.type(
      screen.getByLabelText("你想沿着这条路抵达哪里？"),
      "完成并公开一组短篇作品",
    );
    await user.type(screen.getByLabelText("你现在在哪个位置？（可选）"), "能写千字短篇");
    await user.type(
      screen.getByLabelText("你希望最终达到什么状态？（可选）"),
      "形成稳定作品集",
    );
    await user.type(
      screen.getByLabelText("你每周愿意投入多少时间？（可选）"),
      "每周四小时",
    );
    await user.click(screen.getByRole("button", { name: "生成 Path 草案" }));

    expect(requestAiPathDraft).toHaveBeenCalledWith({
      goal: "完成并公开一组短篇作品",
      currentLevel: "能写千字短篇",
      targetState: "形成稳定作品集",
      timeCommitment: "每周四小时",
    });
    expect(screen.getByRole("button", { name: "生成 Path 草案" })).toHaveAttribute(
      "aria-busy",
      "true",
    );

    resolveDraft(draft);

    expect(await screen.findByRole("heading", { name: "编辑 Path 草案" })).toBeVisible();
    expect(screen.getByLabelText("Path 名称")).toHaveValue("稳定写作");
    expect(screen.getByLabelText("Path 类型")).toHaveValue("creation");
    expect(screen.getByLabelText("最终目标")).toHaveValue(draft.goal);

    await user.clear(screen.getByLabelText("Path 名称"));
    await user.type(screen.getByLabelText("Path 名称"), "我的短篇之径");
    await user.click(screen.getByRole("button", { name: "将阶段 3 上移" }));
    expect(screen.getByLabelText("阶段 2 名称")).toHaveValue("公开作品");

    await user.click(screen.getByRole("button", { name: "移除阶段 3" }));
    expect(screen.getAllByLabelText(/阶段 \d+ 名称/)).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "添加阶段" }));
    expect(screen.getAllByLabelText(/阶段 \d+ 名称/)).toHaveLength(3);
  });

  it("失败时保留目标并自动进入可用的手动模式", async () => {
    const user = userEvent.setup();
    vi.mocked(requestAiPathDraft).mockRejectedValue(
      new Error("raw provider detail must stay private"),
    );
    render(<AiPathFlow />);

    const goal = "练习稳定的公开表达";
    await user.type(screen.getByLabelText("你想沿着这条路抵达哪里？"), goal);
    await user.click(screen.getByRole("button", { name: "生成 Path 草案" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "草案生成失败了，你仍然可以手动建立 Path。",
    );
    expect(screen.getByRole("heading", { name: "手动建立 Path" })).toBeVisible();
    expect(screen.getByLabelText("最终目标")).toHaveValue(goal);
    expect(screen.queryByText("raw provider detail")).not.toBeInTheDocument();

    await user.type(screen.getByLabelText("Path 名称"), "公开表达");
    expect(screen.getByLabelText("Path 名称")).toHaveValue("公开表达");
    await user.click(screen.getByRole("button", { name: "返回重试 AI" }));

    await waitFor(() =>
      expect(screen.getByLabelText("你想沿着这条路抵达哪里？")).toHaveValue(goal),
    );
  });
});
