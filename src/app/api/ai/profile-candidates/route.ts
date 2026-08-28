import { ZodError } from "zod";

import {
  AiProviderOutputError,
  AiProviderSensitiveContextError,
  AiProviderTimeoutError,
  createSensitiveContextAiProvider,
} from "@/features/ai";
import {
  profileCandidateInputSchema,
  profileCandidateRequestSchema,
  profileCandidatesResultSchemaFor,
} from "@/features/digital-self/schemas";
import {
  getProfileCandidateContext,
  saveProfileCandidates,
} from "@/features/digital-self/queries";
import { createServerClient } from "@/lib/supabase/server";

const AI_TIMEOUT_MS = 15_000;

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return errorResponse(401, "UNAUTHORIZED", "请先登录。");

  const rawBody: unknown = await request.json().catch(() => null);
  const requestResult = profileCandidateRequestSchema.safeParse(rawBody);
  if (!requestResult.success) {
    return errorResponse(400, "INVALID_REQUEST", "请求内容不符合要求。");
  }

  const availability = createSensitiveContextAiProvider();
  if (availability.status === "unavailable") {
    return errorResponse(
      503,
      availability.reason === "sensitive_context_disabled"
        ? "SENSITIVE_CONTEXT_DISABLED"
        : "AI_UNAVAILABLE",
      "待核对内容暂时不可生成；你仍可手工添加和审阅用户事实。",
    );
  }

  let evidence;
  try {
    evidence = (await getProfileCandidateContext(user.id)).slice(0, 12);
  } catch {
    return errorResponse(503, "CONTEXT_FAILED", "个人证据暂时无法读取，请稍后重试。");
  }
  if (!evidence.length) {
    return errorResponse(422, "INSUFFICIENT_CONTEXT", "还没有足够的个人记录形成待核对内容。");
  }

  const providerInput = profileCandidateInputSchema.parse({ evidence });
  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), AI_TIMEOUT_MS);
  try {
    const rawResult = await availability.provider.generateProfileCandidates(
      providerInput,
      abortController.signal,
    );
    const result = profileCandidatesResultSchemaFor({
      evidenceCount: providerInput.evidence.length,
    }).parse(rawResult);

    let createdIds: string[];
    try {
      createdIds = await saveProfileCandidates({
        candidates: result.candidates,
        evidence: providerInput.evidence,
      });
    } catch {
      return errorResponse(
        503,
        "PERSISTENCE_FAILED",
        "内容已生成，但暂时无法安全保存，请重试。",
      );
    }

    return Response.json({ result, createdIds });
  } catch (error) {
    if (error instanceof AiProviderSensitiveContextError) {
      return errorResponse(
        503,
        "SENSITIVE_CONTEXT_DISABLED",
        "数字自我证据的外部处理尚未启用。",
      );
    }
    if (error instanceof AiProviderTimeoutError || abortController.signal.aborted) {
      return errorResponse(504, "AI_TIMEOUT", "待核对内容生成超时，请重试。");
    }
    if (error instanceof AiProviderOutputError || error instanceof ZodError) {
      return errorResponse(502, "AI_INVALID_OUTPUT", "这次生成内容无法安全使用，请重试。");
    }
    return errorResponse(502, "AI_PROVIDER_ERROR", "待核对内容生成失败，请稍后重试。");
  } finally {
    clearTimeout(timeout);
  }
}
