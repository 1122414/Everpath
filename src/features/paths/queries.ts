import { createServerClient } from "@/lib/supabase/server";

import type { Path, PathStage, PathStatus, PathType } from "./types";

type PathRow = {
  id: string;
  title: string;
  type: string;
  goal: string;
  status: string;
  current_stage_id: string | null;
  created_at: string;
  updated_at: string;
  path_stages: Array<{
    id: string;
    path_id: string;
    position: number;
    title: string;
    description: string | null;
    completion_criteria: string | null;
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
    stages: [...row.path_stages].sort((a, b) => a.position - b.position).map(mapStage),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const pathSelect =
  "id,title,type,goal,status,current_stage_id,created_at,updated_at,path_stages!path_stages_path_id_fkey(id,path_id,position,title,description,completion_criteria)";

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
