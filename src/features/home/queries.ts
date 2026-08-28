import { getAuthenticatedUser, getCurrentProfile } from "@/features/auth/queries";
import { listRecentRecordsForCurrentUser } from "@/features/records/queries";
import { createServerClient } from "@/lib/supabase/server";

import type {
  HomePath,
  HomeProgressionInput,
  HomeSnapshot,
  HomeSnapshotInput,
} from "./types";

export function projectHomeSnapshot(input: HomeSnapshotInput): HomeSnapshot {
  const activePaths = [...input.paths]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);
  const progressions = [...input.progressions].sort((a, b) =>
    b.happenedAt.localeCompare(a.happenedAt),
  );
  const recentChanges = [
    ...input.records.map((record) => ({ ...record, kind: "record" as const })),
    ...progressions.map((progression) => ({
      ...progression,
      kind: "progression" as const,
    })),
  ]
    .sort((a, b) => b.happenedAt.localeCompare(a.happenedAt))
    .slice(0, 8);

  return {
    profile: input.profile,
    activePaths,
    latestProgression: progressions[0] ?? null,
    recentChanges,
  };
}

export async function getHomeSnapshot(userId: string): Promise<HomeSnapshot> {
  const [user, profile] = await Promise.all([getAuthenticatedUser(), getCurrentProfile()]);
  if (!user || user.id !== userId || !profile) throw new Error("无法读取当前用户档案");

  const supabase = await createServerClient();
  const [pathResult, recordResult, progressionResult] = await Promise.all([
    supabase
      .from("paths")
      .select(
        "id,title,current_stage_id,updated_at,path_stages!path_stages_path_id_fkey(id,title)",
      )
      .eq("status", "active")
      .order("updated_at", { ascending: false })
      .limit(4),
    listRecentRecordsForCurrentUser(8),
    supabase
      .from("progression_events")
      .select("id,path_id,target_stage_id,reason,happened_at")
      .order("happened_at", { ascending: false })
      .limit(8),
  ]);

  if (pathResult.error || progressionResult.error) throw new Error("无法读取 Home 聚合");

  const progressionRows = progressionResult.data ?? [];
  const pathIds = [...new Set(progressionRows.map((row) => row.path_id))];
  const stageIds = [...new Set(progressionRows.map((row) => row.target_stage_id))];
  const [progressionPaths, progressionStages] = await Promise.all([
    pathIds.length
      ? supabase.from("paths").select("id,title").in("id", pathIds)
      : Promise.resolve({ data: [], error: null }),
    stageIds.length
      ? supabase.from("path_stages").select("id,title").in("id", stageIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (progressionPaths.error || progressionStages.error) {
    throw new Error("无法读取最近进境详情");
  }

  const pathTitleById = new Map((progressionPaths.data ?? []).map((row) => [row.id, row.title]));
  const stageTitleById = new Map(
    (progressionStages.data ?? []).map((row) => [row.id, row.title]),
  );

  const paths: HomePath[] = (pathResult.data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    currentStageTitle:
      row.path_stages.find((stage) => stage.id === row.current_stage_id)?.title ?? null,
    updatedAt: row.updated_at,
  }));
  const progressions: HomeProgressionInput[] = progressionRows.map((row) => ({
    id: row.id,
    pathTitle: pathTitleById.get(row.path_id) ?? "已删除的 Path",
    targetStageTitle: stageTitleById.get(row.target_stage_id) ?? "未知阶段",
    reason: row.reason,
    happenedAt: row.happened_at,
  }));

  return projectHomeSnapshot({
    profile: {
      id: profile.id,
      nickname: profile.nickname,
      lifeStage: profile.lifeStage,
      currentSelf: profile.currentSelf,
    },
    paths,
    records: recordResult.map((record) => ({
      id: record.id,
      type: record.type,
      content: record.content,
      happenedAt: record.happenedAt,
      pathTitles: record.paths.map((path) => path.title),
    })),
    progressions,
  });
}
