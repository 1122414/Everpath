import {
  AiProviderOutputError,
  AiProviderTimeoutError,
  parseAiOutput,
  type AiProvider,
} from "./provider";
import {
  pathDraftInputSchema,
  pathDraftSchema,
  worldlineLiteInputSchema,
  worldlineLiteResultSchema,
  type PathDraftInput,
  type WorldlineLiteInput,
} from "./schemas";

type FakeMode = "success" | "timeout" | "invalid" | "empty";

export class FakeAiProvider implements AiProvider {
  constructor(private readonly options: { mode?: FakeMode } = {}) {}

  async generatePathDraft(input: PathDraftInput, signal?: AbortSignal) {
    this.assertRequestCanRun(signal);
    const validInput = pathDraftInputSchema.parse(input);
    const raw = this.selectRaw({
      title: validInput.goal.slice(0, 32),
      type: "skill",
      goal: validInput.goal,
      stages: [
        {
          order: 1,
          title: "建立基线",
          description: "明确当前能力与下一步可验证目标。",
          suggestedEvidence: ["记录一次当前能力复盘"],
        },
        {
          order: 2,
          title: "持续实践",
          description: "围绕目标完成可回顾的实践。",
          suggestedEvidence: ["保存一个完成的实践案例"],
        },
        {
          order: 3,
          title: "独立验证",
          description: "在真实情境中独立完成目标。",
          suggestedEvidence: ["写下结果与复盘"],
        },
      ],
    });

    return parseAiOutput(pathDraftSchema, raw);
  }

  async generateWorldlineLite(input: WorldlineLiteInput, signal?: AbortSignal) {
    this.assertRequestCanRun(signal);
    const validInput = worldlineLiteInputSchema.parse(input);
    const reference = validInput.recentRecords[0] ?? validInput.pathSummaries[0];
    const sourceType = validInput.recentRecords.length
      ? "record"
      : validInput.pathSummaries.length
        ? "path"
        : "profile";
    const raw = this.selectRaw({
      role: `${validInput.presetWorld}中的道路记录者`,
      explanation: `这一角色映射自：${validInput.profileSummary}`,
      realReferences: [
        {
          sourceType,
          sourceIndex: 0,
          summary: reference ?? validInput.profileSummary,
        },
      ],
      simulation: "你沿着熟悉的实践方式前进，并在一次选择中看见新的可能。",
    });

    return parseAiOutput(worldlineLiteResultSchema, raw);
  }

  private assertRequestCanRun(signal?: AbortSignal) {
    if (signal?.aborted || this.options.mode === "timeout") {
      throw new AiProviderTimeoutError();
    }
  }

  private selectRaw(validValue: unknown) {
    if (this.options.mode === "invalid") {
      return { invalid: true };
    }
    if (this.options.mode === "empty") {
      return null;
    }
    if (this.options.mode && this.options.mode !== "success") {
      throw new AiProviderOutputError();
    }
    return validValue;
  }
}
