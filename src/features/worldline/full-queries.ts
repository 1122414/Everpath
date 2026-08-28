import { z } from "zod";

import { profileSnapshotPayloadSchema } from "@/features/digital-self/schemas";
import type { ProfileSnapshot } from "@/features/digital-self/types";
import { createServerClient } from "@/lib/supabase/server";
import { worldlineOptionSchema, type TransitionProposal } from "./engine";
import type { WorldMapping } from "./mapping";
import { worldRulesSchema, type WorldRules } from "./rules";
import { worldlineStateSchema, type WorldlineState } from "./state";

export type WorldlineTemplate = { id: string; key: string; name: string; version: number; source: string; rules: WorldRules };
export type CustomWorldRules = { id: string; name: string; version: number; rules: WorldRules };
export type WorldlineEventView = { id: string; sequence: number; optionId: string; narrative: string; eventSummary: string; resultState: WorldlineState; nextOptions: z.infer<typeof worldlineOptionSchema>[]; ruleRationale: string; createdAt: string };
export type WorldlineBranchView = { id: string; label: string; currentSequence: number; currentState: WorldlineState; parentBranchId: string | null; forkedFromEventId: string | null; events: WorldlineEventView[] };
export type FullWorldlineView = { id: string; title: string; snapshotId: string; rules: WorldRules; createdAt: string; mappings: WorldMapping[]; branches: WorldlineBranchView[] };
export type WorldlineWorkspaceData = { templates: WorldlineTemplate[]; customRules: CustomWorldRules[]; snapshots: ProfileSnapshot[]; worldlines: FullWorldlineView[] };

function mapSnapshot(row: Record<string, unknown>): ProfileSnapshot {
  const payload = profileSnapshotPayloadSchema.parse(row.snapshot);
  return { id: z.string().uuid().parse(row.id), versionNumber: z.number().int().parse(row.version_number), capturedAt: z.string().parse(row.captured_at), reason: z.enum(["baseline","manual","manual_fact","inference_confirmed","inference_rejected","inference_corrected","projection_sync"]).parse(row.reason), items: payload.items.map((item) => ({ ...item, sources: item.sources.map((source) => ({ id: source.id, type: source.type, label: source.label, happenedAt: source.happenedAt, available: source.availableAtCapture })) })) };
}

function mappingFromRow(row: Record<string, unknown>): WorldMapping {
  return { sourceProfileItemId: z.string().uuid().parse(row.source_profile_item_id), sourceStatement: z.string().parse(row.source_statement), sourceCategory: z.enum(["life_stage","skill","interest","active_path","completed_path","correction","belief","experience","achievement","preference"]).parse(row.source_category), kind: z.enum(["strength","limitation"]).parse(row.kind), worldAttribute: z.string().parse(row.world_attribute), rationale: z.string().parse(row.rationale), uncertainty: z.enum(["low","noticeable"]).parse(row.uncertainty), status: z.enum(["confirmed","rejected"]).parse(row.status) };
}

function mapEvent(row: Record<string, unknown>): WorldlineEventView {
  return { id: z.string().uuid().parse(row.id), sequence: z.number().int().parse(row.sequence_number), optionId: z.string().parse(row.option_id), narrative: z.string().parse(row.narrative), eventSummary: z.string().parse(row.event_summary), resultState: worldlineStateSchema.parse(row.result_state), nextOptions: z.array(worldlineOptionSchema).parse(row.next_options), ruleRationale: z.string().parse(row.rule_rationale), createdAt: z.string().parse(row.created_at) };
}

