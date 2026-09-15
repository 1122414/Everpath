import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import Home from "@/app/page";

describe("Everpath Landing", () => {
  it("用品牌、精确 Slogan 和主 CTA 解释产品", async () => {
    render(<Home />);

    expect(screen.getAllByText("万径 Everpath").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("heading", {
        name: "记录你走过的路，也找到下一条路。",
        level: 1,
      }),
    ).toBeVisible();
    expect(screen.getAllByRole("link", { name: "开始我的万径" }).length).toBeGreaterThan(0);
    await userEvent.click(screen.getByText("了解万径如何工作"));
    expect(screen.getByText(/Todo/)).toBeVisible();
    expect(screen.getByText(/普通日记/)).toBeVisible();
  });

  it("展开后展示四项能力，并把 Worldline 放在真实人生价值之后", async () => {
    render(<Home />);
    await userEvent.click(screen.getByText("了解万径如何工作"));

    for (const capability of ["Path", "人生记录", "此刻的我", "Worldline Lite"]) {
      expect(screen.getByRole("heading", { name: capability })).toBeVisible();
    }

    const realLife = screen.getByTestId("landing-real-life");
    const worldline = screen.getByTestId("landing-worldline");
    expect(
      realLife.compareDocumentPosition(worldline) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("产品式 Path 视觉展示阶段而不使用百分比、经验值或 RPG 文案", () => {
    const { container } = render(<Home />);

    expect(screen.getByText("示例路径")).toBeVisible();
    for (const stage of ["初识琴弦", "自如弹唱", "随心而奏"]) {
      expect(screen.getByText(stage)).toBeVisible();
    }
    expect(container.textContent).not.toMatch(/\d+%|XP|经验值|升级/);
  });

  it("Header 的主要动作不超过五个", () => {
    render(<Home />);

    const header = screen.getByRole("banner");
    expect(within(header).getAllByRole("link").length).toBeLessThanOrEqual(5);
  });
});
