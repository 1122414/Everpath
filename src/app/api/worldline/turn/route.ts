import { z } from "zod";

import { simulateWorldlineTurn } from "@/features/worldline/engine";
import { commitWorldlineTurn, getWorldlineTurnContext, WorldlineStaleError } from "@/features/worldline/full-queries";
import { createServerClient } from "@/lib/supabase/server";

const requestSchema=z.object({branchId:z.string().uuid(),optionId:z.string().regex(/^[a-z][a-z0-9-]{1,39}$/),expectedSequence:z.number().int().min(0).max(39)}).strict();
const errorResponse=(status:number,code:string,message:string)=>Response.json({error:{code,message}},{status});

export async function POST(request:Request){
  const supabase=await createServerClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return errorResponse(401,"UNAUTHORIZED","请先登录后继续世界线。");
  let body:unknown;try{body=await request.json();}catch{return errorResponse(400,"INVALID_INPUT","请求内容无法读取。");}
  const parsed=requestSchema.safeParse(body);if(!parsed.success)return errorResponse(400,"INVALID_INPUT","请选择当前可用的行动。");
  let context;try{context=await getWorldlineTurnContext(user.id,parsed.data.branchId);}catch{return errorResponse(503,"CONTEXT_FAILED","世界线状态暂时无法读取。");}
  if(!context)return errorResponse(404,"NOT_FOUND","没有找到这条世界线分支。");
  if(context.currentSequence!==parsed.data.expectedSequence)return errorResponse(409,"STALE_BRANCH","世界线已在其他位置推进，请刷新。");
  let proposal;try{proposal=simulateWorldlineTurn(context,parsed.data.optionId);}catch{return errorResponse(422,"INVALID_TRANSITION","当前状态无法执行这个选择。");}
  try{const committed=await commitWorldlineTurn({branchId:parsed.data.branchId,expectedSequence:parsed.data.expectedSequence,proposal});return Response.json({...committed,narrative:proposal.narrative,eventSummary:proposal.eventSummary,ruleRationale:proposal.ruleRationale});}
  catch(error){if(error instanceof WorldlineStaleError || (error instanceof Error && /stale/i.test(error.message)))return errorResponse(409,"STALE_BRANCH","世界线已变化，请刷新后再选择。");return errorResponse(503,"SAVE_FAILED","状态没有保存，请重试。互联网叙事不会单独保留。");}
}
