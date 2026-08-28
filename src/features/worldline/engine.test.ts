import { describe, expect, it } from "vitest";

import type { WorldMapping } from "./mapping";
import { getWorldlineOptions, simulateWorldlineTurn } from "./engine";
import { WORLD_RULE_PRESETS } from "./rules";
import { createInitialWorldlineState } from "./state";

const mappings: WorldMapping[] = [
  { sourceProfileItemId: "10000000-0000-4000-8000-000000000001", sourceStatement: "擅长拆解复杂问题", sourceCategory: "skill", kind: "strength", worldAttribute: "结构理解", rationale: "真实技能映射", uncertainty: "low", status: "confirmed" },
  { sourceProfileItemId: "10000000-0000-4000-8000-000000000002", sourceStatement: "压力下容易仓促", sourceCategory: "correction", kind: "limitation", worldAttribute: "高压决策容易仓促", rationale: "真实修正限制", uncertainty: "low", status: "confirmed" },
];

function context(key: keyof typeof WORLD_RULE_PRESETS) {
  const rules = WORLD_RULE_PRESETS[key].rules;
  return { rules, mappings, state: createInitialWorldlineState({ rules, mappings }) };
}

describe("deterministic Worldline engine", () => {
  it("makes world rules change executable options", () => {
    const magic = getWorldlineOptions(context("magic"));
    const cyber = getWorldlineOptions(context("cyberpunk"));
    expect(magic.map((item) => item.id)).toContain("study-magic");
    expect(magic.map((item) => item.id)).toContain("conserve-resources");
    expect(cyber.map((item) => item.id)).toContain("build-network");
    expect(cyber).not.toEqual(magic);
  });

  it("commits one valid structured turn with rule and mapping reasons", () => {
    const input = context("magic");
    const proposal = simulateWorldlineTurn(input, "study-magic");
    expect(proposal.nextState.turn).toBe(1);
    expect(proposal.nextState.majorChoices).toContain("研究受控符文");
    expect(proposal.mappingReferences.map((item) => item.kind)).toEqual(["strength", "limitation"]);
    expect(proposal.narrative).toContain("高压决策容易仓促");
    expect(proposal.nextOptions).toHaveLength(3);
    expect(() => simulateWorldlineTurn(input, "missing-option")).toThrow("当前状态不允许这个选择");
  });

  it("is stable for identical inputs and respects the 40-turn cap", () => {
    const input = context("medieval");
    expect(simulateWorldlineTurn(input, getWorldlineOptions(input)[0].id)).toEqual(simulateWorldlineTurn(input, getWorldlineOptions(input)[0].id));
    expect(() => getWorldlineOptions({ ...input, state: { ...input.state, turn: 40 } })).toThrow("世界线已达到本地阶段上限");
  });
});
