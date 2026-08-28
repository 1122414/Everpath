import { createServerClient } from "@/lib/supabase/server";

import type { NextAction, SafeResourceRecommendation } from "./schemas";
import { routeSnapshotSchema } from "./adjustment-schema";
import type { AdjustmentProposal, RouteVersionSummary, StallCategory } from "./types";

export async function saveSuggestionSession(input: {
  userId: string;
  pathId: string;
  stageId: string;
  availableMinutes: number;
  contextNote: string;
  actions: NextAction[];
  evidenceRecordIds: string[];
}): Promise<string> {
  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from("companion_suggestion_sessions")
    .insert({
      user_id: input.userId,
      path_id: input.pathId,
      stage_id: input.stageId,
      available_minutes: input.availableMinutes,
      context_note: input.contextNote,
      actions: input.actions,
      evidence_record_ids: input.evidenceRecordIds,
    })
    .select("id")
    .single();

  if (error || !data?.id) throw new Error("无法保存下一步建议会话");
  return data.id;
}

export async function saveResourceRecommendations(input: {
  userId: string;
  pathId: string;
  stageId: string;
  resources: SafeResourceRecommendation[];
}): Promise<void> {
  if (!input.resources.length) return;
  const supabase = await createServerClient();
  const { error } = await supabase.from("companion_resource_recommendations").insert(
    input.resources.map((resource) => ({
      user_id: input.userId,
      path_id: input.pathId,
      stage_id: input.stageId,
      title: resource.title,
      url: resource.url,
      provider: resource.provider,
      category: resource.category,
      reason: resource.reason,
      suggested_use: resource.suggestedUse,
    })),
  );
  if (error) throw new Error("无法保存安全资源推荐");
}

export async function getCompanionHistoryForCurrentUser(pathId: string): Promise<{
  proposals: AdjustmentProposal[];
  versions: RouteVersionSummary[];
}> {
  const supabase = await createServerClient();
  const [proposalResult, versionResult] = await Promise.all([
    supabase
      .from("path_adjustment_proposals")
      .select("id,path_id,category,rationale,operation,before_snapshot,after_snapshot,status,accepted_version_number,decided_at,created_at")
      .eq("path_id", pathId)
      .order("created_at", { ascending: false }),
    supabase
      .from("path_route_versions")
      .select("version_number,source,reason,created_at")
      .eq("path_id", pathId)
      .order("version_number", { ascending: false }),
  ]);
  if (proposalResult.error || versionResult.error) {
    throw new Error("无法读取路线调整历史");
  }
  return {
    proposals: (proposalResult.data ?? []).map((row) => ({
      id: row.id,
      pathId: row.path_id,
      category: row.category as StallCategory,
      rationale: row.rationale,
      operation: row.operation,
      before: routeSnapshotSchema.parse(row.before_snapshot),
      after: routeSnapshotSchema.parse(row.after_snapshot),
      status: row.status as AdjustmentProposal["status"],
      acceptedVersionNumber: row.accepted_version_number,
      decidedAt: row.decided_at,
      createdAt: row.created_at,
    })),
    versions: (versionResult.data ?? []).map((row) => ({
      versionNumber: row.version_number,
      source: row.source as RouteVersionSummary["source"],
      reason: row.reason,
      createdAt: row.created_at,
    })),
  };
}
