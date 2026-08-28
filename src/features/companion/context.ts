import { createServerClient } from "@/lib/supabase/server";

import type { PathType } from "@/features/paths/types";

export type RoutePlanContext = {
  path: {
    id: string;
    title: string;
    type: PathType;
    goal: string;
    currentStage: {
      id: string;
      title: string;
      learningContent: string;
      evidenceGuidance: string;
    };
  };
  recentTraces: Array<{
    id: string;
    content: string;
    happenedAt: string;
  }>;
};

type PathContextRow = {
  id: string;
  title: string;
  type: string;
  goal: string;
  current_stage_id: string | null;
  path_stages: Array<{
    id: string;
    title: string;
    description: string | null;
    completion_criteria: string | null;
    is_active: boolean;
  }>;
};

export async function getRoutePlanContext(
  userId: string,
  pathId: string,
): Promise<RoutePlanContext | null> {
  const supabase = await createServerClient();
  const { data: rawPath, error: pathError } = await supabase
    .from("paths")
    .select(
      "id,title,type,goal,current_stage_id,path_stages!path_stages_path_id_fkey(id,title,description,completion_criteria,is_active)",
    )
    .eq("id", pathId)
    .eq("user_id", userId)
    .maybeSingle();

  if (pathError) throw new Error("无法读取路线规划上下文");
  if (!rawPath) return null;

  const path = rawPath as unknown as PathContextRow;
  const currentStage = path.path_stages.find(
    (stage) => stage.id === path.current_stage_id && stage.is_active,
  );
  if (!currentStage) return null;

  const { data: traceRows, error: traceError } = await supabase
    .from("records")
    .select("id,content,happened_at,record_path_relations!inner(path_id)")
    .eq("user_id", userId)
    .eq("type", "trace")
    .eq("record_path_relations.path_id", pathId)
    .order("happened_at", { ascending: false })
    .limit(6);

  if (traceError) throw new Error("无法读取近期足迹");

  return {
    path: {
      id: path.id,
      title: path.title,
      type: path.type as PathType,
      goal: path.goal,
      currentStage: {
        id: currentStage.id,
        title: currentStage.title,
        learningContent: currentStage.description?.trim() || "尚未补充阶段学习内容",
        evidenceGuidance:
          currentStage.completion_criteria?.trim() || "用下一次真实行动建立证据",
      },
    },
    recentTraces: (traceRows ?? []).map((row) => ({
      id: row.id,
      content: row.content,
      happenedAt: row.happened_at,
    })),
  };
}
