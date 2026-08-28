import { describe, expect, it } from "vitest";

import { projectExplicitProfileFacts } from "./profile-projection";

describe("projectExplicitProfileFacts", () => {
  it("只把人生阶段、Path 状态和明确类型记录投影为用户事实", () => {
    const facts = projectExplicitProfileFacts({
      profile: {
        id: "12000000-0000-4000-8000-000000000001",
        lifeStage: "职业转型期",
        updatedAt: "2026-08-01T08:00:00Z",
      },
      paths: [
        {
          id: "12100000-0000-4000-8000-000000000001",
          title: "表达之径",
          status: "active",
          updatedAt: "2026-08-02T08:00:00Z",
        },
        {
          id: "12100000-0000-4000-8000-000000000002",
          title: "旧项目",
          status: "completed",
          updatedAt: "2026-08-03T08:00:00Z",
        },
        {
          id: "12100000-0000-4000-8000-000000000003",
          title: "暂停路线",
          status: "paused",
          updatedAt: "2026-08-04T08:00:00Z",
        },
      ],
      records: [
        {
          id: "12300000-0000-4000-8000-000000000001",
          type: "milestone",
          content: "第一次完成公开分享",
          happenedAt: "2026-08-05T08:00:00Z",
        },
        {
          id: "12300000-0000-4000-8000-000000000002",
          type: "belief",
          content: "表达需要真实反馈",
          happenedAt: "2026-08-06T08:00:00Z",
        },
        {
          id: "12300000-0000-4000-8000-000000000003",
          type: "correction",
          content: "减少没有反馈的重复练习",
          happenedAt: "2026-08-07T08:00:00Z",
        },
        {
          id: "12300000-0000-4000-8000-000000000004",
          type: "achievement",
          content: "完成主题分享",
          happenedAt: "2026-08-08T08:00:00Z",
        },
      ],
    });

    expect(facts.map(({ category, statement }) => [category, statement])).toEqual([
      ["life_stage", "人生阶段：职业转型期"],
      ["active_path", "正在走「表达之径」"],
      ["completed_path", "已完成「旧项目」"],
      ["experience", "第一次完成公开分享"],
      ["belief", "表达需要真实反馈"],
      ["correction", "减少没有反馈的重复练习"],
      ["achievement", "完成主题分享"],
    ]);
    expect(facts.every((fact) => fact.classification === "user_fact")).toBe(true);
  });

  it("不会把一次 Trace 投影成技能、兴趣或人格事实", () => {
    const facts = projectExplicitProfileFacts({
      profile: {
        id: "12000000-0000-4000-8000-000000000001",
        lifeStage: null,
        updatedAt: "2026-08-01T08:00:00Z",
      },
      paths: [],
      records: [
        {
          id: "12300000-0000-4000-8000-000000000001",
          type: "trace",
          content: "今天完成了一次钢琴练习",
          happenedAt: "2026-08-02T08:00:00Z",
        },
      ],
    });

    expect(facts).toEqual([]);
  });
});
