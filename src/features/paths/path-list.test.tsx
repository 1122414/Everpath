import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { PathList } from "./path-list";
import type { Path } from "./types";

vi.mock("./actions", () => ({ updatePathStatus: vi.fn() }));
const paths: Path[] = Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, title: i === 8 ? "英语表达" : `写作路径 ${i}`, goal: "留下真实作品", type: "creation", status: i === 8 ? "paused" : "active", currentStageId: null, stages: [], createdAt: "2026-09-15", updatedAt: "2026-09-15" }));

describe("路径目录展示", () => {
  it("路径较多时可翻页，搜索会回到有效页", async () => {
    const user = userEvent.setup();
    render(<PathList paths={paths} />);
    expect(screen.getAllByRole("article")).toHaveLength(4);
    expect(screen.queryByRole("link", { name: "写作路径 7" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "下一页" }));
    expect(screen.getByRole("link", { name: "写作路径 7" })).toHaveAttribute("href", "/paths/p7");
    await user.type(screen.getByRole("searchbox", { name: "搜索路径" }), "写作路径 0");
    expect(screen.getByRole("link", { name: "写作路径 0" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "下一页" })).toBeDisabled();
  });
  it("按状态切换并在无匹配时保留搜索输入", async () => {
    const user = userEvent.setup();
    render(<PathList paths={paths} />);
    await user.click(screen.getByRole("tab", { name: /已暂停/ }));
    expect(screen.getByRole("link", { name: "英语表达" })).toBeInTheDocument();
    await user.type(screen.getByRole("searchbox", { name: "搜索路径" }), "不存在");
    expect(screen.getByText("没有找到匹配的路径")).toBeInTheDocument();
    expect(screen.getByRole("searchbox")).toHaveValue("不存在");
  });
});
