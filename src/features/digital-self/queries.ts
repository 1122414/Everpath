import { createServerClient } from "@/lib/supabase/server";

import {
  profileSnapshotPayloadSchema,
  profileSnapshotReasonSchema,
  type ProfileCandidate,
  type ProfileEvidence,
} from "./schemas";
import type {
  LifeRelationCandidate,
  LifeRelationContextNode,
} from "./relation-schema";
import type { DigitalSelfAnswer, DigitalSelfQuestionEvidence } from "./question-schema";
import { selectQuestionContext } from "./question-context";
import type {
  BeliefRecordOption,
  BeliefTopic,
  BeliefTopicSuggestion,
  LifeRelation,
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

type BeliefVersionRow = {
  id: string;
  version_number: number;
  content: string;
  effective_from: string;
  effective_to: string | null;
  change_kind: "introduced" | "revised";
  belief_version_sources: Array<{
    id: string;
    record_id: string | null;
    source_label: string;
    source_happened_at: string;
  }>;
};

type BeliefTopicRow = {
  id: string;
  title: string;
  normalized_topic: string;
  belief_versions: BeliefVersionRow[];
};

type BeliefSuggestionRow = {
  id: string;
  suggested_topic_id: string;
  source_record_id: string;
  proposed_title: string;
  proposed_normalized_topic: string;
  proposed_content: string;
  proposed_effective_from: string;
};

type LifeRelationRow = {
  id: string;
  from_node_type: LifeRelation["from"]["type"];
  from_node_id: string;
  from_label: string;
  from_happened_at: string;
  to_node_type: LifeRelation["to"]["type"];
  to_node_id: string;
  to_label: string;
  to_happened_at: string;
  relation_type: LifeRelation["relationType"];
  statement: string;
  status: LifeRelation["status"];
  updated_at: string;
  evidence: Array<{ type: LifeRelation["from"]["type"]; id: string; label: string; happenedAt: string }>;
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

export async function getBeliefHistory(userId: string): Promise<{
  topics: BeliefTopic[];
  suggestions: BeliefTopicSuggestion[];
  beliefRecords: BeliefRecordOption[];
  loadError: boolean;
}> {
  const supabase = await createServerClient();
  const [topicResult, suggestionResult, recordResult] = await Promise.all([
    supabase
      .from("belief_topics")
      .select(
        "id,title,normalized_topic,belief_versions(id,version_number,content,effective_from,effective_to,change_kind,belief_version_sources(id,record_id,source_label,source_happened_at))",
      )
      .eq("user_id", userId)
      .order("updated_at", { ascending: false }),
    supabase
      .from("belief_topic_suggestions")
      .select(
        "id,suggested_topic_id,source_record_id,proposed_title,proposed_normalized_topic,proposed_content,proposed_effective_from",
      )
      .eq("user_id", userId)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    supabase
      .from("records")
      .select("id,content,happened_at")
      .eq("user_id", userId)
      .eq("type", "belief")
      .order("happened_at", { ascending: false })
      .limit(50),
  ]);
  if (topicResult.error || suggestionResult.error || recordResult.error) {
    throw new Error("无法读取信念版本");
  }

  const topics = ((topicResult.data ?? []) as unknown as BeliefTopicRow[]).map((topic) => ({
    id: topic.id,
    title: topic.title,
    normalizedTopic: topic.normalized_topic,
    versions: [...topic.belief_versions]
      .sort((a, b) => a.version_number - b.version_number)
      .map((version) => ({
        id: version.id,
        versionNumber: version.version_number,
        content: version.content,
        effectiveFrom: version.effective_from,
        effectiveTo: version.effective_to,
        changeKind: version.change_kind,
        sources: version.belief_version_sources.map((source) => ({
          id: source.record_id ?? source.id,
          label: source.source_label,
          happenedAt: source.source_happened_at,
          available: source.record_id !== null,
        })),
      })),
  }));
  const titleByTopic = new Map(topics.map((topic) => [topic.id, topic.title]));
  const suggestions = ((suggestionResult.data ?? []) as BeliefSuggestionRow[]).map(
    (suggestion) => ({
      id: suggestion.id,
      suggestedTopicId: suggestion.suggested_topic_id,
      suggestedTopicTitle: titleByTopic.get(suggestion.suggested_topic_id) ?? "已有主题",
      proposedTitle: suggestion.proposed_title,
      proposedNormalizedTopic: suggestion.proposed_normalized_topic,
      proposedContent: suggestion.proposed_content,
      proposedEffectiveFrom: suggestion.proposed_effective_from,
      sourceRecordId: suggestion.source_record_id,
    }),
  );

  return {
    topics,
    suggestions,
    beliefRecords: (recordResult.data ?? []).map((record) => ({
      id: record.id,
      content: record.content,
      happenedAt: record.happened_at,
    })),
    loadError: false,
  };
}

export async function getLifeRelationContext(userId: string): Promise<LifeRelationContextNode[]> {
  const supabase = await createServerClient();
  const [recordResult, beliefResult, pathResult, profileResult] = await Promise.all([
    supabase.from("records").select("id,type,content,happened_at").eq("user_id", userId).order("happened_at", { ascending: false }).limit(4),
    supabase.from("belief_versions").select("id,version_number,content,effective_from").eq("user_id", userId).order("effective_from", { ascending: false }).limit(3),
    supabase.from("paths").select("id,title,goal,updated_at").eq("user_id", userId).order("updated_at", { ascending: false }).limit(3),
    supabase.from("profile_items").select("id,statement,category,effective_from").eq("user_id", userId).eq("adoption_status", "adopted").order("effective_from", { ascending: false }).limit(2),
  ]);
  if (recordResult.error || beliefResult.error || pathResult.error || profileResult.error) throw new Error("无法读取人生关系上下文");
  return [
    ...(recordResult.data ?? []).map((row) => ({ type: "record" as const, id: row.id, label: row.content.slice(0, 160), summary: `${row.type}：${row.content}`.slice(0, 500), happenedAt: row.happened_at })),
    ...(beliefResult.data ?? []).map((row) => ({ type: "belief_version" as const, id: row.id, label: `信念 v${row.version_number}：${row.content.slice(0, 120)}`, summary: row.content.slice(0, 500), happenedAt: row.effective_from })),
    ...(pathResult.data ?? []).map((row) => ({ type: "path" as const, id: row.id, label: row.title.slice(0, 160), summary: row.goal.slice(0, 500), happenedAt: row.updated_at })),
    ...(profileResult.data ?? []).map((row) => ({ type: "profile_item" as const, id: row.id, label: row.statement.slice(0, 160), summary: `${row.category}：${row.statement}`.slice(0, 500), happenedAt: row.effective_from })),
  ].sort((a, b) => b.happenedAt.localeCompare(a.happenedAt)).slice(0, 12);
}

export async function saveLifeRelationCandidates(input: { candidates: LifeRelationCandidate[]; nodes: LifeRelationContextNode[] }): Promise<string[]> {
  const candidates = input.candidates.map((candidate) => ({
    fromType: input.nodes[candidate.fromNodeIndex].type,
    fromId: input.nodes[candidate.fromNodeIndex].id,
    toType: input.nodes[candidate.toNodeIndex].type,
    toId: input.nodes[candidate.toNodeIndex].id,
    relationType: candidate.relationType,
    statement: candidate.statement,
    evidence: candidate.evidenceNodeIndexes.map((index) => ({ type: input.nodes[index].type, id: input.nodes[index].id })),
  }));
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("create_life_relations", { p_candidates: candidates });
  if (error || !Array.isArray(data) || data.some((id) => typeof id !== "string")) throw new Error("无法原子保存人生关系");
  return data;
}

export async function getLifeRelations(): Promise<LifeRelation[]> {
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("list_life_relations");
  if (error) throw new Error("无法读取人生关系");
  return ((data ?? []) as LifeRelationRow[]).map((row) => ({
    id: row.id,
    from: { type: row.from_node_type, id: row.from_node_id, label: row.from_label, happenedAt: row.from_happened_at },
    to: { type: row.to_node_type, id: row.to_node_id, label: row.to_label, happenedAt: row.to_happened_at },
    relationType: row.relation_type,
    statement: row.statement,
    status: row.status,
    updatedAt: row.updated_at,
    evidence: row.evidence,
  }));
}

export async function getDigitalSelfQuestionContext(userId: string, question: string): Promise<DigitalSelfQuestionEvidence[]> {
  const supabase=await createServerClient();
  const [records,profiles,beliefs,relations,snapshots,paths]=await Promise.all([
    supabase.from("records").select("id,type,content,happened_at").eq("user_id",userId).order("happened_at",{ascending:false}).limit(5),
    supabase.from("profile_items").select("id,statement,classification,effective_from").eq("user_id",userId).eq("adoption_status","adopted").order("effective_from",{ascending:false}).limit(5),
    supabase.from("belief_versions").select("id,version_number,content,effective_from").eq("user_id",userId).order("effective_from",{ascending:false}).limit(5),
    supabase.from("life_relations").select("id,statement,status,created_at").eq("user_id",userId).in("status",["proposed","confirmed"]).order("created_at",{ascending:false}).limit(5),
    supabase.from("profile_snapshots").select("id,version_number,captured_at").eq("user_id",userId).order("version_number",{ascending:false}).limit(5),
    supabase.from("paths").select("id,title,goal,updated_at").eq("user_id",userId).order("updated_at",{ascending:false}).limit(5),
  ]);
  if([records,profiles,beliefs,relations,snapshots,paths].some((result)=>result.error)) throw new Error("无法读取数字自我问答证据");
  const sources:DigitalSelfQuestionEvidence[]=[
    ...(records.data??[]).map((row)=>({type:"record" as const,id:row.id,label:row.content.slice(0,160),summary:`${row.type}：${row.content}`.slice(0,500),happenedAt:row.happened_at,classification:"user_fact" as const})),
    ...(profiles.data??[]).map((row)=>({type:"profile_item" as const,id:row.id,label:row.statement.slice(0,160),summary:row.statement.slice(0,500),happenedAt:row.effective_from,classification:row.classification as DigitalSelfQuestionEvidence["classification"]})),
    ...(beliefs.data??[]).map((row)=>({type:"belief_version" as const,id:row.id,label:`信念 v${row.version_number}`,summary:row.content.slice(0,500),happenedAt:row.effective_from,classification:"user_fact" as const})),
    ...(relations.data??[]).map((row)=>({type:"life_relation" as const,id:row.id,label:"人生关系",summary:row.statement.slice(0,500),happenedAt:row.created_at,classification:row.status==="confirmed"?"user_fact" as const:"uncertain_inference" as const})),
    ...(snapshots.data??[]).map((row)=>({type:"profile_snapshot" as const,id:row.id,label:`档案版本 ${row.version_number}`,summary:`这是 ${row.captured_at} 保存的只读档案时间点`,happenedAt:row.captured_at,classification:"user_fact" as const})),
    ...(paths.data??[]).map((row)=>({type:"path" as const,id:row.id,label:row.title.slice(0,160),summary:row.goal.slice(0,500),happenedAt:row.updated_at,classification:"user_fact" as const})),
  ];
  return selectQuestionContext(question,sources);
}

export async function saveDigitalSelfAnswer(input:{question:string;answer:DigitalSelfAnswer;evidence:DigitalSelfQuestionEvidence[]}):Promise<string>{
  const supabase=await createServerClient();
  const {data,error}=await supabase.rpc("save_digital_self_answer",{p_question:input.question,p_answer:input.answer,p_sources:input.evidence.map((item)=>({type:item.type,id:item.id}))});
  if(error||typeof data!=="string")throw new Error("无法保存数字自我回答");
  return data;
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
