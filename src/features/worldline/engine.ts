import { z } from "zod";

import type { WorldMapping } from "./mapping";
import type { WorldRules } from "./rules";
import { worldlineStateSchema, type WorldlineState } from "./state";

export const worldlineOptionSchema = z.object({
  id: z.string().regex(/^[a-z][a-z0-9-]{1,39}$/),
  label: z.string().trim().min(1).max(80),
  description: z.string().trim().min(1).max(240),
  risk: z.enum(["steady", "careful", "bold"]),
}).strict();
export type WorldlineOption = z.infer<typeof worldlineOptionSchema>;

export type WorldlineEngineContext = { rules: Readonly<WorldRules>; mappings: WorldMapping[]; state: WorldlineState };
export type TransitionProposal = {
  optionId: string;
  narrative: string;
  eventSummary: string;
  nextState: WorldlineState;
  nextOptions: WorldlineOption[];
  ruleRationale: string;
  mappingReferences: Array<Pick<WorldMapping, "sourceProfileItemId" | "kind" | "worldAttribute">>;
};

const SOCIETY_LABELS: Record<WorldRules["society"], string> = { guild: "加入公会协作", feudal: "建立城邦信任", networked: "连接协作网络", communal: "参与共同体协商" };

export function getWorldlineOptions({ rules, state }: WorldlineEngineContext): WorldlineOption[] {
  if (state.turn >= 40) throw new Error("世界线已达到本地阶段上限。");
  const learning: WorldlineOption = rules.supernatural === "systematic"
    ? { id: "study-magic", label: "研究受控符文", description: "用已确认能力理解规则，同时正视限制。", risk: "bold" }
    : rules.technology === "advanced"
      ? { id: "build-network", label: "建立可信网络", description: "把现实能力用于受约束的系统协作。", risk: "bold" }
      : rules.education === "apprenticeship"
        ? { id: "practice-craft", label: "完成工坊实践", description: "通过可验证实作获得认可。", risk: "steady" }
        : { id: "study-academy", label: "进入学院研习", description: "在制度内验证映射能力。", risk: "steady" };
  const social: WorldlineOption = { id: `join-${rules.society}`, label: SOCIETY_LABELS[rules.society], description: "让社会规则改变关系，而非只更换背景文案。", risk: "steady" };
  const environment: WorldlineOption = rules.resources === "scarce"
    ? { id: "conserve-resources", label: "保存关键资源", description: "接受稀缺约束，为下一轮保留选择。", risk: "careful" }
    : rules.mortality === "recoverable"
      ? { id: "attempt-recovery", label: "验证恢复规则", description: "在规则允许范围内测试恢复机制。", risk: "bold" }
      : { id: "secure-route", label: "建立安全退路", description: "永久后果下先降低不可逆风险。", risk: "careful" };
  return z.array(worldlineOptionSchema).length(3).parse([learning, social, environment]);
}

function appendUnique(items: string[], value: string, max: number) {
  return items.includes(value) ? items : [...items, value].slice(0, max);
}

export function simulateWorldlineTurn(context: WorldlineEngineContext, optionId: string): TransitionProposal {
  const options = getWorldlineOptions(context);
  const option = options.find((item) => item.id === optionId);
  if (!option) throw new Error("当前状态不允许这个选择。");
  const strength = context.mappings.find((item) => item.status === "confirmed" && item.kind === "strength");
  const limitation = context.mappings.find((item) => item.status === "confirmed" && item.kind === "limitation");
  if (!strength || !limitation) throw new Error("状态迁移缺少已确认的优势或限制。");

  const next = structuredClone(context.state);
  next.turn += 1;
  next.worldTime = `第 ${next.turn + 1} 日`;
  next.majorChoices = appendUnique(next.majorChoices, option.label, 40);
  let result = "选择改变了你在这个世界中的位置";
  if (option.id.startsWith("join-")) {
    next.relationships = next.relationships.map((relationship, index) => index === 0 ? { ...relationship, status: "trusted" as const } : relationship);
    result = "原本陌生的关系开始建立信任";
  } else if (option.id === "conserve-resources") {
    next.assets = appendUnique(next.assets, "保全的关键补给", 12);
    result = "资源被保留下来，下一轮仍有退路";
  } else if (option.id === "secure-route") {
    next.assets = appendUnique(next.assets, "确认过的安全路线", 12);
    result = "永久后果促使你先建立安全退路";
  } else if (option.id === "attempt-recovery") {
    next.identity = `${next.identity.split(" · ")[0]} · 恢复规则观察者`;
    result = "恢复规则改变了你对风险的处理方式";
  } else {
    next.identity = `${next.identity.split(" · ")[0]} · 实践成员`;
    next.assets = appendUnique(next.assets, option.id === "study-magic" ? "校验过的符文记录" : option.id === "build-network" ? "可信协作凭证" : "实践认可", 12);
    result = "现实能力通过世界规则转成了可验证的实践结果";
  }
  const nextState = worldlineStateSchema.parse(next);
  return {
    optionId,
    narrative: `你选择“${option.label}”。${result}。优势“${strength.worldAttribute}”提供了起点，但限制“${limitation.worldAttribute}”让结果保持代价与边界。`,
    eventSummary: option.label,
    nextState,
    nextOptions: getWorldlineOptions({ ...context, state: nextState }),
    ruleRationale: `该变化由 ${context.rules.society} 社会、${context.rules.resources} 资源与 ${context.rules.mortality} 后果规则共同约束。`,
    mappingReferences: [strength, limitation].map(({ sourceProfileItemId, kind, worldAttribute }) => ({ sourceProfileItemId, kind, worldAttribute })),
  };
}
