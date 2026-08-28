import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { RouteError, RouteLoading } from "./route-states";

it("为路由加载和失败提供可感知、可恢复状态", async () => {
  const reset = vi.fn();
  const { rerender } = render(<RouteLoading label="正在整理人生档案" />);
  expect(screen.getByRole("status")).toHaveTextContent("正在整理人生档案");
  expect(screen.getByRole("heading", { name: "正在整理人生档案" })).toBeVisible();

  rerender(<RouteError message="读取失败" reset={reset} />);
  expect(screen.getByRole("alert")).toHaveTextContent("读取失败");
  expect(screen.getByRole("heading", { name: "暂时无法打开这里" })).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "重新加载" }));
  expect(reset).toHaveBeenCalledOnce();
});
