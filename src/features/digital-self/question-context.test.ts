import { describe, expect, it } from "vitest";
import { selectQuestionContext } from "./question-context";
import type { DigitalSelfQuestionEvidence } from "./question-schema";

const sources: DigitalSelfQuestionEvidence[] = Array.from({ length: 24 }, (_, index) => ({
  type: index < 8 ? "record" : index < 16 ? "belief_version" : "path",
  id: `16100000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`,
  label: index === 7 ? "公开表达复盘" : `来源 ${index}`,
  summary: index === 7 ? "公开表达变得更清晰" : "一般记录",
  happenedAt: `2026-08-${String((index % 20) + 1).padStart(2, "0")}T08:00:00Z`,
  classification: "user_fact",
}));
describe("selectQuestionContext", () => {
  it("按相关性与时间选择，单类最多五项、总量最多十六项", () => {
    const result = selectQuestionContext("我的公开表达怎么变化？", sources);
    expect(result).toHaveLength(15);
    expect(result[0].label).toBe("公开表达复盘");
    expect(Math.max(...["record", "belief_version", "path"].map((type) => result.filter((item) => item.type === type).length))).toBeLessThanOrEqual(5);
  });
});
