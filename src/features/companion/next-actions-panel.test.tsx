import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTrace } from "@/features/paths/actions";

import { requestNextActions } from "./api-client";
import { NextActionsPanel } from "./next-actions-panel";

vi.mock("./api-client", () => ({ requestNextActions: vi.fn() }));
vi.mock("@/features/paths/actions", () => ({ createTrace: vi.fn() }));

const result = {
  contextNote: "结合当前阶段和最近一次真实足迹。",
  usedTraceIndexes: [0],
  actions: [
    {
      title: "完成一次慢速节拍练习",
      why: "为当前阶段建立可回听反馈。",
      minutes: 20,
      evidencePrompt: "记录最容易中断的小节。",
    },
    {
      title: "回听并标记调整点",
      why: "把反馈变成下一次行动。",
      minutes: 15,
      evidencePrompt: "写下一个保留点和一个调整点。",
    },
  ],
};

describe("NextActionsPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createTrace).mockResolvedValue({ ok: true });
  });

  it("强调建议可选，按可用时间展示 1–3 张带四项说明的行动卡", async () => {
    const user = userEvent.setup();
    vi.mocked(requestNextActions).mockResolvedValue(result);
    render(<NextActionsPanel pathId="a1000000-0000-4000-8000-000000000001" />);

    expect(screen.getByText(/可选建议/)).toBeVisible();
    expect(screen.getByText(/不会自动标记完成或进境/)).toBeVisible();
    fireEvent.change(screen.getByLabelText("这次可以投入多少分钟"), {
      target: { value: "45" },
    });
    await user.click(screen.getByRole("button", { name: "生成下一步行动" }));

    expect(requestNextActions).toHaveBeenCalledWith({
      pathId: "a1000000-0000-4000-8000-000000000001",
      availableMinutes: 45,
    });
    expect(await screen.findByText(result.contextNote)).toBeVisible();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(2);
    expect(within(cards[0]).getByText("做什么")).toBeVisible();
    expect(within(cards[0]).getByText("为什么")).toBeVisible();
    expect(within(cards[0]).getByText("建议时间：20 分钟")).toBeVisible();
    expect(within(cards[0]).getByText("适合记录")).toBeVisible();
  });

  it("记录行动只打开可编辑的既有足迹表单并保留真实输入", async () => {
    const user = userEvent.setup();
    vi.mocked(requestNextActions).mockResolvedValue(result);
    render(<NextActionsPanel pathId="a1000000-0000-4000-8000-000000000001" />);
    await user.click(screen.getByRole("button", { name: "生成下一步行动" }));
    await screen.findByText(result.contextNote);

    await user.click(screen.getAllByRole("button", { name: "记录这次行动" })[0]);
    const trace = screen.getByLabelText("记录一条足迹");
    expect((trace as HTMLTextAreaElement).value).toContain(result.actions[0].evidencePrompt);
    await user.clear(trace);
    await user.type(trace, "我实际完成了十五分钟练习，并在第八小节中断");
    await user.click(screen.getByRole("button", { name: "保存足迹" }));

    await waitFor(() => expect(createTrace).toHaveBeenCalledOnce());
    const submitted = vi.mocked(createTrace).mock.calls[0][0];
    expect(submitted.get("content")).toBe("我实际完成了十五分钟练习，并在第八小节中断");
    expect(screen.queryByText("已完成")).not.toBeInTheDocument();
  });

  it("失败时保留分钟数并可原位重试", async () => {
    const user = userEvent.setup();
    vi.mocked(requestNextActions)
      .mockRejectedValueOnce(new Error("private provider detail"))
      .mockResolvedValueOnce(result);
    render(<NextActionsPanel pathId="a1000000-0000-4000-8000-000000000001" />);
    fireEvent.change(screen.getByLabelText("这次可以投入多少分钟"), {
      target: { value: "90" },
    });

    await user.click(screen.getByRole("button", { name: "生成下一步行动" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("下一步建议生成失败，请稍后重试。");
    expect(screen.getByLabelText("这次可以投入多少分钟")).toHaveValue(90);

    await user.click(screen.getByRole("button", { name: "重新生成下一步行动" }));
    expect(await screen.findByText(result.contextNote)).toBeVisible();
  });
});
