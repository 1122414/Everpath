import { createServerClient } from "@/lib/supabase/server";

import {
  profileSnapshotPayloadSchema,
  profileSnapshotReasonSchema,
  type ProfileCandidate,
  type ProfileEvidence,
} from "./schemas";
import type {
  ProfileItem,
  ProfileItemSource,
  ProfileSnapshot,
  ProfileSourceType,
} from "./types";

type SourceRow = {
  id: string;
  source_kind: string;
  profile_id: string | null;
  path_id: string | null;
  path_stage_id: string | null;
  record_id: string | null;
  progression_event_id: string | null;
  route_version_id: string | null;
  source_label: string;
  source_happened_at: string;
};

type ItemRow = {
  id: string;
  category: ProfileItem["category"];
  statement: string;
  normalized_topic: string;
  classification: ProfileItem["classification"];
  adoption_status: ProfileItem["adoptionStatus"];
  evidence_status: ProfileItem["evidenceStatus"];
  effective_from: string;
  updated_at: string;
  profile_item_sources: SourceRow[];
};

type SnapshotRow = {
  id: string;
  version_number: number;
  captured_at: string;
  reason: string;
  snapshot: unknown;
};

function sourceId(source: SourceRow) {
  return source.profile_id
    ?? source.path_id
    ?? source.path_stage_id
    ?? source.record_id
    ?? source.progression_event_id
    ?? source.route_version_id
    ?? source.id;
}

function mapSource(source: SourceRow): ProfileItemSource {
  return {
    id: sourceId(source),
    type: source.source_kind as ProfileSourceType,
    label: source.source_label,
    happenedAt: source.source_happened_at,
  };
}

function sourceKey(type: string, id: string) {
  return `${type}:${id}`;
}

export async function getDigitalSelfProfile(
  userId: string,
): Promise<{
  items: ProfileItem[];
  loadError: boolean;
  snapshots: ProfileSnapshot[];
  historyLoadError: boolean;
}> {
  const supabase = await createServerClient();
  const { error: syncError } = await supabase.rpc("sync_profile_facts");
  if (syncError) throw new Error("无法同步数字自我事实");

  const { data, error } = await supabase
    .from("profile_items")
    .select(
      "id,category,statement,normalized_topic,classification,adoption_status,evidence_status,effective_from,updated_at,profile_item_sources(id,source_kind,profile_id,path_id,path_stage_id,record_id,progression_event_id,route_version_id,source_label,source_happened_at)",
    )
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });
  if (error) throw new Error("无法读取数字自我档案");

  const [snapshotResult, sourceResult] = await Promise.all([
    supabase
      .from("profile_snapshots")
      .select("id,version_number,captured_at,reason,snapshot")
      .eq("user_id", userId)
      .order("version_number", { ascending: false })
      .limit(50),
    supabase
      .from("profile_item_sources")
      .select(
        "id,source_kind,profile_id,path_id,path_stage_id,record_id,progression_event_id,route_version_id,source_label,source_happened_at",
      )
      .limit(1000),
  ]);

  let snapshots: ProfileSnapshot[] = [];
  let historyLoadError = Boolean(snapshotResult.error || sourceResult.error);
  if (!historyLoadError) {
    const availableSources = new Set(
      ((sourceResult.data ?? []) as SourceRow[]).map((source) =>
        sourceKey(source.source_kind, sourceId(source))),
    );
    try {
      snapshots = ((snapshotResult.data ?? []) as SnapshotRow[])
        .map((row) => {
          const payload = profileSnapshotPayloadSchema.parse(row.snapshot);
          return {
            id: row.id,
            versionNumber: row.version_number,
            capturedAt: row.captured_at,
            reason: profileSnapshotReasonSchema.parse(row.reason),
            items: payload.items.map((item) => ({
              ...item,
              sources: item.sources.map((source) => ({
                id: source.id,
                type: source.type,
                label: source.label,
                happenedAt: source.happenedAt,
                available: availableSources.has(sourceKey(source.type, source.id)),
              })),
            })),
          };
        })
        .sort((a, b) => a.versionNumber - b.versionNumber);
    } catch {
      snapshots = [];
      historyLoadError = true;
    }
  }

  return {
    loadError: false,
    snapshots,
    historyLoadError,
    items: ((data ?? []) as unknown as ItemRow[]).map((row) => ({
      id: row.id,
      category: row.category,
      statement: row.statement,
      normalizedTopic: row.normalized_topic,
      classification: row.classification,
      adoptionStatus: row.adoption_status,
      evidenceStatus: row.evidence_status,
      effectiveFrom: row.effective_from,
      updatedAt: row.updated_at,
      sources: row.profile_item_sources.map(mapSource),
    })),
  };
}

export async function getProfileCandidateContext(
  userId: string,
): Promise<ProfileEvidence[]> {
  const supabase = await createServerClient();
  const [recordResult, pathResult, progressionResult, routeResult] = await Promise.all([
    supabase
      .from("records")
      .select("id,type,content,happened_at")
      .eq("user_id", userId)
      .order("happened_at", { ascending: false })
      .limit(6),
    supabase
      .from("paths")
      .select("id,title,status,goal,updated_at")
      .eq("user_id", userId)
      .in("status", ["active", "completed"])
      .order("updated_at", { ascending: false })
      .limit(3),
    supabase
      .from("progression_events")
      .select("id,reason,happened_at")
      .eq("user_id", userId)
      .order("happened_at", { ascending: false })
      .limit(2),
    supabase
      .from("path_route_versions")
      .select("id,version_number,reason,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1),
  ]);
  if (recordResult.error || pathResult.error || progressionResult.error || routeResult.error) {
    throw new Error("无法读取 Profile 候选证据");
  }

  return [
    ...(recordResult.data ?? []).map((record) => ({
      type: "record" as const,
      id: record.id,
      label: record.content.slice(0, 160),
      summary: record.content.slice(0, 500),
      happenedAt: record.happened_at,
    })),
    ...(pathResult.data ?? []).map((path) => ({
      type: "path" as const,
      id: path.id,
      label: path.title.slice(0, 160),
      summary: `状态：${path.status}；目标：${path.goal}`.slice(0, 500),
      happenedAt: path.updated_at,
    })),
    ...(progressionResult.data ?? []).map((progression) => ({
      type: "progression_event" as const,
      id: progression.id,
      label: "一次主动进境",
      summary: progression.reason.slice(0, 500),
      happenedAt: progression.happened_at,
    })),
    ...(routeResult.data ?? []).map((route) => ({
      type: "route_version" as const,
      id: route.id,
      label: `路线版本 ${route.version_number}`,
      summary: route.reason.slice(0, 500),
      happenedAt: route.created_at,
    })),
  ]
    .sort((a, b) => b.happenedAt.localeCompare(a.happenedAt))
    .slice(0, 12);
}

export async function saveProfileCandidates(input: {
  candidates: ProfileCandidate[];
  evidence: ProfileEvidence[];
}): Promise<string[]> {
  const candidates = input.candidates.map((candidate) => ({
    category: candidate.category,
    statement: candidate.statement,
    normalizedTopic: candidate.normalizedTopic,
    classification: candidate.classification,
    sources: candidate.usedEvidenceIndexes.map((index) => ({
      type: input.evidence[index].type,
      id: input.evidence[index].id,
    })),
  }));
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("create_profile_inferences", {
    p_candidates: candidates,
  });
  if (error || !Array.isArray(data) || data.some((id) => typeof id !== "string")) {
    throw new Error("无法原子保存 Profile 候选");
  }
  return data;
}
