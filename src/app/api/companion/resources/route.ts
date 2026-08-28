import { z } from "zod";

import { getRoutePlanContext } from "@/features/companion/context";
import {
  createResourceSearchProvider,
  inferResourceCategories,
} from "@/features/companion/curated-resource-provider";
import { saveResourceRecommendations } from "@/features/companion/queries";
import { sanitizeResourceCandidates } from "@/features/companion/resource-safety";
import { createServerClient } from "@/lib/supabase/server";

const requestSchema = z.object({ pathId: z.string().uuid() }).strict();
const SEARCH_TIMEOUT_MS = 10_000;

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return errorResponse(401, "UNAUTHORIZED", "请先登录后再查看资源建议。");

  let rawInput: unknown;
  try {
    rawInput = await request.json();
  } catch {
    return errorResponse(400, "INVALID_INPUT", "请求内容无法读取。");
  }
  const parsed = requestSchema.safeParse(rawInput);
  if (!parsed.success) return errorResponse(400, "INVALID_INPUT", "Path 参数无效。");

  let context: Awaited<ReturnType<typeof getRoutePlanContext>>;
  try {
    context = await getRoutePlanContext(user.id, parsed.data.pathId);
  } catch {
    return errorResponse(503, "CONTEXT_UNAVAILABLE", "暂时无法读取当前阶段。");
  }
  if (!context) {
    return errorResponse(422, "INSUFFICIENT_CONTEXT", "这条 Path 暂时没有可用于推荐的当前阶段。");
  }

  const query = [
    context.path.title,
    context.path.goal,
    context.path.currentStage.title,
    context.path.currentStage.learningContent,
  ].join(" ");
  const categories = inferResourceCategories(query);
  if (!categories.length) return Response.json({ resources: [] });

  const provider = createResourceSearchProvider();
  const abortController = new AbortController();
  const timeout = setTimeout(() => abortController.abort(), SEARCH_TIMEOUT_MS);
  try {
    const candidates = await provider.search(
      {
        query,
        pathType: context.path.type,
        stageTitle: context.path.currentStage.title,
        categories,
      },
      abortController.signal,
    );
    const resources = sanitizeResourceCandidates(candidates, {
      pathType: context.path.type,
      stageTitle: context.path.currentStage.title,
      learningContent: context.path.currentStage.learningContent,
      categories,
    });
    if (!resources.length) return Response.json({ resources: [] });

    try {
      await saveResourceRecommendations({
        userId: user.id,
        pathId: context.path.id,
        stageId: context.path.currentStage.id,
        resources,
      });
    } catch {
      return errorResponse(503, "PERSISTENCE_FAILED", "资源已筛选，但暂时无法安全保存，请重试。");
    }
    return Response.json({ resources });
  } catch {
    return errorResponse(503, "RESOURCE_PROVIDER_ERROR", "资源推荐暂时不可用，请稍后重试。");
  } finally {
    clearTimeout(timeout);
  }
}
