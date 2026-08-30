import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { groupLifeEventsByYear } from "./queries";
import { Timeline } from "./timeline";
import type { LifeEvent } from "./types";
import { YearChapter } from "./year-chapter";

const event: LifeEvent = {
  id: "event-1",
  kind: "milestone",
  content: "搬到新的城市",
  happenedAt: "2025-12-31T16:30:00Z",
  createdAt: "2025-12-31T16:30:01Z",
  pathTags: [{ id: "path-1", title: "城市探索" }],
  targetStageTitle: null,
};

describe("Life Timeline", () => {
  it("按用户可见年份分组 UTC 边界事件", () => {
    expect(groupLifeEventsByYear([event], "Asia/Shanghai")).toEqual([
      { year: "2026", events: [event] },
    ]);
  });

  it("展示日期、类型文字、Path 标签和全部六个筛选", () => {
    render(<Timeline events={[event]} activeFilter="all" />);

    expect(screen.getAllByText("节点")).toHaveLength(2);
    expect(screen.getByText("城市探索")).toBeInTheDocument();
    expect(screen.getByText("2026")).toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(6);
  });

  it("区分空状态与查询错误", () => {
    const { rerender } = render(<Timeline events={[]} activeFilter="belief" />);
    expect(screen.getByText("这个筛选下还没有人生变化")).toBeInTheDocument();

    rerender(<Timeline events={[]} activeFilter="all" error="读取时间轴失败" />);
    expect(screen.getByRole("alert")).toHaveTextContent("读取时间轴失败");
  });

  it("年份章节从事件派生不重复的月份与最近进入的阶段", () => {
    const events: LifeEvent[] = [
      {
        ...event,
        id: "event-aug-stage",
        kind: "progression",
        happenedAt: "2026-08-29T08:00:00Z",
        targetStageTitle: "职业探索期",
      },
      { ...event, id: "event-aug", happenedAt: "2026-08-01T08:00:00Z" },
      { ...event, id: "event-jul", happenedAt: "2026-07-01T08:00:00Z" },
    ];

    render(<YearChapter events={events} />);

    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["八月", "七月"]);
    expect(screen.getByText("职业探索期")).toBeVisible();
  });
});
