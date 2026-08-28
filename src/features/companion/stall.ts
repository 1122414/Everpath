import type { Path, ProgressionEvent, TraceRecord } from "@/features/paths/types";

import type { StallCategory, StallInsight } from "./types";

const POSITIVE_RESULT = /完成了|已经完成|成功|解决了|做到了|变顺|恢复并完成|顺利完成/;

const RULES: Array<{
  category: StallCategory;
  pattern: RegExp;
  neutralLabel: string;
  operation: string;
}> = [
  {
    category: "consistency",
    pattern: /中断|没能坚持|没有坚持|没坚持|断断续续|难以持续|又停|几天没/,
    neutralLabel: "近期多次出现持续性阻力",
    operation: "把下一步缩小到一次可在 15 分钟内完成的练习，并为中断后恢复预留动作。",
  },
  {
    category: "difficulty",
    pattern: /太难|做不出来|不会继续|卡在|看不懂|反复失败|无法完成/,
    neutralLabel: "近期多次出现同类难度阻力",
    operation: "在当前阶段后插入一个聚焦练习阶段，只处理反复出现的难点。",
  },
  {
    category: "scope",
    pattern: /太多|太大|不知道从哪开始|范围失控|来不及/,
    neutralLabel: "近期多次出现范围或启动阻力",
    operation: "缩小当前阶段范围，只保留一个最小可验证结果。",
  },
];

export function detectRepeatedStall(traces: TraceRecord[]): StallInsight | null {
  const seenIds = new Set<string>();
  const recent = [...traces]
    .sort((a, b) => Date.parse(b.happenedAt) - Date.parse(a.happenedAt))
    .filter((trace) => {
      if (seenIds.has(trace.id)) return false;
      seenIds.add(trace.id);
      return true;
    })
    .slice(0, 6);

  for (const rule of RULES) {
    const evidence = recent
      .filter(
        (trace) =>
          !POSITIVE_RESULT.test(trace.content) && rule.pattern.test(trace.content),
      )
      .slice(0, 3);
    if (evidence.length < 2) continue;

    return {
      category: rule.category,
      neutralLabel: rule.neutralLabel,
      rationale: `最新六条足迹中有 ${evidence.length} 条出现了同一类阻力表达，因此提供一个可撤回的路线调整选项。`,
      uncertainty: "这只是基于近期记录的可解释规则，不代表能力、人格或长期状态。",
      operation: rule.operation,
      evidence,
    };
  }

  return null;
}

export function tracesForCurrentStage(
  path: Path,
  traces: TraceRecord[],
  progressionEvents: ProgressionEvent[],
) {
  const entry = progressionEvents.find(
    (event) => event.targetStageId === path.currentStageId,
  );
  const startedOn = (entry?.happenedAt ?? path.createdAt).slice(0, 10);
  return traces.filter(
    (trace) => trace.happenedAt.slice(0, 10) >= startedOn,
  );
}
