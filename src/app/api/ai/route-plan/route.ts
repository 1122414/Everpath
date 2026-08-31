import { ZodError } from "zod";

import {
  AiProviderOutputError,
  AiProviderTimeoutError,
} from "@/features/ai";
import { createAiProviderForUser } from "@/features/ai/user-provider";
import { getRoutePlanContext } from "@/features/companion/context";
import {
  routePlanDraftSchema,
  routePlanInputSchema,
  routePlanRequestSchema,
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
    return errorResponse(401, "UNAUTHORIZED", "请先登录后再规划路线。");
  }

  let rawInput: unknown;
  try {
    rawInput = await request.json();
  } catch {
    return errorResponse(400, "INVALID_INPUT", "请求内容无法读取。");
  }

  const parsed = routePlanRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return errorResponse(
      400,
      "INVALID_INPUT",
      "请检查规划上下文。",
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
      "这条 Path 暂时没有可用于规划的当前阶段。",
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
      "路线规划暂时不可用，你可以保留原路线。",
    );
  }

  const providerInput = routePlanInputSchema.parse({
    path: {
      id: ownedContext.path.id,
      title: ownedContext.path.title,
      type: ownedContext.path.type,
      goal: ownedContext.path.goal,
      currentStage: {
        title: ownedContext.path.currentStage.title,
        learningContent: ownedContext.path.currentStage.learningContent,
        evidenceGuidance: ownedContext.path.currentStage.evidenceGuidance,
      },
    },
    context: parsed.data.context,
    recentTraces: ownedContext.recentTraces
      .slice(0, 6)
      .map(({ content, happenedAt }) => ({ content, happenedAt })),
  });

  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), AI_TIMEOUT_MS);
  try {
    const result = await availability.provider.generateRoutePlan(
      providerInput,
      abortController.signal,
    );
    const draft = routePlanDraftSchema.parse(result);
    return Response.json({ draft });
  } catch (error) {
    if (error instanceof AiProviderTimeoutError || abortController.signal.aborted) {
      return errorResponse(
        504,
        "AI_TIMEOUT",
        "路线规划超时，请重试或保留原路线。",
      );
    }
    if (error instanceof AiProviderOutputError || error instanceof ZodError) {
      return errorResponse(
        502,
        "AI_INVALID_OUTPUT",
        "这次路线草案无法使用，请重试或保留原路线。",
      );
    }
    return errorResponse(
      502,
      "AI_PROVIDER_ERROR",
      "路线规划失败，请重试或保留原路线。",
    );
  } finally {
    clearTimeout(timeout);
  }
}
