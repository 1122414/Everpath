import type { WorldRules } from "./rules";
import type { WorldlineState } from "./state";

export type WorldlineComparisonView = {
  id: string;
  title: string;
  snapshot: { id: string; versionNumber: number; capturedAt: string };
  rules: Readonly<WorldRules>;
  mappings: { strengths: string[]; limitations: string[] };
  state: WorldlineState;
};

export type WorldlineComparison = {
  mode: "branch" | "rules" | "real-self";
  sourceSummary: string;
  ruleDifferences: string[];
  mappingDifferences: string[];
  stateDifferences: string[];
};

const RULE_LABELS: Record<keyof WorldRules, string> = { society: "社会结构", technology: "技术水平", supernatural: "超自然规则", resources: "资源约束", mortality: "死亡规则", education: "教育体系", prohibition: "关键禁则" };

function listDifference(label: string, a: string[], b: string[]) {
  return a.join("、") === b.join("、") ? null : `${label}：${a.join("、") || "无"} → ${b.join("、") || "无"}`;
}

export function compareWorldlineViews(a: WorldlineComparisonView, b: WorldlineComparisonView): WorldlineComparison {
  const mode = a.snapshot.id !== b.snapshot.id ? "real-self" : JSON.stringify(a.rules) !== JSON.stringify(b.rules) ? "rules" : "branch";
  const ruleDifferences = (Object.keys(RULE_LABELS) as Array<keyof WorldRules>)
    .filter((key) => a.rules[key] !== b.rules[key])
    .map((key) => `${RULE_LABELS[key]}：${a.rules[key]} → ${b.rules[key]}`);
  const mappingDifferences = [
    listDifference("优势", a.mappings.strengths, b.mappings.strengths),
    listDifference("限制", a.mappings.limitations, b.mappings.limitations),
  ].filter((item): item is string => Boolean(item));
  const stateDifferences = [
    a.state.identity === b.state.identity ? null : `身份：${a.state.identity} → ${b.state.identity}`,
    listDifference("关键选择", a.state.majorChoices, b.state.majorChoices),
    listDifference("资产", a.state.assets, b.state.assets),
    listDifference("关系", a.state.relationships.map((item) => `${item.name}(${item.status})`), b.state.relationships.map((item) => `${item.name}(${item.status})`)),
  ].filter((item): item is string => Boolean(item));
  return {
    mode,
    sourceSummary: mode === "real-self" ? `Profile v${a.snapshot.versionNumber}（${a.snapshot.capturedAt}）与 v${b.snapshot.versionNumber}（${b.snapshot.capturedAt}）` : mode === "rules" ? "相同 Real Self 在不同世界规则下" : "同一世界线的独立分支",
    ruleDifferences,
    mappingDifferences,
    stateDifferences,
  };
}
