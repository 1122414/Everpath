import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import { PlatformWorkspace } from "./platform-workspace";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

it("平台只显示当前分区，切换后保留创作输入", async () => {
  const user = userEvent.setup();
  render(<PlatformWorkspace library={{ versions: [], ownVersions: [], listings: [], adoptedVersionIds: [] }} paths={[]} extension={{ definitions: [], grants: [], proposals: [] }} companion={{ definitions: [], grants: [], suggestions: [], audits: [] }} issues={[]} />);
  await user.click(screen.getByRole("tab", { name: "Creator" }));
  const title = screen.getByLabelText("标题");
  await user.clear(title);
  await user.type(title, "自己的阅读路径");
  await user.click(screen.getByRole("tab", { name: "Library" }));
  expect(title).not.toBeVisible();
  await user.click(screen.getByRole("tab", { name: "Creator" }));
  expect(screen.getByLabelText("标题")).toHaveValue("自己的阅读路径");
});
