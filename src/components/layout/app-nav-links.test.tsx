import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { describe, expect, it, vi } from "vitest";

import { AppNavLinks } from "./app-nav-links";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
}));

const items = [
  { href: "/now", label: "此刻" },
  { href: "/paths", label: "路径" },
  { href: "/life", label: "人生" },
];

describe("AppNavLinks", () => {
  it("只把当前一级入口标记为当前页", () => {
    vi.mocked(usePathname).mockReturnValue("/paths/example");

    render(<AppNavLinks items={items} />);

    expect(screen.getByRole("link", { name: "路径" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "此刻" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "人生" })).not.toHaveAttribute("aria-current");
  });
});
