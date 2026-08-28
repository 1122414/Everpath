import { z } from "zod";

import { createServerClient } from "@/lib/supabase/server";
import { libraryPublicationSchema } from "./schemas";
import type { CompanionPlatformData,ExtensionPlatformData,LibraryPlatformData,LibraryVersion,MarketplaceListing,PlatformPath } from "./types";

function libraryVersion(row:Record<string,unknown>):LibraryVersion{
  const parsed=libraryPublicationSchema.parse({pathKey:row.path_key,sourceType:row.source_type,title:row.title,type:row.type,goal:row.goal,targetAudience:row.target_audience,stages:row.stages,progressionReferences:row.progression_references,recommendedResources:row.recommended_resources,commonStalls:row.common_stalls,applicableConditions:row.applicable_conditions,unsuitableConditions:row.unsuitable_conditions,updateCommitment:row.update_commitment});
  return{id:z.string().uuid().parse(row.id),version:z.number().int().positive().parse(row.version),creatorName:z.string().parse(row.creator_name),publishedAt:z.string().parse(row.published_at),...parsed};
}

export async function getLibraryPlatformData(userId:string):Promise<LibraryPlatformData>{
  const supabase=await createServerClient();
  const [versionsResult,ownResult,listingsResult,ratingsResult,derivationsResult]=await Promise.all([
    supabase.from("library_path_versions").select("id,path_key,version,source_type,creator_name,title,type,goal,target_audience,stages,progression_references,recommended_resources,common_stalls,applicable_conditions,unsuitable_conditions,update_commitment,published_at").eq("status","published").order("created_at"),
    supabase.from("library_path_versions").select("id,path_key,version,source_type,creator_name,title,type,goal,target_audience,stages,progression_references,recommended_resources,common_stalls,applicable_conditions,unsuitable_conditions,update_commitment,published_at").eq("creator_user_id",userId).order("version"),
    supabase.from("marketplace_listings").select("id,library_version_id,pricing,price_label,update_commitment").eq("status","active"),
    supabase.rpc("get_marketplace_rating_summary"),
    supabase.from("library_path_derivations").select("library_version_id").eq("user_id",userId),
  ]);
  if(versionsResult.error||ownResult.error||listingsResult.error||ratingsResult.error||derivationsResult.error)throw new Error("平台目录暂时无法读取");
  const ratings=new Map(((ratingsResult.data??[]) as Array<Record<string,unknown>>).map((row)=>[String(row.listing_id),{count:Number(row.rating_count),average:row.average_rating===null?null:Number(row.average_rating)}]));
  const listings:MarketplaceListing[]=((listingsResult.data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>{const rating=ratings.get(String(row.id));return{id:z.string().uuid().parse(row.id),libraryVersionId:z.string().uuid().parse(row.library_version_id),pricing:z.enum(["free","paid_unavailable"]).parse(row.pricing),priceLabel:z.string().parse(row.price_label),updateCommitment:z.string().parse(row.update_commitment),ratingCount:rating?.count??0,averageRating:rating?.average??null};});
  return{versions:((versionsResult.data??[]) as unknown as Array<Record<string,unknown>>).map(libraryVersion),ownVersions:((ownResult.data??[]) as unknown as Array<Record<string,unknown>>).map(libraryVersion),listings,adoptedVersionIds:((derivationsResult.data??[]) as Array<{library_version_id:string}>).map((row)=>row.library_version_id)};
}

export async function getPlatformPaths(userId:string):Promise<PlatformPath[]>{const supabase=await createServerClient();const{data,error}=await supabase.from("paths").select("id,title,type,goal,current_stage_id,path_stages!path_stages_path_id_fkey(id,title)").eq("user_id",userId).order("updated_at",{ascending:false});if(error)throw new Error("Path 范围暂时无法读取");return((data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>{const stages=z.array(z.object({id:z.string(),title:z.string()})).parse(row.path_stages??[]);return{id:z.string().uuid().parse(row.id),title:z.string().parse(row.title),type:z.enum(["skill","cultivation","career","body","creation","exploration"]).parse(row.type),goal:z.string().parse(row.goal),currentStageTitle:stages.find((stage)=>stage.id===row.current_stage_id)?.title??null};});}

export async function getExtensionPlatformData(userId:string):Promise<ExtensionPlatformData>{
  const supabase=await createServerClient();const[definitionsResult,grantsResult,activitiesResult,proposalsResult]=await Promise.all([
    supabase.from("extension_definitions").select("id,key,name,source_label,allowed_record_types,description").eq("enabled",true),
    supabase.from("extension_grants").select("id,extension_id,status,allowed_record_types,allowed_path_ids,created_at,revoked_at,last_activity_at").eq("user_id",userId),
    supabase.from("external_activities").select("id,external_id,occurred_at,source_url,grant_id").eq("user_id",userId),
    supabase.from("trace_proposals").select("id,activity_id,grant_id,status,suggested_type,content,target_path_ids,rationale").eq("user_id",userId).order("created_at",{ascending:false}),
  ]);if(definitionsResult.error||grantsResult.error||activitiesResult.error||proposalsResult.error)throw new Error("Extension 数据暂时无法读取");
  const definitions=((definitionsResult.data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>({id:z.string().uuid().parse(row.id),key:z.string().parse(row.key),name:z.string().parse(row.name),sourceLabel:z.string().parse(row.source_label),allowedRecordTypes:z.array(z.enum(["trace","milestone","belief","correction","achievement"])).parse(row.allowed_record_types),description:z.string().parse(row.description)}));
  const grants=((grantsResult.data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>({id:z.string().uuid().parse(row.id),extensionId:z.string().uuid().parse(row.extension_id),status:z.enum(["active","revoked"]).parse(row.status),allowedRecordTypes:z.array(z.string()).parse(row.allowed_record_types),allowedPathIds:z.array(z.string().uuid()).parse(row.allowed_path_ids),createdAt:z.string().parse(row.created_at),revokedAt:z.string().nullable().parse(row.revoked_at),lastActivityAt:z.string().nullable().parse(row.last_activity_at)}));
  const activities=new Map(((activitiesResult.data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>[String(row.id),row]));
  const proposals=((proposalsResult.data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>{const activity=activities.get(String(row.activity_id))??{};const grant=grants.find((item)=>item.id===row.grant_id);const definition=definitions.find((item)=>item.id===grant?.extensionId);return{id:z.string().uuid().parse(row.id),grantId:z.string().uuid().parse(row.grant_id),status:z.enum(["proposed","confirmed","ignored","unavailable"]).parse(row.status),suggestedType:z.enum(["trace","milestone","belief","correction","achievement"]).parse(row.suggested_type),content:z.string().parse(row.content),targetPathIds:z.array(z.string().uuid()).parse(row.target_path_ids),rationale:z.string().parse(row.rationale),occurredAt:z.string().parse(activity.occurred_at),externalId:z.string().parse(activity.external_id),sourceUrl:z.string().parse(activity.source_url),sourceLabel:definition?.sourceLabel??"外部来源"};});return{definitions,grants,proposals};
}

export async function getCompanionPlatformData(userId:string):Promise<CompanionPlatformData>{
  const supabase=await createServerClient();const[definitionsResult,grantsResult,suggestionsResult,auditsResult]=await Promise.all([
    supabase.from("companion_definitions").select("id,key,name,supported_data_types,description,safety_notice").eq("enabled",true),
    supabase.from("companion_grants").select("id,companion_id,status,data_types,allowed_path_ids,created_at,revoked_at,last_accessed_at").eq("user_id",userId),
    supabase.from("companion_suggestions").select("id,grant_id,suggestion,sources,created_at").eq("user_id",userId).order("created_at",{ascending:false}),
    supabase.from("platform_audit_events").select("id,subject_kind,subject_id,action,metadata,created_at").eq("user_id",userId).order("created_at",{ascending:false}).limit(30),
  ]);if(definitionsResult.error||grantsResult.error||suggestionsResult.error||auditsResult.error)throw new Error("Companion 与审计数据暂时无法读取");
  const definitions=((definitionsResult.data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>({id:z.string().uuid().parse(row.id),key:z.string().parse(row.key),name:z.string().parse(row.name),supportedDataTypes:z.array(z.enum(["path","records"])).parse(row.supported_data_types),description:z.string().parse(row.description),safetyNotice:z.string().parse(row.safety_notice)}));
  const grants=((grantsResult.data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>({id:z.string().uuid().parse(row.id),companionId:z.string().uuid().parse(row.companion_id),status:z.enum(["active","revoked"]).parse(row.status),dataTypes:z.array(z.enum(["path","records"])).parse(row.data_types),allowedPathIds:z.array(z.string().uuid()).parse(row.allowed_path_ids),createdAt:z.string().parse(row.created_at),revokedAt:z.string().nullable().parse(row.revoked_at),lastAccessedAt:z.string().nullable().parse(row.last_accessed_at)}));
  const sourceSchema=z.object({pathId:z.string().uuid(),pathTitle:z.string(),activeStage:z.string().nullable(),recordCount:z.number().int().nonnegative()});
  const suggestions=((suggestionsResult.data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>({id:z.string().uuid().parse(row.id),grantId:z.string().uuid().parse(row.grant_id),suggestion:z.string().parse(row.suggestion),sources:z.array(sourceSchema).parse(row.sources),createdAt:z.string().parse(row.created_at)}));
  const audits=((auditsResult.data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>{const metadata=typeof row.metadata==="object"&&row.metadata!==null&&!Array.isArray(row.metadata)?row.metadata as Record<string,unknown>:{};return{id:z.string().uuid().parse(row.id),subjectKind:z.enum(["library","path","extension","proposal","companion","rating"]).parse(row.subject_kind),subjectId:z.string().uuid().nullable().parse(row.subject_id),action:z.string().max(80).parse(row.action),metadata,createdAt:z.string().parse(row.created_at)};});
  return{definitions,grants,suggestions,audits};
}
