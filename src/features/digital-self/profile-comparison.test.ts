import { describe, expect, it } from "vitest";

import { compareProfileSnapshots } from "./profile-comparison";
import type { ProfileSnapshot, ProfileSnapshotItem } from "./types";

function item(
  id: string,
  category: ProfileSnapshotItem["category"],
  normalizedTopic: string,
  statement: string,
  evidenceStatus: ProfileSnapshotItem["evidenceStatus"] = "supported",
): ProfileSnapshotItem {
  return {
    id,
    category,
    normalizedTopic,
    statement,
    classification: "user_fact",
    adoptionStatus: "adopted",
    evidenceStatus,
    effectiveFrom: "2026-01-01T08:00:00Z",
    effectiveTo: null,
    sources: [],
  };
}

const past: ProfileSnapshot = {
  id: "13000000-0000-4000-8000-000000000001",
  versionNumber: 1,
  capturedAt: "2026-01-01T08:00:00Z",
  reason: "baseline",
  items: [
    item("past-retained", "preference", "写作方式", "我偏好先写提纲"),
    item("past-changed", "skill", "公开表达", "我正在练习公开表达"),
    item("past-ended", "interest", "钢琴", "我持续练习钢琴"),
    item("past-conflict", "belief", "行动价值", "微小行动值得长期坚持"),
  ],
};

const current: ProfileSnapshot = {
  id: "13000000-0000-4000-8000-000000000002",
  versionNumber: 2,
  capturedAt: "2026-08-29T08:00:00Z",
  reason: "manual_fact",
  items: [
    item("current-retained", "preference", "写作方式", "我偏好先写提纲"),
    item("current-changed", "skill", "公开表达", "我可以稳定完成公开表达"),
    item("current-added", "active_path", "path:表达", "正在走「表达之径」"),
    item("current-conflict-retained", "belief", "行动价值", "微小行动值得长期坚持"),
    item("current-conflict-added", "belief", "行动价值", "有时休息比继续行动更重要"),
  ],
};

describe("compareProfileSnapshots", () => {
  it("按主题稳定区分新增、变化、结束与保持", () => {
    const comparison = compareProfileSnapshots(past, current);

    expect(comparison.added.map((entry) => entry.current?.statement)).toEqual([
      "正在走「表达之径」",
      "有时休息比继续行动更重要",
    ]);
    expect(comparison.changed).toHaveLength(1);
    expect(comparison.changed[0].past?.statement).toBe("我正在练习公开表达");
    expect(comparison.changed[0].current?.statement).toBe("我可以稳定完成公开表达");
    expect(comparison.ended.map((entry) => entry.past?.statement)).toEqual([
      "我持续练习钢琴",
    ]);
    expect(comparison.retained.map((entry) => entry.current?.statement)).toEqual([
      "微小行动值得长期坚持",
      "我偏好先写提纲",
    ]);
  });

  it("同主题冲突先保留完全相同项，再把额外陈述视为新增", () => {
    const comparison = compareProfileSnapshots(past, current);
    const beliefRetained = comparison.retained.filter(
      (entry) => entry.current?.normalizedTopic === "行动价值",
    );
    const beliefAdded = comparison.added.filter(
      (entry) => entry.current?.normalizedTopic === "行动价值",
    );

    expect(beliefRetained).toHaveLength(1);
    expect(beliefAdded).toHaveLength(1);
  });

  it("保留两个真实时间点且不产生评分、百分比或排行字段", () => {
    const comparison = compareProfileSnapshots(past, current);
    expect(comparison.pastCapturedAt).toBe(past.capturedAt);
    expect(comparison.currentCapturedAt).toBe(current.capturedAt);
    expect(JSON.stringify(comparison)).not.toMatch(/score|percent|%|rank|radar/i);
  });
});
