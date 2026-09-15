import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CurrentPath } from "./current-path";
import type { Path } from "@/features/paths/types";

describe("首页当前路径", () => {
  it("空路径提供建立入口，不展示伪造的阶段或吉他", () => {
    render(<CurrentPath path={null} />);
    expect(screen.getByRole("link", { name: /建立第一条路径/ })).toHaveAttribute("href", "/paths/new");
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });
  it("展示真实目标与阶段，继续入口指向当前路径", () => {
    const path: Path = { id: "writing", title: "写作之径", goal: "写出自己的故事", type: "creation", status: "active", currentStageId: "s2", createdAt: "2026-09-15", updatedAt: "2026-09-15", stages: [
      { id: "s1", pathId: "writing", title: "观察", position: 1, description: "", completionCriteria: "" },
      { id: "s2", pathId: "writing", title: "表达", position: 2, description: "", completionCriteria: "" },
    ] };
    render(<CurrentPath path={path} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("写作之径");
    expect(screen.getByText("写出自己的故事")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /继续这条路/ })).toHaveAttribute("href", "/paths/writing");
    expect(screen.getByText("表达", { selector: '[aria-current="step"] *' })).toBeInTheDocument();
  });
});
