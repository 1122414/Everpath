import { ZodError } from "zod";
import { AiProviderOutputError,AiProviderSensitiveContextError,AiProviderTimeoutError,createSensitiveContextAiProvider } from "@/features/ai";
import { digitalSelfAnswerSchemaFor,digitalSelfQuestionInputSchema,digitalSelfQuestionRequestSchema } from "@/features/digital-self/question-schema";
import { getDigitalSelfQuestionContext,saveDigitalSelfAnswer } from "@/features/digital-self/queries";
import { createServerClient } from "@/lib/supabase/server";
const errorResponse=(status:number,code:string,message:string)=>Response.json({error:{code,message}},{status});
export async function POST(request:Request){
 const supabase=await createServerClient();const {data:{user}}=await supabase.auth.getUser();if(!user)return errorResponse(401,"UNAUTHORIZED","请先登录。");
 const parsed=digitalSelfQuestionRequestSchema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return errorResponse(400,"INVALID_REQUEST","问题不符合要求。");
 const availability=createSensitiveContextAiProvider();if(availability.status==="unavailable")return errorResponse(503,availability.reason==="sensitive_context_disabled"?"SENSITIVE_CONTEXT_DISABLED":"AI_UNAVAILABLE","数字自我问答暂时不可用。");
 let evidence;try{evidence=(await getDigitalSelfQuestionContext(user.id,parsed.data.question)).slice(0,16);}catch{return errorResponse(503,"CONTEXT_FAILED","个人证据暂时无法读取。");}
 if(!evidence.length)return errorResponse(422,"INSUFFICIENT_CONTEXT","还没有可用于回答的真实记录。");
 const input=digitalSelfQuestionInputSchema.parse({question:parsed.data.question,evidence});const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),15000);
 try{const raw=await availability.provider.answerDigitalSelfQuestion(input,controller.signal);const answer=digitalSelfAnswerSchemaFor({evidenceCount:evidence.length}).parse(raw);let sessionId;try{sessionId=await saveDigitalSelfAnswer({question:input.question,answer,evidence});}catch{return errorResponse(503,"PERSISTENCE_FAILED","回答已生成，但暂时无法安全保存。");}return Response.json({answer,evidence,sessionId});}
 catch(error){if(error instanceof AiProviderSensitiveContextError)return errorResponse(503,"SENSITIVE_CONTEXT_DISABLED","数字自我证据的外部处理尚未启用。");if(error instanceof AiProviderTimeoutError||controller.signal.aborted)return errorResponse(504,"AI_TIMEOUT","回答生成超时，请重试。");if(error instanceof AiProviderOutputError||error instanceof ZodError)return errorResponse(502,"AI_INVALID_OUTPUT","回答缺少可靠引用，请重试。");return errorResponse(502,"AI_PROVIDER_ERROR","回答生成失败，请稍后重试。");}finally{clearTimeout(timeout);}
}
