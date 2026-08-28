import { describe, expect, it } from "vitest";

import { compareWorldlineViews, type WorldlineComparisonView } from "./comparison";
import { WORLD_RULE_PRESETS } from "./rules";

const base: WorldlineComparisonView = {
  id: "a",
  title: "魔法原线",
  snapshot: { id: "s1", versionNumber: 1, capturedAt: "2026-01-01T00:00:00Z" },
  rules: WORLD_RULE_PRESETS.magic.rules,
  mappings: { strengths: ["结构理解"], limitations: ["高压仓促"] },
  state: { turn: 1, worldTime: "第 2 日", identity: "学院成员", abilities: ["结构理解"], limitations: ["高压仓促"], relationships: [{ name: "引路人", status: "trusted" }], assets: ["符文册"], majorChoices: ["进入学院"] },
};

describe("Worldline comparison", () => {
  it("compares branches without choosing a winner", () => {
    const child = { ...base, id: "b", title: "谨慎分支", state: { ...base.state, majorChoices: ["进入学院", "谨慎休整"], assets: ["符文册", "补给"] } };
    const result = compareWorldlineViews(base, child);
    expect(result.mode).toBe("branch");
    expect(result.stateDifferences).toContain("关键选择：进入学院 → 进入学院、谨慎休整");
    expect(JSON.stringify(result)).not.toMatch(/score|winner|rank|%/i);
  });

  it("identifies rule and Real Self snapshot comparison modes", () => {
    const otherWorld = { ...base, id: "c", rules: WORLD_RULE_PRESETS.cyberpunk.rules };
    const otherSelf = { ...base, id: "d", snapshot: { id: "s2", versionNumber: 2, capturedAt: "2026-08-29T00:00:00Z" }, mappings: { strengths: ["系统建模"], limitations: ["高压仓促"] } };
    expect(compareWorldlineViews(base, otherWorld).mode).toBe("rules");
    expect(compareWorldlineViews(base, otherWorld).ruleDifferences.length).toBeGreaterThan(0);
    expect(compareWorldlineViews(base, otherSelf).mode).toBe("real-self");
    expect(compareWorldlineViews(base, otherSelf).mappingDifferences).toContain("优势：结构理解 → 系统建模");
  });
});
