import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Home from "./page";

test("展示 Everpath 品牌与正式产品 Slogan", () => {
  render(<Home />);

  expect(screen.getAllByText(/万径 Everpath/i).length).toBeGreaterThan(0);
  expect(screen.getByText("记录你走过的路，也找到下一条路。")).toBeInTheDocument();
});
