import { z } from "zod";

import { pathCreateSchema } from "./schema";
import {
  aiPathDraftRequestSchema,
  type AiPathDraftRequest,
  type EditablePathDraft,
} from "./ai-draft-schema";

const successResponseSchema = z
  .object({
    draft: pathCreateSchema,
  })
  .strict();

const errorResponseSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export class AiDraftRequestError extends Error {
  constructor(
    message = "草案生成失败了，你仍然可以手动建立 Path。",
    readonly code = "AI_REQUEST_FAILED",
  ) {
    super(message);
    this.name = "AiDraftRequestError";
  }
}

export async function requestAiPathDraft(
  input: AiPathDraftRequest,
): Promise<EditablePathDraft> {
  const request = aiPathDraftRequestSchema.safeParse(input);
  if (!request.success) {
    throw new AiDraftRequestError("请先填写一个清楚的目标。", "INVALID_INPUT");
  }

  let response: Response;
  try {
    response = await fetch("/api/ai/path-draft", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request.data),
    });
  } catch {
    throw new AiDraftRequestError();
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new AiDraftRequestError();
  }

  if (!response.ok) {
    const parsedError = errorResponseSchema.safeParse(body);
    throw new AiDraftRequestError(
      parsedError.success ? parsedError.data.error.message : undefined,
      parsedError.success ? parsedError.data.error.code : undefined,
    );
  }

  const parsed = successResponseSchema.safeParse(body);
  if (!parsed.success) {
    throw new AiDraftRequestError();
  }

  return parsed.data.draft;
}
