import { ZodError } from "zod";

import {
  AiProviderOutputError,
  AiProviderSensitiveContextError,
  AiProviderTimeoutError,
  createSensitiveContextAiProvider,
} from "@/features/ai";
import {
  lifeRelationCandidatesSchemaFor,
  lifeRelationContextSchema,
  lifeRelationRequestSchema,
} from "@/features/digital-self/relation-schema";
import {
  getLifeRelationContext,
  saveLifeRelationCandidates,
} from "@/features/digital-self/queries";
import { createServerClient } from "@/lib/supabase/server";

const AI_TIMEOUT_MS = 15_000;
const errorResponse = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status });

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return errorResponse(401, "UNAUTHORIZED", "请先登录。");
  const body: unknown = await request.json().catch(() => null);
  if (!lifeRelationRequestSchema.safeParse(body).success) {
    return errorResponse(400, "INVALID_REQUEST", "请求内容不符合要求。");
  }
  const availability = createSensitiveContextAiProvider();
  if (availability.status === "unavailable") {
    return errorResponse(503, availability.reason === "sensitive_context_disabled" ? "SENSITIVE_CONTEXT_DISABLED" : "AI_UNAVAILABLE", "人生关系建议暂时不可生成；现有关系仍可审阅。");
  }
  let nodes;
  try {
    nodes = (await getLifeRelationContext(user.id)).slice(0, 12);
  } catch {
    return errorResponse(503, "CONTEXT_FAILED", "人生关系上下文暂时无法读取。");
  }
  if (nodes.length < 2) return errorResponse(422, "INSUFFICIENT_CONTEXT", "至少需要两个真实节点才能形成关系建议。");
  const input = lifeRelationContextSchema.parse({ nodes });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), AI_TIMEOUT_MS);
  try {
    const raw = await availability.provider.generateLifeRelationCandidates(input, controller.signal);
    const result = lifeRelationCandidatesSchemaFor({ nodeCount: nodes.length }).parse(raw);
    let createdIds;
    try {
      createdIds = await saveLifeRelationCandidates({ candidates: result.candidates, nodes });
    } catch {
      return errorResponse(503, "PERSISTENCE_FAILED", "关系已生成，但暂时无法安全保存。");
    }
    return Response.json({ result, createdIds });
  } catch (error) {
    if (error instanceof AiProviderSensitiveContextError) return errorResponse(503, "SENSITIVE_CONTEXT_DISABLED", "数字自我证据的外部处理尚未启用。");
    if (error instanceof AiProviderTimeoutError || controller.signal.aborted) return errorResponse(504, "AI_TIMEOUT", "人生关系生成超时，请重试。");
    if (error instanceof AiProviderOutputError || error instanceof ZodError) return errorResponse(502, "AI_INVALID_OUTPUT", "这次关系建议无法安全使用。");
    return errorResponse(502, "AI_PROVIDER_ERROR", "人生关系生成失败，请稍后重试。");
  } finally {
    clearTimeout(timeout);
  }
}
