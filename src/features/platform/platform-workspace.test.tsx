import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PlatformWorkspace } from "./platform-workspace";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const props = {
  library: { versions: [], ownVersions: [], listings: [], adoptedVersionIds: [] },
  extension: { definitions: [], grants: [], proposals: [] },
  companion: { definitions: [], grants: [], suggestions: [], audits: [] },
  paths: [],
  issues: [],
};

describe("PlatformWorkspace", () => {
  it("默认只显示 Path Library 并能切换 Extension", async () => {
    const user = userEvent.setup();
    render(<PlatformWorkspace {...props} />);

    expect(screen.getByRole("heading", { name: "推荐路径" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "外部活动先成为候选" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Extension" }));

    expect(screen.getByRole("heading", { name: "外部活动先成为候选" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "推荐路径" })).not.toBeInTheDocument();
  });

  it("分区按钮暴露当前选择", () => {
    render(<PlatformWorkspace {...props} />);

    expect(screen.getByRole("button", { name: "Path Library" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "我的发布" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "权限与审计" })).toHaveAttribute("aria-pressed", "false");
  });
});
