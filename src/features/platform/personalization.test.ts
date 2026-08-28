import { describe, expect, it } from "vitest";

import { createAdaptationDraft, normalizeExternalActivity } from "./personalization";
import { libraryPublicationSchema } from "./schemas";

const version = libraryPublicationSchema.parse({
  pathKey: "official-reading",
  sourceType: "official",
  title: "深度阅读",
  type: "skill",
  goal: "形成阅读与复述闭环",
  targetAudience: "需要提升理解和输出的人",
  stages: [1, 2, 3].map((order) => ({ order, title: `阶段 ${order}`, description: "完成阅读", completionCriteria: "留下证据", practiceActions: ["阅读"] })),
  progressionReferences: ["真实阅读记录"],
  recommendedResources: [{ title: "公开阅读指南", url: "https://example.com/read" }],
  commonStalls: ["只收藏不阅读"],
  applicableConditions: ["愿意留下复述"],
  unsuitableConditions: ["需要考试押题"],
  updateCommitment: "每半年复核",
});

describe("platform deterministic transforms", () => {
  it("creates a review-only draft while preserving source and version", () => {
    const draft = createAdaptationDraft({ ...version, id: crypto.randomUUID(), version: 2 }, "围绕系统设计论文");
    expect(draft.source).toMatchObject({ pathKey: "official-reading", version: 2, sourceType: "official" });
    expect(draft.stages[0].practiceActions).toContain("围绕系统设计论文");
    expect(draft.confirmed).toBe(false);
  });

  it("normalizes an external id and never includes credential-like fields", () => {
    const activity = normalizeExternalActivity({
      grantId: crypto.randomUUID(), externalId: " PR-42 ", title: "完成修复", summary: "保留测试",
      occurredAt: "2026-08-29T12:00:00.000Z", sourceUrl: "https://github.com/example/repo/pull/42",
      suggestedType: "trace", targetPathIds: [crypto.randomUUID()],
    });
    expect(activity.externalId).toBe("pr-42");
    expect(JSON.stringify(activity)).not.toMatch(/token|credential|secret/i);
  });
});
