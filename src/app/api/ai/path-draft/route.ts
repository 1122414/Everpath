import { ZodError } from "zod";

import {
  AiProviderOutputError,
  AiProviderTimeoutError,
} from "@/features/ai";
import { createAiProviderForUser } from "@/features/ai/user-provider";
import {
  aiPathDraftRequestSchema,
  toEditablePathDraft,
  toProviderPathDraftInput,
} from "@/features/paths/ai-draft-schema";
import { createServerClient } from "@/lib/supabase/server";

const AI_TIMEOUT_MS = 15_000;

function errorResponse(
  status: number,
  code: string,
  message: string,
  fieldErrors?: Record<string, string[] | undefined>,
) {
  return Response.json(
    {
      error: {
        code,
        message,
        ...(fieldErrors ? { fieldErrors } : {}),
      },
    },
    { status },
  );
}

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return errorResponse(
      401,
      "UNAUTHORIZED",
      "请先登录后再生成 Path 草案。",
    );
  }

  let rawInput: unknown;
  try {
    rawInput = await request.json();
  } catch {
    return errorResponse(400, "INVALID_INPUT", "请求内容无法读取，请检查后重试。");
  }

  const parsed = aiPathDraftRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return errorResponse(
      400,
      "INVALID_INPUT",
      "请检查目标和补充信息。",
      parsed.error.flatten().fieldErrors,
    );
  }

  const availability = await createAiProviderForUser({
    userId: user.id,
    supabase,
  });
  if (availability.status === "unavailable") {
    return errorResponse(
      503,
      "AI_UNAVAILABLE",
      "AI 草案暂时不可用，你可以继续手动建立。",
    );
  }

  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), AI_TIMEOUT_MS);

  try {
    const providerDraft = await availability.provider.generatePathDraft(
      toProviderPathDraftInput(parsed.data),
      abortController.signal,
    );
    const draft = toEditablePathDraft(providerDraft);
    return Response.json({ draft });
  } catch (error) {
    if (error instanceof AiProviderTimeoutError || abortController.signal.aborted) {
      return errorResponse(
        504,
        "AI_TIMEOUT",
        "生成草案超时了。你可以重试，或继续手动建立。",
      );
    }
    if (error instanceof AiProviderOutputError || error instanceof ZodError) {
      return errorResponse(
        502,
        "AI_INVALID_OUTPUT",
        "这次生成的草案无法使用。你可以重试，或继续手动建立。",
      );
    }
    return errorResponse(
      502,
      "AI_PROVIDER_ERROR",
      "草案生成失败了。你可以重试，或继续手动建立。",
    );
  } finally {
    clearTimeout(timeout);
  }
}
