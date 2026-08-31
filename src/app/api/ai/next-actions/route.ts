import { ZodError } from "zod";

import {
  AiProviderOutputError,
  AiProviderTimeoutError,
} from "@/features/ai";
import { createAiProviderForUser } from "@/features/ai/user-provider";
import { getRoutePlanContext } from "@/features/companion/context";
import { saveSuggestionSession } from "@/features/companion/queries";
import {
  nextActionsInputSchema,
  nextActionsRequestSchema,
  nextActionsResultSchemaFor,
} from "@/features/companion/schemas";
import { createServerClient } from "@/lib/supabase/server";

const AI_TIMEOUT_MS = 15_000;

function errorResponse(
  status: number,
  code: string,
  message: string,
  fieldErrors?: Record<string, string[] | undefined>,
) {
  return Response.json(
    { error: { code, message, ...(fieldErrors ? { fieldErrors } : {}) } },
    { status },
  );
}

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return errorResponse(401, "UNAUTHORIZED", "请先登录后再生成下一步建议。");
  }

  let rawInput: unknown;
  try {
    rawInput = await request.json();
  } catch {
    return errorResponse(400, "INVALID_INPUT", "请求内容无法读取。");
  }

  const parsed = nextActionsRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return errorResponse(
      400,
      "INVALID_INPUT",
      "请填写 5–240 分钟的可用时间。",
      parsed.error.flatten().fieldErrors,
    );
  }

  let ownedContext: Awaited<ReturnType<typeof getRoutePlanContext>>;
  try {
    ownedContext = await getRoutePlanContext(user.id, parsed.data.pathId);
  } catch {
    return errorResponse(503, "CONTEXT_UNAVAILABLE", "暂时无法读取这条 Path，请稍后重试。");
  }
  if (!ownedContext) {
    return errorResponse(
      422,
      "INSUFFICIENT_CONTEXT",
      "这条 Path 暂时没有可用于生成建议的当前阶段。",
    );
  }

  const recentTraces = ownedContext.recentTraces.slice(0, 5);
  const providerInput = nextActionsInputSchema.parse({
    path: ownedContext.path,
    availableMinutes: parsed.data.availableMinutes,
    recentTraces: recentTraces.map(({ content, happenedAt }) => ({ content, happenedAt })),
  });
  const availability = await createAiProviderForUser({
    userId: user.id,
    supabase,
  });
  if (availability.status === "unavailable") {
    return errorResponse(503, "AI_UNAVAILABLE", "下一步建议暂时不可用，请稍后重试。");
  }

  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), AI_TIMEOUT_MS);
  try {
    const rawResult = await availability.provider.generateNextActions(
      providerInput,
      abortController.signal,
    );
    const result = nextActionsResultSchemaFor({
      availableMinutes: providerInput.availableMinutes,
      traceCount: providerInput.recentTraces.length,
    }).parse(rawResult);
    const evidenceRecordIds = result.usedTraceIndexes.map(
      (index) => recentTraces[index].id,
    );

    let sessionId: string;
    try {
      sessionId = await saveSuggestionSession({
        userId: user.id,
        pathId: ownedContext.path.id,
        stageId: ownedContext.path.currentStage.id,
        availableMinutes: providerInput.availableMinutes,
        contextNote: result.contextNote,
        actions: result.actions,
        evidenceRecordIds,
      });
    } catch {
      return errorResponse(503, "PERSISTENCE_FAILED", "建议已生成，但暂时无法安全保存，请重试。");
    }

    return Response.json({ result, sessionId });
  } catch (error) {
    if (error instanceof AiProviderTimeoutError || abortController.signal.aborted) {
      return errorResponse(504, "AI_TIMEOUT", "下一步建议生成超时，请重试。");
    }
    if (error instanceof AiProviderOutputError || error instanceof ZodError) {
      return errorResponse(502, "AI_INVALID_OUTPUT", "这次建议无法使用，请重新生成。");
    }
    return errorResponse(502, "AI_PROVIDER_ERROR", "下一步建议生成失败，请稍后重试。");
  } finally {
    clearTimeout(timeout);
  }
}
