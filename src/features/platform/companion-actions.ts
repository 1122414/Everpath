"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createServerClient } from "@/lib/supabase/server";
import { companionGrantInputSchema } from "./schemas";

type Result={ok:true;id:string}|{ok:false;message:string};
const value=(data:FormData,key:string)=>typeof data.get(key)==="string"?String(data.get(key)):"";
const values=(data:FormData,key:string)=>data.getAll(key).filter((item):item is string=>typeof item==="string");
async function db(){const supabase=await createServerClient();const{data:{user}}=await supabase.auth.getUser();return user?supabase:null;}

export async function createCompanionGrantAction(data:FormData):Promise<Result>{const parsed=companionGrantInputSchema.safeParse({companionId:value(data,"companionId"),dataTypes:values(data,"dataType"),pathIds:values(data,"pathId")});if(!parsed.success)return{ok:false,message:"请选择明确的 Path 和允许读取的数据类型。"};const supabase=await db();if(!supabase)return{ok:false,message:"请先登录。"};const{data:id,error}=await supabase.rpc("create_companion_grant",{p_companion_id:parsed.data.companionId,p_data_types:parsed.data.dataTypes,p_path_ids:parsed.data.pathIds});if(error||typeof id!=="string")return{ok:false,message:"授权失败；请确认 Path 属于当前账户。"};revalidatePath("/platform");return{ok:true,id};}

export async function createCompanionSuggestionAction(data:FormData):Promise<Result>{const parsed=z.uuid().safeParse(value(data,"grantId"));if(!parsed.success)return{ok:false,message:"授权标识无效。"};const supabase=await db();if(!supabase)return{ok:false,message:"请先登录。"};const{data:id,error}=await supabase.rpc("create_companion_suggestion",{p_grant_id:parsed.data});if(error||typeof id!=="string")return{ok:false,message:"建议未生成；授权可能已撤销。"};revalidatePath("/platform");return{ok:true,id};}

export async function revokeCompanionGrantAction(data:FormData):Promise<Result>{const parsed=z.uuid().safeParse(value(data,"grantId"));if(!parsed.success)return{ok:false,message:"授权标识无效。"};const supabase=await db();if(!supabase)return{ok:false,message:"请先登录。"};const{error}=await supabase.rpc("revoke_companion_grant",{p_grant_id:parsed.data});if(error)return{ok:false,message:"授权未能撤销。"};revalidatePath("/platform");return{ok:true,id:parsed.data};}
