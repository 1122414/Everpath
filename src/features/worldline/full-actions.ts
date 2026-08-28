"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { profileSnapshotPayloadSchema } from "@/features/digital-self/schemas";
import type { ProfileSnapshot } from "@/features/digital-self/types";
import { createServerClient } from "@/lib/supabase/server";
import { getWorldlineOptions } from "./engine";
import { proposeWorldMappings, type WorldMapping } from "./mapping";
import { parseExecutableWorldRules, validateWorldRuleConflicts, worldRulesSchema } from "./rules";
import { createInitialWorldlineState } from "./state";

type ActionResult = { ok: true; id: string } | { ok: false; message: string };
const stringValue = (data: FormData,key:string) => typeof data.get(key)==="string" ? data.get(key) as string : "";
const launchSchema = z.object({ snapshotId:z.string().uuid(), ruleKind:z.enum(["template","custom"]), ruleId:z.string().uuid(), title:z.string().trim().min(1).max(80), mappings:z.string().min(2).max(12000) }).strict();
const reviewedMappingsSchema = z.array(z.object({ sourceProfileItemId:z.string().uuid(), kind:z.enum(["strength","limitation"]), worldAttribute:z.string().trim().min(1).max(240), rationale:z.string().trim().min(1).max(500), status:z.enum(["confirmed","rejected"]) }).strict()).min(2).max(6);

async function authenticatedClient() {
  const supabase = await createServerClient();
  const { data:{ user } } = await supabase.auth.getUser();
  return user ? { supabase, user } : null;
}

export async function createCustomWorldRulesAction(data:FormData):Promise<ActionResult> {
  const name=stringValue(data,"name").trim(); let raw:unknown;
  try { raw=JSON.parse(stringValue(data,"rules")); } catch { return {ok:false,message:"世界规则无法读取。"}; }
  const parsed=worldRulesSchema.safeParse(raw);
  if(!name || name.length>80 || !parsed.success) return {ok:false,message:"请补全有效的七项世界规则。"};
  const conflicts=validateWorldRuleConflicts(parsed.data); if(conflicts.length) return {ok:false,message:conflicts.join(" ")};
  const auth=await authenticatedClient(); if(!auth) return {ok:false,message:"请先登录。"};
  const {data:id,error}=await auth.supabase.rpc("create_custom_world_rules",{p_name:name,p_rules:parsed.data});
  if(error || typeof id!=="string") return {ok:false,message:"自定义规则暂时无法保存，请稍后重试。"};
  revalidatePath("/worldline"); return {ok:true,id};
}

export async function createWorldlineAction(data:FormData):Promise<ActionResult> {
  const parsed=launchSchema.safeParse({snapshotId:stringValue(data,"snapshotId"),ruleKind:stringValue(data,"ruleKind"),ruleId:stringValue(data,"ruleId"),title:stringValue(data,"title"),mappings:stringValue(data,"mappings")});
  if(!parsed.success) return {ok:false,message:"请完成真实版本、规则和映射审核。"};
  const reviews=reviewedMappingsSchema.safeParse((()=>{try{return JSON.parse(parsed.data.mappings);}catch{return null;}})());
  if(!reviews.success) return {ok:false,message:"映射审核内容无效，请重新检查。"};
  const auth=await authenticatedClient(); if(!auth) return {ok:false,message:"请先登录。"};
  const snapshotResult=await auth.supabase.from("profile_snapshots").select("id,version_number,captured_at,reason,snapshot").eq("id",parsed.data.snapshotId).eq("user_id",auth.user.id).maybeSingle();
  const ruleQuery=auth.supabase.from(parsed.data.ruleKind==="template"?"world_template_versions":"custom_world_rule_sets").select("id,rules").eq("id",parsed.data.ruleId);
  const ruleResult=parsed.data.ruleKind==="custom" ? await ruleQuery.eq("user_id",auth.user.id).maybeSingle() : await ruleQuery.maybeSingle();
  if(snapshotResult.error || !snapshotResult.data || ruleResult.error || !ruleResult.data) return {ok:false,message:"真实档案版本或世界规则不可用。"};
  const payload=profileSnapshotPayloadSchema.safeParse(snapshotResult.data.snapshot); const rulesParsed=worldRulesSchema.safeParse(ruleResult.data.rules);
  if(!payload.success || !rulesParsed.success) return {ok:false,message:"真实档案版本或世界规则无法校验。"};
  let rules; try { rules=parseExecutableWorldRules(rulesParsed.data); } catch(error) { return {ok:false,message:error instanceof Error?error.message:"世界规则冲突。"}; }
  const snapshot:ProfileSnapshot={id:snapshotResult.data.id,versionNumber:snapshotResult.data.version_number,capturedAt:snapshotResult.data.captured_at,reason:snapshotResult.data.reason as ProfileSnapshot["reason"],items:payload.data.items.map((item)=>({...item,sources:item.sources.map((source)=>({id:source.id,type:source.type,label:source.label,happenedAt:source.happenedAt,available:source.availableAtCapture}))}))};
  const proposals=proposeWorldMappings(snapshot,rules); const mappings:WorldMapping[]=[];
  for(const review of reviews.data){const base=proposals.find((item)=>item.sourceProfileItemId===review.sourceProfileItemId);if(!base)return {ok:false,message:"映射来源不属于选定的真实档案版本。"};mappings.push({...base,kind:review.kind,worldAttribute:review.worldAttribute,rationale:review.rationale,status:review.status});}
  let initialState; try {initialState=createInitialWorldlineState({rules,mappings});} catch(error){return {ok:false,message:error instanceof Error?error.message:"启动状态无效。"};}
  const initialOptions=getWorldlineOptions({rules,mappings,state:initialState});
  const {data:id,error}=await auth.supabase.rpc("create_worldline",{p_snapshot_id:parsed.data.snapshotId,p_rule_kind:parsed.data.ruleKind,p_rule_id:parsed.data.ruleId,p_title:parsed.data.title,p_mappings:mappings,p_initial_state:initialState,p_initial_options:initialOptions});
  if(error || typeof id!=="string") return {ok:false,message:"Worldline 暂时无法启动，请检查映射后重试。"};
  revalidatePath("/worldline"); return {ok:true,id};
}

export async function forkWorldlineBranchAction(data:FormData):Promise<ActionResult>{
  const parsed=z.object({eventId:z.string().uuid(),label:z.string().trim().min(1).max(80)}).safeParse({eventId:stringValue(data,"eventId"),label:stringValue(data,"label")});
  if(!parsed.success)return {ok:false,message:"请填写有效的分支名称。"}; const auth=await authenticatedClient();if(!auth)return {ok:false,message:"请先登录。"};
  const {data:id,error}=await auth.supabase.rpc("fork_worldline_branch",{p_event_id:parsed.data.eventId,p_label:parsed.data.label});
  if(error||typeof id!=="string")return {ok:false,message:"分支暂时无法建立，请刷新后重试。"};revalidatePath("/worldline");return {ok:true,id};
}
