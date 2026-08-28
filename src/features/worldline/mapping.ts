import type { ProfileCategory, ProfileSnapshot } from "@/features/digital-self/types";
import type { WorldRules } from "./rules";

export type WorldMapping = {
  sourceProfileItemId: string;
  sourceStatement: string;
  sourceCategory: ProfileCategory;
  kind: "strength" | "limitation";
  worldAttribute: string;
  rationale: string;
  uncertainty: "low" | "noticeable";
  status: "proposed" | "confirmed" | "rejected";
};

const PRIORITY: Record<ProfileCategory, number> = {
  skill: 0,
  correction: 1,
  achievement: 2,
  preference: 3,
  experience: 4,
  belief: 5,
  completed_path: 6,
  active_path: 7,
  interest: 8,
  life_stage: 9,
};

function kindFor(category: ProfileCategory): WorldMapping["kind"] {
  return category === "correction" ? "limitation" : "strength";
}

function attributeFor(statement: string, kind: WorldMapping["kind"], rules: WorldRules) {
  if (kind === "limitation") return `${rules.resources === "scarce" ? "资源紧张时" : "压力情境中"}：${statement}`;
  if (rules.supernatural === "systematic") return `符文理解：${statement}`;
  if (rules.technology === "advanced") return `系统建模：${statement}`;
  if (rules.education === "apprenticeship") return `实作技艺：${statement}`;
  return `世界内能力：${statement}`;
}

export function proposeWorldMappings(snapshot: ProfileSnapshot, rules: WorldRules): WorldMapping[] {
  return [...snapshot.items]
    .filter((item) => item.adoptionStatus === "adopted")
    .sort((a, b) => PRIORITY[a.category] - PRIORITY[b.category] || a.id.localeCompare(b.id))
    .slice(0, 6)
    .map((item) => {
      const kind = kindFor(item.category);
      return {
        sourceProfileItemId: item.id,
        sourceStatement: item.statement,
        sourceCategory: item.category,
        kind,
        worldAttribute: attributeFor(item.statement, kind, rules).slice(0, 240),
        rationale: kind === "limitation" ? "真实修正项会限制高压或冒险选择" : "已采纳的真实档案在当前规则内形成对应能力",
        uncertainty: item.classification === "user_fact" && !["preference", "experience", "belief"].includes(item.category) ? "low" : "noticeable",
        status: "proposed",
      };
    });
}
