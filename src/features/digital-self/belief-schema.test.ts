import { describe, expect, it } from "vitest";

import {
  appendBeliefVersionFormSchema,
  beliefSuggestionDecisionFormSchema,
  createBeliefTopicFormSchema,
} from "./belief-schema";

describe("Belief history form schemas", () => {
  it("接受有界的新主题与已有 belief 记录来源", () => {
    expect(
      createBeliefTopicFormSchema.parse({
        title: "行动的价值",
        normalizedTopic: "行动价值",
        content: "微小行动值得长期坚持",
        effectiveFrom: "2026-06-01",
        recordId: "14100000-0000-4000-8000-000000000001",
      }),
    ).toBeTruthy();
    expect(() =>
      createBeliefTopicFormSchema.parse({
        title: "",
        normalizedTopic: "行动价值",
        content: "内容",
        effectiveFrom: "2026-06-01",
        recordId: "",
      }),
    ).toThrow();
    expect(() =>
      createBeliefTopicFormSchema.parse({
        title: "主题",
        normalizedTopic: "主题",
        content: "x".repeat(501),
        effectiveFrom: "2026-06-01",
        recordId: "not-a-uuid",
      }),
    ).toThrow();
  });

  it("同主题追加要求真实主题、内容和日期", () => {
    expect(
      appendBeliefVersionFormSchema.parse({
        topicId: "14200000-0000-4000-8000-000000000001",
        content: "持续行动也需要允许休息",
        effectiveFrom: "2026-07-01",
        recordId: "",
      }),
    ).toBeTruthy();
    expect(() =>
      appendBeliefVersionFormSchema.parse({
        topicId: "invalid",
        content: "",
        effectiveFrom: "未来某天",
        recordId: "",
      }),
    ).toThrow();
  });

  it("合并建议只接受明确的合并或分开决定", () => {
    const base = { suggestionId: "14300000-0000-4000-8000-000000000001" };
    expect(beliefSuggestionDecisionFormSchema.parse({ ...base, decision: "merge" })).toBeTruthy();
    expect(beliefSuggestionDecisionFormSchema.parse({ ...base, decision: "separate" })).toBeTruthy();
    expect(() =>
      beliefSuggestionDecisionFormSchema.parse({ ...base, decision: "later" }),
    ).toThrow();
  });
});
