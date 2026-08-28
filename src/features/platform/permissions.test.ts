import { describe, expect, it } from "vitest";

import { buildCompanionContext } from "./permissions";

const paths = [
  { id: "path-a", title: "编程之径", goal: "完成一个工具", activeStage: "实现核心流程" },
  { id: "path-b", title: "写作之径", goal: "完成文章", activeStage: "整理结构" },
];
const records = [
  { id: "record-a", pathId: "path-a", type: "trace", content: "完成接口测试", happenedAt: "2026-08-29T00:00:00Z" },
  { id: "record-b", pathId: "path-b", type: "belief", content: "写作需要先搭结构", happenedAt: "2026-08-28T00:00:00Z" },
];

describe("companion permission projection", () => {
  it("returns only the granted Path and linked record types", () => {
    const context = buildCompanionContext({ pathIds: ["path-a"], dataTypes: ["path", "records"] }, paths, records);
    expect(context.paths).toHaveLength(1);
    expect(context.paths[0].title).toBe("编程之径");
    expect(context.records).toEqual([records[0]]);
    expect(JSON.stringify(context)).not.toContain("写作之径");
  });

  it("omits records when only Path structure is granted", () => {
    const context = buildCompanionContext({ pathIds: ["path-a"], dataTypes: ["path"] }, paths, records);
    expect(context.paths).toHaveLength(1);
    expect(context.records).toEqual([]);
    expect(context).not.toHaveProperty("profile");
  });
});
