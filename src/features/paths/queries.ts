import { createServerClient } from "@/lib/supabase/server";

import type {
  Path,
  PathStage,
  PathStatus,
  PathType,
  ProgressionEvent,
  TraceRecord,
} from "./types";

type PathRow = {
  id: string;
  title: string;
  type: string;
  goal: string;
  status: string;
  current_stage_id: string | null;
  template_key: string | null;
  template_version: number | null;
  created_at: string;
  updated_at: string;
  path_stages: Array<{
    id: string;
    path_id: string;
    position: number;
    title: string;
    description: string | null;
    completion_criteria: string | null;
    practice_actions: unknown;
    is_active: boolean;
    route_revision: number;
  }>;
};

function mapStage(row: PathRow["path_stages"][number]): PathStage {
  return {
    id: row.id,
    pathId: row.path_id,
    position: row.position,
    title: row.title,
    description: row.description,
    completionCriteria: row.completion_criteria,
    practiceActions: Array.isArray(row.practice_actions)
      ? row.practice_actions.filter((value): value is string => typeof value === "string")
      : [],
    isActive: row.is_active,
    routeRevision: row.route_revision,
  };
}

function mapPath(row: PathRow): Path {
  return {
    id: row.id,
    title: row.title,
    type: row.type as PathType,
    goal: row.goal,
    status: row.status as PathStatus,
    currentStageId: row.current_stage_id,
    templateKey: row.template_key,
    templateVersion: row.template_version,
    stages: [...row.path_stages]
      .filter((stage) => stage.is_active)
      .sort((a, b) => a.position - b.position)
      .map(mapStage),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const pathSelect =
  "id,title,type,goal,status,current_stage_id,template_key,template_version,created_at,updated_at,path_stages!path_stages_path_id_fkey(id,path_id,position,title,description,completion_criteria,practice_actions,is_active,route_revision)";

export async function listPathsForCurrentUser(): Promise<Path[]> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("paths")
    .select(pathSelect)
    .order("updated_at", { ascending: false });

  if (error) throw new Error("无法读取 Path 列表");
  return ((data ?? []) as unknown as PathRow[]).map(mapPath);
}

export async function getPathForCurrentUser(pathId: string): Promise<Path | null> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("paths")
    .select(pathSelect)
    .eq("id", pathId)
    .maybeSingle();

  if (error) throw new Error("无法读取 Path");
  return data ? mapPath(data as unknown as PathRow) : null;
}

export async function getPathDetailForCurrentUser(pathId: string): Promise<{
  path: Path;
  traces: TraceRecord[];
  progressionEvents: ProgressionEvent[];
} | null> {
  const path = await getPathForCurrentUser(pathId);
  if (!path) return null;

  const supabase = await createServerClient();
  const [traceResult, progressionResult, stageResult] = await Promise.all([
    supabase
      .from("records")
      .select(
        "id,content,happened_at,created_at,record_path_relations!inner(path_id)",
      )
      .eq("type", "trace")
      .eq("record_path_relations.path_id", pathId)
      .order("happened_at", { ascending: false }),
    supabase
      .from("progression_events")
      .select(
        "id,path_id,from_stage_id,target_stage_id,reason,happened_at,created_at,progression_event_traces(record_id)",
      )
      .eq("path_id", pathId)
      .order("happened_at", { ascending: false }),
    supabase
      .from("path_stages")
      .select("id,title")
      .eq("path_id", pathId),
  ]);

  if (traceResult.error || progressionResult.error || stageResult.error) {
    throw new Error("无法读取 Path 历史");
  }

  const traces: TraceRecord[] = (traceResult.data ?? []).map((row) => ({
    id: row.id,
    content: row.content,
    happenedAt: row.happened_at,
    createdAt: row.created_at,
  }));
  const stageTitleById = new Map(
    (stageResult.data ?? []).map((stage) => [stage.id, stage.title]),
  );
  const progressionEvents: ProgressionEvent[] = (progressionResult.data ?? []).map(
    (row) => ({
      id: row.id,
      pathId: row.path_id,
      fromStageId: row.from_stage_id,
      targetStageId: row.target_stage_id,
      reason: row.reason,
      happenedAt: row.happened_at,
      createdAt: row.created_at,
      traceIds: row.progression_event_traces.map((relation) => relation.record_id),
      fromStageTitle: stageTitleById.get(row.from_stage_id),
      targetStageTitle: stageTitleById.get(row.target_stage_id),
    }),
  );

  return { path, traces, progressionEvents };
}
