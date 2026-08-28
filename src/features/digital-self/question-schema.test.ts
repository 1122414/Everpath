import { describe, expect, it } from "vitest";
import { digitalSelfAnswerSchemaFor, digitalSelfQuestionInputSchema } from "./question-schema";

const evidence = [{ type: "record" as const, id: "16100000-0000-4000-8000-000000000001", label: "表达记录", summary: "第一次表达", happenedAt: "2026-07-01T08:00:00Z", classification: "user_fact" as const }];
describe("Digital Self question schemas", () => {
  it("限制问题和最多十六项固定证据", () => {
    expect(digitalSelfQuestionInputSchema.parse({ question: "我是怎么变化的？", evidence })).toBeTruthy();
    expect(() => digitalSelfQuestionInputSchema.parse({ question: "?", evidence })).toThrow();
    expect(() => digitalSelfQuestionInputSchema.parse({ question: "问题", evidence: Array.from({ length: 17 }, () => evidence[0]) })).toThrow();
  });
  it("拒绝越界引用与无引用主观察", () => {
    const schema = digitalSelfAnswerSchemaFor({ evidenceCount: 1 });
    const answer = { summary: "有一条观察", observations: [{ statement: "表达发生变化", classification: "user_fact" as const, evidenceIndexes: [0], uncertainty: "low" as const }], conflicts: [], insufficientEvidence: false, missingEvidence: null, diagnosticBoundary: null };
    expect(schema.parse(answer)).toBeTruthy();
    expect(() => schema.parse({ ...answer, observations: [{ ...answer.observations[0], evidenceIndexes: [] }] })).toThrow();
    expect(() => schema.parse({ ...answer, observations: [{ ...answer.observations[0], evidenceIndexes: [1] }] })).toThrow();
  });
});
