import { ZodError } from "zod";

import {
  AiProviderOutputError,
  AiProviderTimeoutError,
} from "@/features/ai";
import { createAiProviderForUser } from "@/features/ai/user-provider";
import {
  getWorldlineContext,
  saveWorldlineSession,
} from "@/features/worldline/queries";
import {
  prepareWorldlineContext,
  resolveRealReferences,
  WorldlineReferenceError,
  worldlineRequestSchema,
} from "@/features/worldline/schema";
import { createServerClient } from "@/lib/supabase/server";

const AI_TIMEOUT_MS = 15_000;

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return errorResponse(401, "UNAUTHORIZED", "请先登录后再开始推演。");
  }

  let rawInput: unknown;
  try {
    rawInput = await request.json();
  } catch {
    return errorResponse(400, "INVALID_INPUT", "请求内容无法读取。");
  }
  const parsed = worldlineRequestSchema.safeParse(rawInput);
  if (!parsed.success) {
    return errorResponse(400, "INVALID_PRESET", "请选择一个可用的预设世界。");
  }

  let prepared: ReturnType<typeof prepareWorldlineContext>;
  try {
    const context = await getWorldlineContext(user.id);
    prepared = prepareWorldlineContext(context, parsed.data.presetWorld);
  } catch {
    return errorResponse(503, "CONTEXT_UNAVAILABLE", "暂时无法读取人生档案，请稍后重试。");
  }
  if (!prepared.sufficient) {
    return errorResponse(
      422,
      "INSUFFICIENT_PROFILE",
      "先补充一条 Path、人生记录或“此刻的我”，再开始推演。",
    );
  }

  const availability = await createAiProviderForUser({
    userId: user.id,
    supabase,
  });
  if (availability.status === "unavailable") {
    return errorResponse(503, "AI_UNAVAILABLE", "Worldline 暂时不可用，请稍后重试。");
  }

  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), AI_TIMEOUT_MS);
  let resolved: ReturnType<typeof resolveRealReferences>;
  try {
    const result = await availability.provider.generateWorldlineLite(
      prepared.input,
      abortController.signal,
    );
    resolved = resolveRealReferences(result, prepared.sources);
  } catch (error) {
    if (error instanceof AiProviderTimeoutError || abortController.signal.aborted) {
      return errorResponse(504, "AI_TIMEOUT", "推演超时，请稍后重试。");
    }
    if (
      error instanceof AiProviderOutputError ||
      error instanceof WorldlineReferenceError ||
      error instanceof ZodError
    ) {
      return errorResponse(502, "AI_INVALID_OUTPUT", "这次推演无法使用，请重新尝试。");
    }
    return errorResponse(502, "AI_PROVIDER_ERROR", "推演失败，请稍后重试。");
  } finally {
    clearTimeout(timeout);
  }

  try {
    const session = await saveWorldlineSession(user.id, {
      presetWorld: parsed.data.presetWorld,
      realReferences: resolved.realReferences,
      role: resolved.result.role,
      explanation: resolved.result.explanation,
      simulation: resolved.result.simulation,
    });
    return Response.json({ session });
  } catch {
    return errorResponse(
      503,
      "SESSION_SAVE_FAILED",
      "推演已完成但暂时无法保存，请重新尝试。",
    );
  }
}
