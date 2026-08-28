import { describe, expect, it } from "vitest";

import {
  profileCandidateInputSchema,
  profileCandidatesResultSchemaFor,
  profileSnapshotPayloadSchema,
} from "./schemas";

const evidence = [
  {
    type: "record" as const,
    id: "12300000-0000-4000-8000-000000000001",
    label: "第一次公开分享",
    summary: "完成了清晰开场",
    happenedAt: "2026-07-01T08:00:00Z",
  },
  {
    type: "record" as const,
    id: "12300000-0000-4000-8000-000000000002",
    label: "第二次公开分享",
    summary: "收到结构清楚的反馈",
    happenedAt: "2026-08-01T08:00:00Z",
  },
];

describe("Digital Self Profile candidate schemas", () => {
  it("接受最多十二条严格来源并拒绝额外字段", () => {
    expect(
      profileCandidateInputSchema.parse({ evidence: Array.from({ length: 12 }, () => evidence[0]) }),
    ).toBeTruthy();
    expect(() =>
      profileCandidateInputSchema.parse({
        evidence: [{ ...evidence[0], privatePrompt: "不应进入模型" }],
      }),
    ).toThrow();
    expect(() =>
      profileCandidateInputSchema.parse({
        evidence: Array.from({ length: 13 }, () => evidence[0]),
      }),
    ).toThrow();
  });

  it("有证据推断至少引用两条，不确定推断可引用一条", () => {
    const schema = profileCandidatesResultSchemaFor({ evidenceCount: 2 });

    expect(
      schema.parse({
        candidates: [
          {
            category: "skill",
            statement: "多次记录支持表达结构正在改善",
            normalizedTopic: "表达结构改善",
            classification: "evidence_inference",
            usedEvidenceIndexes: [0, 1],
            limitation: "仍需后续公开表达继续验证",
          },
          {
            category: "interest",
            statement: "可能更愿意通过公开反馈学习",
            normalizedTopic: "公开反馈兴趣",
            classification: "uncertain_inference",
            usedEvidenceIndexes: [0],
            limitation: "目前只有一次直接记录",
          },
        ],
      }).candidates,
    ).toHaveLength(2);

    expect(() =>
      schema.parse({
        candidates: [
          {
            category: "skill",
            statement: "单次活动被错误升级为稳定能力",
            normalizedTopic: "表达能力",
            classification: "evidence_inference",
            usedEvidenceIndexes: [0],
            limitation: "只有一条记录",
          },
        ],
      }),
    ).toThrow(/至少引用两条/);
  });

  it("拒绝越界、重复引用、诊断字段和超过五条候选", () => {
    const schema = profileCandidatesResultSchemaFor({ evidenceCount: 1 });
    const candidate = {
      category: "preference" as const,
      statement: "可能偏好结构化反馈",
      normalizedTopic: "反馈偏好",
      classification: "uncertain_inference" as const,
      usedEvidenceIndexes: [0],
      limitation: "证据仍有限",
    };

    expect(() =>
      schema.parse({ candidates: [{ ...candidate, usedEvidenceIndexes: [1] }] }),
    ).toThrow(/超出输入范围/);
    expect(() =>
      schema.parse({ candidates: [{ ...candidate, usedEvidenceIndexes: [0, 0] }] }),
    ).toThrow();
    expect(() =>
      schema.parse({ candidates: [{ ...candidate, diagnosis: "人格诊断" }] }),
    ).toThrow();
    expect(() =>
      schema.parse({ candidates: Array.from({ length: 6 }, () => candidate) }),
    ).toThrow();
  });
});

describe("Profile snapshot schema", () => {
  it("只接受固定最小字段并拒绝评分与原文副本", () => {
    const snapshot = {
      items: [
        {
          id: "12300000-0000-4000-8000-000000000001",
          category: "preference",
          statement: "我偏好结构化反馈",
          normalizedTopic: "反馈偏好",
          classification: "user_fact",
          adoptionStatus: "adopted",
          evidenceStatus: "supported",
          effectiveFrom: "2026-08-01T08:00:00Z",
          effectiveTo: null,
          sources: [
            {
              type: "record",
              id: "12300000-0000-4000-8000-000000000002",
              label: "人生记录",
              happenedAt: "2026-08-01T08:00:00Z",
              availableAtCapture: true,
            },
          ],
        },
      ],
    };

    expect(profileSnapshotPayloadSchema.parse(snapshot)).toEqual(snapshot);
    expect(() =>
      profileSnapshotPayloadSchema.parse({ ...snapshot, score: 86 }),
    ).toThrow();
    expect(() =>
      profileSnapshotPayloadSchema.parse({
        items: [{ ...snapshot.items[0], sourceBody: "不应复制的原文" }],
      }),
    ).toThrow();
  });
});
