"use server";

import { revalidatePath } from "next/cache";

import { createServerClient } from "@/lib/supabase/server";
import { libraryAdoptionInputSchema,libraryPublicationSchema,ratingInputSchema } from "./schemas";

type ActionResult={ok:true;id:string}|{ok:false;message:string};
const value=(data:FormData,key:string)=>typeof data.get(key)==="string"?String(data.get(key)):"";
async function client(){const supabase=await createServerClient();const{data:{user}}=await supabase.auth.getUser();return user?supabase:null;}

export async function publishLibraryPathAction(data:FormData):Promise<ActionResult>{
  let raw:unknown;try{raw=JSON.parse(value(data,"publication"));}catch{return{ok:false,message:"发布内容无法读取。"};}
  const parsed=libraryPublicationSchema.safeParse(raw);const expected=Number(value(data,"expectedLatestVersion"));
  if(!parsed.success||parsed.data.sourceType!=="community"||!Number.isInteger(expected)||expected<0)return{ok:false,message:"请补全来源、适用边界和至少三个有效阶段。"};
  const supabase=await client();if(!supabase)return{ok:false,message:"请先登录。"};
  const{pathKey,sourceType:_,...content}=parsed.data;void _;
  const{data:id,error}=await supabase.rpc("publish_library_path",{p_path_key:pathKey,p_expected_latest_version:expected,p_content:content});
  if(error||typeof id!=="string")return{ok:false,message:"发布失败；请检查版本是否已更新。"};revalidatePath("/platform");return{ok:true,id};
}

export async function adoptLibraryPathAction(data:FormData):Promise<ActionResult>{const parsed=libraryAdoptionInputSchema.safeParse({versionId:value(data,"versionId"),focus:value(data,"focus")});if(!parsed.success)return{ok:false,message:"请选择有效版本并检查个性化重点。"};const supabase=await client();if(!supabase)return{ok:false,message:"请先登录。"};const{data:id,error}=await supabase.rpc("derive_library_path",{p_version_id:parsed.data.versionId,p_focus:parsed.data.focus});if(error||typeof id!=="string")return{ok:false,message:"该版本暂时无法采用；付费内容尚未开放购买。"};revalidatePath("/platform");revalidatePath("/paths");return{ok:true,id};}

export async function rateMarketplaceListingAction(data:FormData):Promise<ActionResult>{const parsed=ratingInputSchema.safeParse({listingId:value(data,"listingId"),rating:Number(value(data,"rating")),review:value(data,"review")});if(!parsed.success)return{ok:false,message:"请选择 1–5 分，并检查评价内容。"};const supabase=await client();if(!supabase)return{ok:false,message:"请先登录。"};const{data:id,error}=await supabase.rpc("rate_marketplace_listing",{p_listing_id:parsed.data.listingId,p_rating:parsed.data.rating,p_review:parsed.data.review});if(error||typeof id!=="string")return{ok:false,message:"只有已经采用该版本的用户可以评价。"};revalidatePath("/platform");return{ok:true,id};}
