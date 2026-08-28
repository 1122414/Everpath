import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StallInsightCard } from "./stall-insight-card";
import type { StallInsight } from "./types";

const insight: StallInsight = {
  category: "difficulty",
  neutralLabel: "近期多次出现同类难度阻力",
  rationale: "最新六条足迹中有 2 条提到相同难度阻力。",
  uncertainty: "这只是基于近期记录的可解释规则，不代表能力、人格或长期状态。",
  operation: "在当前阶段后插入一个聚焦练习阶段，只处理反复出现的难点。",
  evidence: [
    {
      id: "trace-2",
      content: "反复卡在同一段，不会继续",
      happenedAt: "2026-08-28T08:00:00Z",
      createdAt: "2026-08-28T08:00:00Z",
    },
    {
      id: "trace-1",
      content: "这个和弦转换太难，做不出来",
      happenedAt: "2026-08-27T08:00:00Z",
      createdAt: "2026-08-27T08:00:00Z",
    },
  ],
};

describe("StallInsightCard", () => {
  it("展示提出原因、精确证据、中性不确定性与可恢复操作", () => {
    render(<StallInsightCard insight={insight} />);

    expect(screen.getByRole("heading", { name: insight.neutralLabel })).toBeVisible();
    expect(screen.getByText("为什么提出调整")).toBeVisible();
    expect(screen.getByText(insight.rationale)).toBeVisible();
    expect(screen.getByText(insight.evidence[0].content)).toBeVisible();
    expect(screen.getByText(insight.evidence[1].content)).toBeVisible();
    expect(screen.getByText(insight.uncertainty)).toBeVisible();
    expect(screen.getByText(insight.operation)).toBeVisible();
  });

  it("没有可靠重复证据时不显示调整号召", () => {
    const { container } = render(<StallInsightCard insight={null} />);

    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByText("为什么提出调整")).not.toBeInTheDocument();
  });
});
