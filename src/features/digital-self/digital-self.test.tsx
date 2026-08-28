import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { DigitalSelf } from "./digital-self";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const emptyProps = {
  profile: { items: [], loadError: false, snapshots: [], historyLoadError: false },
  beliefs: { topics: [], suggestions: [], beliefRecords: [], loadError: false },
  lifeRelations: { relations: [], loadError: false },
};

describe("DigitalSelf composition", () => {
  it("按档案、历史、信念、关系、问答顺序组成一个区域", () => {
    render(<DigitalSelf {...emptyProps} />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent)).toEqual([
      "档案条目",
      "档案历史",
      "信念版本",
      "人生关系",
      "我是怎么变成这样的？",
    ]);
    expect(document.body.textContent).not.toMatch(/score|radar|\d+%/i);
  });

  it("各模块错误保持局部，其他空状态仍可阅读", () => {
    render(
      <DigitalSelf
        profile={{ ...emptyProps.profile, loadError: true, historyLoadError: true }}
        beliefs={{ ...emptyProps.beliefs, loadError: true }}
        lifeRelations={{ ...emptyProps.lifeRelations, loadError: true }}
      />,
    );
    expect(screen.getAllByRole("alert")).toHaveLength(4);
    expect(screen.getByRole("heading", { name: "我是怎么变成这样的？" })).toBeVisible();
  });
});
