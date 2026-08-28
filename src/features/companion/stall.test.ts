import { describe, expect, it } from "vitest";

import type { Path, ProgressionEvent, TraceRecord } from "@/features/paths/types";

import { detectRepeatedStall, tracesForCurrentStage } from "./stall";

function trace(id: number, content: string, day = id): TraceRecord {
  return {
    id: `trace-${id}`,
    content,
    happenedAt: `2026-08-${String(day).padStart(2, "0")}T08:00:00Z`,
    createdAt: `2026-08-${String(day).padStart(2, "0")}T08:00:00Z`,
  };
}

describe("detectRepeatedStall", () => {
  it("没有足迹、只有一条负面足迹或两个不同类别时不提示", () => {
    expect(detectRepeatedStall([])).toBeNull();
    expect(detectRepeatedStall([trace(1, "这周练习又中断了")])).toBeNull();
    expect(
      detectRepeatedStall([
        trace(1, "这周练习又中断了"),
        trace(2, "这个和弦转换还是太难"),
      ]),
    ).toBeNull();
  });

  it("两条持续性阻力返回中性说明、操作和精确证据", () => {
    const traces = [
      trace(1, "连续计划没有坚持下来"),
      trace(2, "这周练习又中断了"),
      trace(3, "完成了一次短练习"),
    ];

    const insight = detectRepeatedStall(traces);

    expect(insight).toMatchObject({
      category: "consistency",
      neutralLabel: "近期多次出现持续性阻力",
      evidence: [traces[1], traces[0]],
    });
    expect(insight?.rationale).toContain("2 条");
    expect(insight?.uncertainty).toContain("不代表能力、人格或长期状态");
    expect(insight?.operation).toContain("15 分钟");
  });

  it("两条难度阻力可识别，并最多返回三条最新证据", () => {
    const insight = detectRepeatedStall([
      trace(1, "这个和弦转换太难，做不出来"),
      trace(2, "反复卡在同一段，不会继续"),
      trace(3, "今天还是卡在这个小节"),
      trace(4, "完成热身练习"),
    ]);

    expect(insight?.category).toBe("difficulty");
    expect(insight?.evidence.map((item) => item.id)).toEqual(["trace-3", "trace-2", "trace-1"]);
    expect(insight?.operation).toContain("聚焦练习阶段");
  });

  it("只检查最新六条不同记录，旧证据不会触发", () => {
    const traces = [
      trace(1, "任务范围太大，不知道从哪开始", 1),
      trace(2, "事情太多，范围失控", 2),
      ...Array.from({ length: 6 }, (_, index) => trace(index + 3, `完成第 ${index + 1} 次练习`, index + 10)),
    ];

    expect(detectRepeatedStall(traces)).toBeNull();
  });

  it("包含明确正向结果的 wording 不作为阻力证据", () => {
    expect(
      detectRepeatedStall([
        trace(1, "过去觉得太难，现在已经完成了"),
        trace(2, "之前总中断，今天成功恢复并完成"),
      ]),
    ).toBeNull();
  });
});

describe("tracesForCurrentStage", () => {
  it("阶段建立当天的日期型足迹属于当前阶段", () => {
    const path = {
      id: "path-1",
      title: "练习之径",
      goal: "稳定练习",
      type: "skill",
      status: "active",
      currentStageId: "stage-1",
      templateKey: null,
      templateVersion: null,
      createdAt: "2026-08-28T12:30:00Z",
      updatedAt: "2026-08-28T12:30:00Z",
      stages: [],
    } satisfies Path;

    expect(
      tracesForCurrentStage(path, [trace(1, "今天还是卡在这个小节", 28)], []),
    ).toHaveLength(1);
  });

  it("进入新阶段前一天的足迹不会参与新阶段判断", () => {
    const path = {
      id: "path-1",
      title: "练习之径",
      goal: "稳定练习",
      type: "skill",
      status: "active",
      currentStageId: "stage-2",
      templateKey: null,
      templateVersion: null,
      createdAt: "2026-08-20T08:00:00Z",
      updatedAt: "2026-08-28T08:00:00Z",
      stages: [],
    } satisfies Path;
    const progressionEvents = [{
      id: "event-1",
      pathId: "path-1",
      fromStageId: "stage-1",
      targetStageId: "stage-2",
      fromStageTitle: "开始",
      targetStageTitle: "继续",
      reason: "准备好了",
      happenedAt: "2026-08-28T12:30:00Z",
      createdAt: "2026-08-28T12:30:00Z",
      traceIds: [],
    }] satisfies ProgressionEvent[];

    expect(
      tracesForCurrentStage(path, [
        trace(1, "昨天卡在这个小节", 27),
        trace(2, "今天还是卡在这个小节", 28),
      ], progressionEvents),
    ).toHaveLength(1);
  });
});
