import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { requestResources } from "./api-client";
import { ResourcePanel } from "./resource-panel";

vi.mock("./api-client", () => ({ requestResources: vi.fn() }));

const resources = [
  {
    title: "musictheory.net 免费乐理课程",
    url: "https://www.musictheory.net/lessons",
    provider: "musictheory.net",
    category: "music-theory" as const,
    reason: "与当前阶段「稳定节拍」及其学习内容直接相关。",
    suggestedUse: "先浏览相关小节，再完成一次短实践并记录结果。",
  },
  {
    title: "musictheory.net 练习工具",
    url: "https://www.musictheory.net/exercises",
    provider: "musictheory.net",
    category: "guitar-practice" as const,
    reason: "与当前阶段「稳定节拍」及其学习内容直接相关。",
    suggestedUse: "选择一项练习，实践后记录结果。",
  },
];

describe("ResourcePanel", () => {
  beforeEach(() => vi.clearAllMocks());

  it("展示至多三条带阶段关系、使用方式和外部链接声明的资源", async () => {
    const user = userEvent.setup();
    vi.mocked(requestResources).mockResolvedValue(resources);
    render(<ResourcePanel pathId="d1000000-0000-4000-8000-000000000001" />);

    expect(screen.getByText(/资源是可选参考/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "推荐当前阶段资源" }));
    const cards = await screen.findAllByRole("article");
    expect(cards).toHaveLength(2);
    expect(within(cards[0]).getByText(resources[0].reason)).toBeVisible();
    expect(within(cards[0]).getByText(resources[0].suggestedUse)).toBeVisible();
    const link = within(cards[0]).getByRole("link", { name: /打开外部资源/ });
    expect(link).toHaveAttribute("href", resources[0].url);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", expect.stringContaining("noreferrer"));
  });

  it("安全结果为空时显示明确空状态", async () => {
    const user = userEvent.setup();
    vi.mocked(requestResources).mockResolvedValue([]);
    render(<ResourcePanel pathId="d1000000-0000-4000-8000-000000000001" />);

    await user.click(screen.getByRole("button", { name: "推荐当前阶段资源" }));
    expect(await screen.findByText("当前阶段暂时没有匹配的白名单资源。")).toBeVisible();
  });

  it("失败只显示在资源卡并允许原位重试", async () => {
    const user = userEvent.setup();
    vi.mocked(requestResources)
      .mockRejectedValueOnce(new Error("private provider detail"))
      .mockResolvedValueOnce(resources);
    render(<ResourcePanel pathId="d1000000-0000-4000-8000-000000000001" />);

    await user.click(screen.getByRole("button", { name: "推荐当前阶段资源" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("资源推荐暂时不可用，请稍后重试。");
    await user.click(screen.getByRole("button", { name: "重新推荐当前阶段资源" }));
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(2));
  });
});
