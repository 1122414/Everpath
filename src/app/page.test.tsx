import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "./page";

test("展示 Everpath 品牌和 Phase 0 状态", () => {
  render(<Home />);

  expect(
    screen.getByRole("heading", { name: /万径 Everpath/i }),
  ).toBeInTheDocument();
  expect(screen.getByText(/Phase 0 已就绪/i)).toBeInTheDocument();
});
