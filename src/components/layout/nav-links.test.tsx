import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { NavLinks } from "./nav-links";

vi.mock("next/navigation", () => ({ usePathname: () => "/paths/example" }));

it("路径详情仍标记路径导航，其他入口保持可达", () => {
  render(<NavLinks />);
  expect(screen.getByRole("link", { name: "路径" })).toHaveAttribute("aria-current", "page");
  for (const [name, href] of [["此刻", "/now"], ["人生", "/life"], ["世界线", "/worldline"]]) {
    expect(screen.getByRole("link", { name })).toHaveAttribute("href", href);
    expect(screen.getByRole("link", { name })).not.toHaveAttribute("aria-current");
  }
});
