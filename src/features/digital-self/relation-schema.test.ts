import { describe, expect, it } from "vitest";

import { FakeAiProvider } from "@/features/ai/fake-provider";

import {
  lifeRelationCandidatesSchemaFor,
  lifeRelationContextSchema,
} from "./relation-schema";

const nodes = [
  { type: "record" as const, id: "15300000-0000-4000-8000-000000000001", label: "创业复盘", summary: "复盘中重新理解反馈", happenedAt: "2026-07-01T08:00:00Z" },
  { type: "belief_version" as const, id: "15400000-0000-4000-8000-000000000001", label: "反馈价值 v1", summary: "公开反馈值得认真对待", happenedAt: "2026-07-02T08:00:00Z" },
  { type: "path" as const, id: "15100000-0000-4000-8000-000000000001", label: "表达之径", summary: "稳定公开表达", happenedAt: "2026-07-03T08:00:00Z" },
];

describe("Life Relation contracts", () => {
  it("上下文最多十二项且拒绝额外私有字段", () => {
    expect(lifeRelationContextSchema.parse({ nodes })).toBeTruthy();
    expect(() => lifeRelationContextSchema.parse({ nodes: Array.from({ length: 13 }, () => nodes[0]) })).toThrow();
    expect(() => lifeRelationContextSchema.parse({ nodes: [{ ...nodes[0], rawBody: "不应发送" }] })).toThrow();
  });

  it("候选必须引用不同端点、真实证据和受支持关系", () => {
    const schema = lifeRelationCandidatesSchemaFor({ nodeCount: nodes.length });
    const candidate = {
      fromNodeIndex: 0,
      toNodeIndex: 1,
      relationType: "supported" as const,
      statement: "创业复盘支持了信念 v1",
      evidenceNodeIndexes: [0],
    };
    expect(schema.parse({ candidates: [candidate] })).toBeTruthy();
    expect(() => schema.parse({ candidates: [{ ...candidate, toNodeIndex: 0 }] })).toThrow();
    expect(() => schema.parse({ candidates: [{ ...candidate, evidenceNodeIndexes: [] }] })).toThrow();
    expect(() => schema.parse({ candidates: [{ ...candidate, relationType: "caused" }] })).toThrow();
    expect(() => schema.parse({ candidates: [{ ...candidate, statement: "这证明了人格诊断并导致成功" }] })).toThrow();
  });

  it("Fake Provider 确定性生成 record→belief 与 belief→Path 建议", async () => {
    const result = await new FakeAiProvider().generateLifeRelationCandidates({ nodes });
    expect(result.candidates).toEqual([
      expect.objectContaining({ fromNodeIndex: 0, toNodeIndex: 1, relationType: "supported" }),
      expect.objectContaining({ fromNodeIndex: 1, toNodeIndex: 2, relationType: "influenced" }),
    ]);
    expect(JSON.stringify(result)).not.toMatch(/导致|证明|诊断/);
  });
});
