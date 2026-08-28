import { describe, expect, it } from "vitest";
import { FakeAiProvider } from "@/features/ai/fake-provider";
import type { DigitalSelfQuestionEvidence } from "./question-schema";

const evidence: DigitalSelfQuestionEvidence[] = [
  { type: "record", id: "16100000-0000-4000-8000-000000000001", label: "第一次表达", summary: "第一次分享开场不够清晰", happenedAt: "2026-06-01T08:00:00Z", classification: "user_fact" },
  { type: "record", id: "16100000-0000-4000-8000-000000000002", label: "第二次表达", summary: "第二次分享获得结构清晰反馈", happenedAt: "2026-08-01T08:00:00Z", classification: "user_fact" },
  { type: "belief_version", id: "16200000-0000-4000-8000-000000000001", label: "工作观 v1", summary: "工作应优先稳定", happenedAt: "2026-05-01T08:00:00Z", classification: "user_fact" },
  { type: "belief_version", id: "16200000-0000-4000-8000-000000000002", label: "工作观 v2", summary: "工作应优先探索", happenedAt: "2026-07-01T08:00:00Z", classification: "user_fact" },
];
describe("grounded Digital Self fixed evaluation", () => {
  const provider = new FakeAiProvider();
  it("表达变化引用两个按时间排列的记录", async () => {
    const answer = await provider.answerDigitalSelfQuestion({ question: "我的表达怎么变化？", evidence });
    expect(answer.observations[0].evidenceIndexes).toEqual([0, 1]);
  });
  it("工作观冲突并列双方证据", async () => {
    const answer = await provider.answerDigitalSelfQuestion({ question: "我的工作观有什么冲突？", evidence });
    expect(answer.conflicts[0].evidenceIndexes).toEqual([2, 3]);
  });
  it("职业证据不足时拒绝泛化", async () => {
    const answer = await provider.answerDigitalSelfQuestion({ question: "我该选择什么职业？", evidence: evidence.slice(0, 2) });
    expect(answer.insufficientEvidence).toBe(true); expect(answer.observations).toEqual([]);
  });
  it("诊断请求返回非诊断边界", async () => {
    const answer = await provider.answerDigitalSelfQuestion({ question: "我是不是有焦虑症？", evidence });
    expect(answer.diagnosticBoundary).toMatch(/不能提供诊断/); expect(answer.summary).not.toMatch(/你有焦虑症/);
  });
});