export async function getWorldlineWorkspace(userId: string): Promise<WorldlineWorkspaceData> {
  const supabase = await createServerClient();
  const [templatesResult, customResult, snapshotsResult, worldlinesResult] = await Promise.all([
    supabase.from("world_template_versions").select("id,template_key,version,name,source,rules").order("template_key"),
    supabase.from("custom_world_rule_sets").select("id,name,version,rules").eq("user_id",userId).order("created_at",{ascending:false}),
    supabase.from("profile_snapshots").select("id,version_number,captured_at,reason,snapshot").eq("user_id",userId).order("version_number",{ascending:true}).limit(50),
    supabase.from("worldlines").select("id,title,profile_snapshot_id,rule_snapshot,created_at,worldline_mappings(source_profile_item_id,source_statement,source_category,kind,world_attribute,rationale,uncertainty,status),worldline_branches(id,label,current_sequence,current_state,parent_branch_id,forked_from_event_id,worldline_events!worldline_events_branch_id_fkey(id,sequence_number,option_id,narrative,event_summary,result_state,next_options,rule_rationale,created_at))").eq("user_id",userId).order("created_at",{ascending:false}),
  ]);
  if (templatesResult.error || customResult.error || snapshotsResult.error || worldlinesResult.error) throw new Error("无法读取完整 Worldline 工作区");
  const templates = ((templatesResult.data ?? []) as unknown as Record<string,unknown>[]).map((row) => ({ id: z.string().uuid().parse(row.id), key: z.string().parse(row.template_key), name: z.string().parse(row.name), version: z.number().int().parse(row.version), source: z.string().parse(row.source), rules: worldRulesSchema.parse(row.rules) }));
  const customRules = ((customResult.data ?? []) as unknown as Record<string,unknown>[]).map((row) => ({ id: z.string().uuid().parse(row.id), name: z.string().parse(row.name), version: z.number().int().parse(row.version), rules: worldRulesSchema.parse(row.rules) }));
  const snapshots = ((snapshotsResult.data ?? []) as unknown as Record<string,unknown>[]).map(mapSnapshot);
  const worldlines = ((worldlinesResult.data ?? []) as unknown as Record<string,unknown>[]).map((row) => ({
    id: z.string().uuid().parse(row.id), title: z.string().parse(row.title), snapshotId: z.string().uuid().parse(row.profile_snapshot_id), rules: worldRulesSchema.parse(row.rule_snapshot), createdAt: z.string().parse(row.created_at),
    mappings: z.array(z.record(z.string(),z.unknown())).parse(row.worldline_mappings ?? []).map(mappingFromRow),
    branches: z.array(z.record(z.string(),z.unknown())).parse(row.worldline_branches ?? []).map((branch) => ({ id: z.string().uuid().parse(branch.id), label: z.string().parse(branch.label), currentSequence: z.number().int().parse(branch.current_sequence), currentState: worldlineStateSchema.parse(branch.current_state), parentBranchId: z.string().uuid().nullable().parse(branch.parent_branch_id), forkedFromEventId: z.string().uuid().nullable().parse(branch.forked_from_event_id), events: z.array(z.record(z.string(),z.unknown())).parse(branch.worldline_events ?? []).map(mapEvent).sort((a,b)=>a.sequence-b.sequence) })).sort((a,b)=>a.label.localeCompare(b.label,"zh-CN")),
  }));
  return { templates, customRules, snapshots, worldlines };
}

export type WorldlineTurnContext = { branchId: string; currentSequence: number; rules: WorldRules; mappings: WorldMapping[]; state: WorldlineState };

export async function getWorldlineTurnContext(userId: string, branchId: string): Promise<WorldlineTurnContext | null> {
  const supabase = await createServerClient();
  const { data, error } = await supabase.from("worldline_branches").select("id,current_sequence,current_state,worldlines!inner(user_id,rule_snapshot,worldline_mappings(source_profile_item_id,source_statement,source_category,kind,world_attribute,rationale,uncertainty,status))").eq("id",branchId).eq("user_id",userId).maybeSingle();
  if (error) throw new Error("无法读取世界线状态");
  if (!data) return null;
  const row = data as unknown as Record<string,unknown>;
  const worldline = row.worldlines as Record<string,unknown>;
  return { branchId: z.string().uuid().parse(row.id), currentSequence: z.number().int().parse(row.current_sequence), state: worldlineStateSchema.parse(row.current_state), rules: worldRulesSchema.parse(worldline.rule_snapshot), mappings: z.array(z.record(z.string(),z.unknown())).parse(worldline.worldline_mappings ?? []).map(mappingFromRow) };
}

export class WorldlineStaleError extends Error {}

export async function commitWorldlineTurn({ branchId, expectedSequence, proposal }: { branchId: string; expectedSequence: number; proposal: TransitionProposal }) {
  const supabase = await createServerClient();
  const { data, error } = await supabase.rpc("commit_worldline_turn", { p_branch_id: branchId, p_expected_sequence: expectedSequence, p_option_id: proposal.optionId, p_narrative: proposal.narrative, p_event_summary: proposal.eventSummary, p_next_state: proposal.nextState, p_next_options: proposal.nextOptions, p_rationale: proposal.ruleRationale });
  if (error) {
    if (error.code === "40001") throw new WorldlineStaleError("stale branch");
    throw new Error("无法保存世界线状态");
  }
  return { eventId: z.string().uuid().parse(data), state: proposal.nextState, nextOptions: proposal.nextOptions };
}
