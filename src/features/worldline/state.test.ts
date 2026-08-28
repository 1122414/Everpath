import { describe, expect, it } from "vitest";

import { createInitialWorldlineState, worldlineStateSchema } from "./state";
import { WORLD_RULE_PRESETS } from "./rules";
import type { WorldMapping } from "./mapping";

const mappings: WorldMapping[] = [
  { sourceProfileItemId: "10000000-0000-4000-8000-000000000001", sourceStatement: "擅长拆解复杂问题", sourceCategory: "skill", kind: "strength", worldAttribute: "结构理解", rationale: "现实技能在世界规则内的对应能力", uncertainty: "low", status: "confirmed" },
  { sourceProfileItemId: "10000000-0000-4000-8000-000000000002", sourceStatement: "压力下容易急于行动", sourceCategory: "correction", kind: "limitation", worldAttribute: "高压决策容易仓促", rationale: "真实修正项会限制冒险选择", uncertainty: "low", status: "confirmed" },
];

describe("Worldline initial state", () => {
  it("uses both confirmed strengths and limitations", () => {
    const state = createInitialWorldlineState({ rules: WORLD_RULE_PRESETS.magic.rules, mappings });
    expect(state.abilities).toEqual(["结构理解"]);
    expect(state.limitations).toEqual(["高压决策容易仓促"]);
    expect(state.identity).toContain("学院");
    expect(JSON.stringify(state)).not.toMatch(/score|percent|xp|level/i);
    expect(() => worldlineStateSchema.parse({ ...state, score: 1 })).toThrow();
  });

  it("changes actual identity and starting assets across rules", () => {
    const magic = createInitialWorldlineState({ rules: WORLD_RULE_PRESETS.magic.rules, mappings });
    const cyber = createInitialWorldlineState({ rules: WORLD_RULE_PRESETS.cyberpunk.rules, mappings });
    expect(magic.identity).not.toBe(cyber.identity);
    expect(magic.assets).not.toEqual(cyber.assets);
  });
});
