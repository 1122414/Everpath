import { describe, expect, it } from "vitest";

import type { ProfileSnapshot } from "@/features/digital-self/types";
import { proposeWorldMappings } from "./mapping";
import { WORLD_RULE_PRESETS } from "./rules";

const snapshot: ProfileSnapshot = {
  id: "10000000-0000-4000-8000-000000000001",
  versionNumber: 2,
  capturedAt: "2026-08-29T00:00:00Z",
  reason: "manual_fact",
  items: [
    ["skill", "擅长拆解复杂问题", "problem-solving", "user_fact"],
    ["correction", "压力下容易急于行动", "impatience", "user_fact"],
    ["preference", "偏好通过动手学习", "hands-on", "uncertain_inference"],
  ].map(([category, statement, normalizedTopic, classification], index) => ({
    id: `10000000-0000-4000-8000-00000000000${index + 2}`,
    category: category as ProfileSnapshot["items"][number]["category"],
    statement,
    normalizedTopic,
    classification: classification as ProfileSnapshot["items"][number]["classification"],
    adoptionStatus: "adopted" as const,
    evidenceStatus: "supported" as const,
    effectiveFrom: "2026-08-29T00:00:00Z",
    effectiveTo: null,
    sources: [],
  })),
};

describe("Reality to World mapping", () => {
  it("proposes bounded strengths and limitations without changing the snapshot", () => {
    const original = structuredClone(snapshot);
    const mappings = proposeWorldMappings(snapshot, WORLD_RULE_PRESETS.magic.rules);
    expect(mappings).toHaveLength(3);
    expect(mappings.map((item) => item.kind)).toContain("strength");
    expect(mappings.map((item) => item.kind)).toContain("limitation");
    expect(mappings.find((item) => item.sourceCategory === "preference")?.uncertainty).toBe("noticeable");
    expect(mappings.every((item) => item.status === "proposed")).toBe(true);
    expect(snapshot).toEqual(original);
  });

  it("uses executable world rules rather than changing only labels", () => {
    const magic = proposeWorldMappings(snapshot, WORLD_RULE_PRESETS.magic.rules);
    const cyber = proposeWorldMappings(snapshot, WORLD_RULE_PRESETS.cyberpunk.rules);
    expect(magic[0].worldAttribute).not.toBe(cyber[0].worldAttribute);
    expect(magic).toHaveLength(Math.min(snapshot.items.length, 6));
  });
});
