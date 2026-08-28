import { z } from "zod";

import type { WorldMapping } from "./mapping";
import type { WorldRules } from "./rules";

const boundedText = z.string().trim().min(1).max(240);
const uniqueTexts = (max: number) => z.array(boundedText).max(max).refine((items) => new Set(items).size === items.length, "内容不能重复");

export const worldlineStateSchema = z.object({
  turn: z.number().int().min(0).max(40),
  worldTime: z.string().trim().min(1).max(80),
  identity: z.string().trim().min(1).max(160),
  abilities: uniqueTexts(8),
  limitations: uniqueTexts(8),
  relationships: z.array(z.object({ name: z.string().trim().min(1).max(120), status: z.enum(["new", "trusted", "strained"]) }).strict()).max(12),
  assets: uniqueTexts(12),
  majorChoices: uniqueTexts(40),
}).strict();

export type WorldlineState = z.infer<typeof worldlineStateSchema>;

const INSTITUTIONS: Record<WorldRules["education"], string> = {
  apprenticeship: "工坊学徒",
  academy: "学院见习者",
  "open-network": "开放网络研究者",
};

const RELATIONSHIPS: Record<WorldRules["society"], string> = {
  guild: "同盟引路人",
  feudal: "城邦担保人",
  networked: "协作节点维护者",
  communal: "共同体协调者",
};

function startingAsset(rules: WorldRules) {
  if (rules.technology === "advanced") return "受限访问终端";
  if (rules.supernatural === "systematic") return "登记过的初学符文册";
  if (rules.resources === "scarce") return "一套可修补的基础工具";
  return "基础旅行与学习工具";
}

export function createInitialWorldlineState({ rules, mappings }: { rules: WorldRules; mappings: WorldMapping[] }): WorldlineState {
  const confirmed = mappings.filter((item) => item.status === "confirmed");
  const abilities = confirmed.filter((item) => item.kind === "strength").map((item) => item.worldAttribute);
  const limitations = confirmed.filter((item) => item.kind === "limitation").map((item) => item.worldAttribute);
  if (!abilities.length || !limitations.length) throw new Error("Worldline 启动需要至少一项已确认优势和一项已确认限制。");
  return worldlineStateSchema.parse({
    turn: 0,
    worldTime: "第 1 日",
    identity: `${INSTITUTIONS[rules.education]} · ${rules.society === "networked" ? "城市网络" : rules.society === "guild" ? "知识公会" : rules.society === "feudal" ? "城邦辖区" : "共同体"}`,
    abilities,
    limitations,
    relationships: [{ name: RELATIONSHIPS[rules.society], status: "new" }],
    assets: [startingAsset(rules)],
    majorChoices: [],
  });
}
