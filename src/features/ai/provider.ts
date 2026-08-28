import type { z } from "zod";

import type {
  PathDraft,
  PathDraftInput,
  WorldlineLiteInput,
  WorldlineLiteResult,
} from "./schemas";
import type {
  NextActionsInput,
  NextActionsResult,
  RoutePlanDraft,
  RoutePlanInput,
} from "@/features/companion/schemas";
import type {
  ProfileCandidateInput,
  ProfileCandidatesResult,
} from "@/features/digital-self/schemas";
import type {
  LifeRelationCandidates,
  LifeRelationContext,
} from "@/features/digital-self/relation-schema";
import type { DigitalSelfAnswer, DigitalSelfQuestionInput } from "@/features/digital-self/question-schema";

export interface AiProvider {
  generatePathDraft(input: PathDraftInput, signal?: AbortSignal): Promise<PathDraft>;
  generateRoutePlan(
    input: RoutePlanInput,
    signal?: AbortSignal,
  ): Promise<RoutePlanDraft>;
  generateNextActions(
    input: NextActionsInput,
    signal?: AbortSignal,
  ): Promise<NextActionsResult>;
  generateProfileCandidates(
    input: ProfileCandidateInput,
    signal?: AbortSignal,
  ): Promise<ProfileCandidatesResult>;
  generateLifeRelationCandidates(
    input: LifeRelationContext,
    signal?: AbortSignal,
  ): Promise<LifeRelationCandidates>;
  answerDigitalSelfQuestion(input: DigitalSelfQuestionInput, signal?: AbortSignal): Promise<DigitalSelfAnswer>;
  generateWorldlineLite(
    input: WorldlineLiteInput,
    signal?: AbortSignal,
  ): Promise<WorldlineLiteResult>;
}

export class AiProviderTimeoutError extends Error {
  readonly code = "AI_TIMEOUT";

  constructor() {
    super("AI 请求超时，请稍后重试。");
    this.name = "AiProviderTimeoutError";
  }
}

export class AiProviderOutputError extends Error {
  readonly code = "AI_INVALID_OUTPUT";

  constructor(options?: ErrorOptions) {
    super("AI 返回的数据不符合要求，请重试。", options);
    this.name = "AiProviderOutputError";
  }
}

export class AiProviderSensitiveContextError extends Error {
  readonly code = "AI_SENSITIVE_CONTEXT_DISABLED";

  constructor() {
    super("数字自我证据的外部 AI 处理尚未获得明确授权。");
    this.name = "AiProviderSensitiveContextError";
  }
}

export function parseAiOutput<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new AiProviderOutputError({ cause: parsed.error });
  }
  return parsed.data;
}
