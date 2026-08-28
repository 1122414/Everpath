import { z } from "zod";

import { createServerClient } from "@/lib/supabase/server";
import { libraryPublicationSchema } from "./schemas";
import type { LibraryPlatformData,LibraryVersion,MarketplaceListing,PlatformPath } from "./types";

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

export async function getPlatformPaths(userId:string):Promise<PlatformPath[]>{const supabase=await createServerClient();const{data,error}=await supabase.from("paths").select("id,title,type,goal,current_stage_id,path_stages(id,title)").eq("user_id",userId).order("updated_at",{ascending:false});if(error)throw new Error("Path 范围暂时无法读取");return((data??[]) as unknown as Array<Record<string,unknown>>).map((row)=>{const stages=z.array(z.object({id:z.string(),title:z.string()})).parse(row.path_stages??[]);return{id:z.string().uuid().parse(row.id),title:z.string().parse(row.title),type:z.enum(["skill","cultivation","career","body","creation","exploration"]).parse(row.type),goal:z.string().parse(row.goal),currentStageTitle:stages.find((stage)=>stage.id===row.current_stage_id)?.title??null};});}
