import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { PathList } from "./path-list";
import type { Path } from "./types";

function path(overrides: Partial<Path>): Path {
  return {
    id: "path-1",
    title: "吉他入门",
    type: "skill",
    goal: "可以完整弹奏三首喜欢的歌",
    status: "active",
    currentStageId: "stage-1",
    stages: [
      {
        id: "stage-1",
        pathId: "path-1",
        position: 1,
        title: "建立手感",
        description: null,
        completionCriteria: null,
      },
    ],
    createdAt: "2026-08-01T00:00:00Z",
    updatedAt: "2026-08-30T00:00:00Z",
    ...overrides,
  };
}

describe("PathList", () => {
  it("默认只显示正在走的路径并能切换暂停路径", async () => {
    const user = userEvent.setup();
    const pausedPath = path({
      id: "path-2",
      title: "职业探索",
      status: "paused",
      currentStageId: null,
      stages: [],
    });

    render(<PathList paths={[path({}), pausedPath]} />);

    expect(screen.getByRole("link", { name: "打开吉他入门" })).toBeVisible();
    expect(screen.queryByRole("link", { name: "打开职业探索" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "暂停 1" }));

    expect(screen.getByRole("link", { name: "打开职业探索" })).toBeVisible();
    expect(screen.queryByRole("link", { name: "打开吉他入门" })).not.toBeInTheDocument();
  });

  it("状态筛选显示准确计数并暴露当前选择", () => {
    render(<PathList paths={[path({}), path({ id: "path-3", title: "完成项", status: "completed" })]} />);

    expect(screen.getByRole("button", { name: "正在进行 1" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "暂停 0" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "已完成 1" })).toHaveAttribute("aria-pressed", "false");
  });
});
