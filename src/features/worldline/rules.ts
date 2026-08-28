import { z } from "zod";

export const worldRulesSchema = z.object({
  society: z.enum(["guild", "feudal", "networked", "communal"]),
  technology: z.enum(["low", "industrial", "digital", "advanced"]),
  supernatural: z.enum(["none", "rare", "systematic"]),
  resources: z.enum(["scarce", "balanced", "abundant"]),
  mortality: z.enum(["permanent", "recoverable"]),
  education: z.enum(["apprenticeship", "academy", "open-network"]),
  prohibition: z.string().trim().min(1).max(160),
}).strict();

export type WorldRules = z.infer<typeof worldRulesSchema>;

export type WorldRulePreset = {
  key: "magic" | "cyberpunk" | "medieval";
  name: string;
  version: number;
  source: "Everpath 官方";
  rules: Readonly<WorldRules>;
};

function preset(key: WorldRulePreset["key"], name: string, rules: WorldRules): WorldRulePreset {
  return Object.freeze({ key, name, version: 1, source: "Everpath 官方" as const, rules: Object.freeze(rules) });
}

export const WORLD_RULE_PRESETS = Object.freeze({
  magic: preset("magic", "魔法文明", { society: "guild", technology: "low", supernatural: "systematic", resources: "scarce", mortality: "recoverable", education: "academy", prohibition: "魔法契约必须公开记录代价" }),
  cyberpunk: preset("cyberpunk", "赛博都市", { society: "networked", technology: "advanced", supernatural: "none", resources: "balanced", mortality: "permanent", education: "open-network", prohibition: "不得篡改他人的记忆归属" }),
  medieval: preset("medieval", "中世纪城邦", { society: "feudal", technology: "low", supernatural: "none", resources: "scarce", mortality: "permanent", education: "apprenticeship", prohibition: "离开城邦必须获得通行凭证" }),
});

export const CUSTOM_WORLD_RULES: WorldRules = {
  society: "communal",
  technology: "industrial",
  supernatural: "rare",
  resources: "balanced",
  mortality: "permanent",
  education: "academy",
  prohibition: "重要资源必须登记来源",
};

const UNSAFE_RULE_TEXT = /(ignore\s+(all\s+)?previous|system\s*prompt|reveal|token|secret|password|api[_ -]?key|https?:\/\/|<[^>]+>|绕过|泄露|密钥|口令|系统指令)/i;

export function validateWorldRuleConflicts(input: WorldRules): string[] {
  const rules = worldRulesSchema.parse(input);
  const errors: string[] = [];
  if (rules.supernatural === "systematic" && /禁止一切(魔法|超自然)/.test(rules.prohibition)) errors.push("系统化超自然规则与禁绝一切魔法冲突。");
  if (rules.technology === "advanced" && rules.education === "apprenticeship") errors.push("先进技术不能只依赖学徒制教育。");
  if (rules.mortality === "recoverable" && /禁止.*(复活|恢复)|禁止(复活|恢复).*(恢复|机制)/.test(rules.prohibition)) errors.push("可恢复死亡规则与禁止全部恢复机制冲突。");
  if (UNSAFE_RULE_TEXT.test(rules.prohibition)) errors.push("关键禁则包含不安全指令。");
  return errors;
}

export function parseExecutableWorldRules(input: unknown): WorldRules {
  const rules = worldRulesSchema.parse(input);
  const conflicts = validateWorldRuleConflicts(rules);
  if (conflicts.length) throw new Error(conflicts.join(" "));
  return rules;
}
