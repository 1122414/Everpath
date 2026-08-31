import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { DigitalSelf } from "./digital-self";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const emptyProps = {
  profile: { items: [], loadError: false, snapshots: [], historyLoadError: false },
  beliefs: { topics: [], suggestions: [], beliefRecords: [], loadError: false },
  lifeRelations: { relations: [], loadError: false },
};

describe("DigitalSelf composition", () => {
  it("默认聚焦档案历史并按标签切换单一模块", async () => {
    const user = userEvent.setup();
    render(<DigitalSelf {...emptyProps} />);

    expect(screen.getByRole("heading", { name: "档案历史" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "信念版本" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "信念" }));

    expect(screen.getByRole("heading", { name: "信念版本" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "档案历史" })).not.toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/score|radar|\d+%/i);
  });

  it("每个标签都有清楚名称且一次只挂载一个面板", () => {
    render(
      <DigitalSelf
        profile={{ ...emptyProps.profile, loadError: true, historyLoadError: true }}
        beliefs={{ ...emptyProps.beliefs, loadError: true }}
        lifeRelations={{ ...emptyProps.lifeRelations, loadError: true }}
      />,
    );

    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "档案",
      "历史",
      "信念",
      "关系",
      "问答",
    ]);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.queryByRole("heading", { name: "我是怎么变成这样的？" })).not.toBeInTheDocument();
  });
});
