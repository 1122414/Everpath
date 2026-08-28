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

export function parseAiOutput<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new AiProviderOutputError({ cause: parsed.error });
  }
  return parsed.data;
}
